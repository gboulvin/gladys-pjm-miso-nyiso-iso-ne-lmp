// Canned answers of the four markets: the tests never touch the network.

export const NYISO_CSV = [
  '"Time Stamp","Name","PTID","LBMP ($/MWHr)","Marginal Cost Losses ($/MWHr)","Marginal Cost Congestion ($/MWHr)"',
  '"12/17/2026 14:00:00","N.Y.C.",61761,40.10,1.10,2.00',
  '"12/17/2026 14:05:00","N.Y.C.",61761,45.50,1.50,3.00',
  '"12/17/2026 14:05:00","CAPITL",61757,30.00,0.50,0.00',
].join('\n');

export const MISO_JSON = {
  LMPData: {
    FiveMinLMP: {
      HourAndMin: '09:05',
      PricingNode: [
        { name: 'ALTW.WELLS1', LMP: '25.31', MLC: '-0.31', MCC: '1.00' },
        { name: 'AECI', LMP: '-3.00', MLC: '0', MCC: '0' },
      ],
    },
  },
};

export const PJM_JSON = {
  items: [
    {
      datetime_beginning_utc: '2026-12-17T14:05:00',
      pnode_id: 51288,
      total_lmp_rt: 52.4,
      system_energy_price_rt: 48,
      congestion_price_rt: 3.4,
      marginal_loss_price_rt: 1,
    },
  ],
};

export const ISONE_JSON = {
  FiveMinLmp: {
    BeginDate: '2026-12-17T09:05:00.000-05:00',
    LmpTotal: 61.2,
    EnergyComponent: 58,
    CongestionComponent: 2.2,
    LossComponent: 1,
  },
};

/** A fetch stand-in answering `body`; records the calls. */
export function fakeFetch(body, { status = 200 } = {}) {
  const calls = [];
  const fn = async (url, options) => {
    calls.push({ url: String(url), options });
    return {
      ok: status >= 200 && status < 300,
      status,
      text: async () => (typeof body === 'string' ? body : JSON.stringify(body)),
    };
  };
  fn.calls = calls;
  return fn;
}
