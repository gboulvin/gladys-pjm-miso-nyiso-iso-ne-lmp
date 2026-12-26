// -----------------------------------------------------------------------------
// LMP (locational marginal price) client for the four markets.
//
//   NYISO  public CSV of the day, one row per zone and 5 minutes (no account)
//   MISO   public real-time data broker, JSON (no account)
//   PJM    Data Miner 2 API, needs a free subscription key
//   ISO-NE web services API, needs a (free) web services account
//
// Every reader resolves the same Reading, in $/MWh:
//   { price, energy, congestion, loss, timestamp (ISO string), iso, node }
// The `fetchImpl` argument exists for the tests: they never touch the network.
// -----------------------------------------------------------------------------

const TIMEOUT_MS = 20_000;

const num = (value) => {
  const parsed = typeof value === 'string' ? Number(value.replace(/,/g, '')) : value;
  return typeof parsed === 'number' && Number.isFinite(parsed) ? parsed : null;
};

async function getText(fetchImpl, url, headers = {}) {
  const response = await fetchImpl(url, {
    headers,
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) {
    // Never include the headers or the credentials in the message.
    throw new Error(`HTTP ${response.status} from ${new URL(url).host}`);
  }
  return response.text();
}

// Built once: each Intl.DateTimeFormat holds native memory the GC does not
// see, so creating one per call makes the container grow until it is killed.
const NEW_YORK_DATE_FORMAT = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/New_York',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});
const NEW_YORK_OFFSET_FORMAT = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/New_York',
  timeZoneName: 'shortOffset',
});

// Wall-clock parts of a date in the New York time zone (NYISO publishes in it).
function newYorkDate(now) {
  const parts = NEW_YORK_DATE_FORMAT.format(now);
  return parts.replace(/-/g, '');
}

// Offset of New York from UTC, in minutes, at the given instant.
function newYorkOffsetMinutes(instant) {
  const name = NEW_YORK_OFFSET_FORMAT.formatToParts(instant).find(
    (part) => part.type === 'timeZoneName',
  ).value; // "GMT-5"
  const match = name.match(/GMT([+-]\d+)/);
  return match ? Number(match[1]) * 60 : 0;
}

// "12/17/2026 14:05" (New York wall clock) -> ISO UTC string.
function parseNyisoTime(value) {
  const match = value.match(/(\d+)\/(\d+)\/(\d+) (\d+):(\d+)/);
  if (!match) {
    return null;
  }
  const [, month, day, year, hour, minute] = match.map(Number);
  const asUtc = Date.UTC(year, month - 1, day, hour, minute);
  return new Date(asUtc - newYorkOffsetMinutes(new Date(asUtc)) * 60_000).toISOString();
}

// Minimal CSV line splitter: handles the double quotes NYISO puts around names.
function splitCsv(line) {
  return [...line.matchAll(/("([^"]*)"|[^,]*)(,|$)/g)]
    .slice(0, -1)
    .map((m) => (m[2] !== undefined ? m[2] : m[1]).trim());
}

export function parseNyisoCsv(csv, node) {
  const [header, ...rows] = csv.split(/\r?\n/).filter(Boolean);
  const columns = splitCsv(header);
  const col = (prefix) => columns.findIndex((name) => name.startsWith(prefix));
  const iTime = col('Time Stamp');
  const iName = col('Name');
  const iPrice = col('LBMP');
  const iLoss = col('Marginal Cost Losses');
  const iCongestion = col('Marginal Cost Congestion');
  const wanted = node.toLowerCase();
  let latest = null;
  for (const row of rows) {
    const cells = splitCsv(row);
    if (cells[iName]?.toLowerCase() !== wanted) {
      continue;
    }
    const timestamp = parseNyisoTime(cells[iTime] ?? '');
    if (timestamp && (!latest || timestamp > latest.timestamp)) {
      const price = num(cells[iPrice]);
      const loss = num(cells[iLoss]);
      const congestion = num(cells[iCongestion]);
      if (price !== null) {
        latest = {
          price,
          loss,
          congestion,
          energy: loss !== null && congestion !== null ? price - loss - congestion : null,
          timestamp,
        };
      }
    }
  }
  return latest;
}

async function readNyiso(config, fetchImpl, now) {
  const url = `https://mis.nyiso.com/public/csv/realtime/${newYorkDate(now)}realtime_zone.csv`;
  const reading = parseNyisoCsv(await getText(fetchImpl, url), config.node);
  if (!reading) {
    throw new Error(`NYISO: zone "${config.node}" not found in today's prices`);
  }
  return reading;
}

export function parseMiso(json, node) {
  const data = json?.LMPData ?? json;
  const nodes = data?.FiveMinLMP?.PricingNode ?? [];
  const found = (Array.isArray(nodes) ? nodes : [nodes]).find(
    (entry) => entry.name?.toLowerCase() === node.toLowerCase(),
  );
  if (!found) {
    return null;
  }
  const price = num(found.LMP);
  if (price === null) {
    return null;
  }
  const loss = num(found.MLC);
  const congestion = num(found.MCC);
  const hourAndMin = data?.FiveMinLMP?.HourAndMin; // "14:05", EST all year
  let timestamp = new Date().toISOString();
  const when = typeof hourAndMin === 'string' && hourAndMin.match(/^(\d+):(\d+)/);
  if (when) {
    // MISO reports Eastern Standard Time, with no daylight saving.
    const t = new Date();
    t.setUTCHours(Number(when[1]) + 5, Number(when[2]), 0, 0);
    if (t.getTime() > Date.now() + 3_600_000) {
      t.setUTCDate(t.getUTCDate() - 1);
    }
    timestamp = t.toISOString();
  }
  return {
    price,
    loss,
    congestion,
    energy: loss !== null && congestion !== null ? price - loss - congestion : null,
    timestamp,
  };
}

async function readMiso(config, fetchImpl) {
  const url =
    'https://api.misoenergy.org/MISORTWDDataBroker/DataBrokerServices.asmx' +
    '?messageType=getlmpconsolidatedtable&returnType=json';
  const reading = parseMiso(JSON.parse(await getText(fetchImpl, url)), config.node);
  if (!reading) {
    throw new Error(`MISO: node "${config.node}" not found`);
  }
  return reading;
}

export function parsePjm(json) {
  const item = json?.items?.[0];
  const price = num(item?.total_lmp_rt);
  if (!item || price === null) {
    return null;
  }
  return {
    price,
    energy: num(item.system_energy_price_rt),
    congestion: num(item.congestion_price_rt),
    loss: num(item.marginal_loss_price_rt),
    timestamp: new Date(`${item.datetime_beginning_utc}Z`).toISOString(),
  };
}

async function readPjm(config, fetchImpl) {
  if (!config.api_key) {
    throw new Error('PJM: the Data Miner subscription key is missing');
  }
  const query = new URLSearchParams({
    pnode_id: config.node,
    rowCount: '1',
    startRow: '1',
    sort: 'datetime_beginning_utc',
    order: 'desc',
    format: 'json',
  });
  const url = `https://api.pjm.com/api/v1/rt_unverified_fivemin_lmps?${query}`;
  const text = await getText(fetchImpl, url, { 'Ocp-Apim-Subscription-Key': config.api_key });
  const reading = parsePjm(JSON.parse(text));
  if (!reading) {
    throw new Error(`PJM: no price for pnode "${config.node}"`);
  }
  return reading;
}

export function parseIsone(json) {
  const raw = json?.FiveMinLmp ?? json?.FiveMinLmps?.FiveMinLmp;
  const item = Array.isArray(raw) ? raw[0] : raw;
  const price = num(item?.LmpTotal);
  if (!item || price === null) {
    return null;
  }
  return {
    price,
    energy: num(item.EnergyComponent),
    congestion: num(item.CongestionComponent),
    loss: num(item.LossComponent),
    timestamp: new Date(item.BeginDate).toISOString(),
  };
}

async function readIsone(config, fetchImpl) {
  if (!config.username || !config.password) {
    throw new Error('ISO-NE: the web services login or password is missing');
  }
  const url = `https://webservices.iso-ne.com/api/v1.1/fiveminutelmp/current/location/${encodeURIComponent(config.node)}.json`;
  const auth = Buffer.from(`${config.username}:${config.password}`).toString('base64');
  const text = await getText(fetchImpl, url, { Authorization: `Basic ${auth}` });
  const reading = parseIsone(JSON.parse(text));
  if (!reading) {
    throw new Error(`ISO-NE: no price for location "${config.node}"`);
  }
  return reading;
}

const READERS = { nyiso: readNyiso, miso: readMiso, pjm: readPjm, isone: readIsone };

/**
 * Read the latest real-time LMP of the configured node.
 * @param {object} config normalized config
 * @param {typeof fetch} [fetchImpl]
 * @param {Date} [now]
 */
export async function fetchLmp(config, fetchImpl = fetch, now = new Date()) {
  const reader = READERS[config.iso];
  const reading = await reader(config, fetchImpl, now);
  return { ...reading, iso: config.iso, node: config.node };
}
