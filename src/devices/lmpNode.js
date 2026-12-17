// -----------------------------------------------------------------------------
// Device type: LMP NODE
// One pricing node (PJM pnode, MISO node, NYISO zone, ISO-NE location) with its
// real-time locational marginal price and the three components of it. Polled.
//
// It fires two scene triggers when the price crosses a limit: the state stays
// a device feature, the trigger says "this just happened, with these details".
// -----------------------------------------------------------------------------

import {
  createLogger,
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { fetchLmp } from '../lmp.js';

const DEVICE_TYPE = 'lmp-node';

const logger = createLogger({ name: DEVICE_TYPE });

// Scene trigger keys, as declared in the manifest. Keys are forever.
export const PRICE_ABOVE_THRESHOLD_TRIGGER = 'price_above_threshold';
export const NEGATIVE_PRICE_TRIGGER = 'negative_price';

// Feature keys: one place so discovery and polling always agree.
const FEATURE = { PRICE: 'lmp', ENERGY: 'energy', CONGESTION: 'congestion', LOSS: 'loss' };

// The platform id of a node: the market and the node id it publishes.
function platformId(config) {
  return `${config.iso}-${config.node.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`;
}

// Last reading and the one before, kept to detect a threshold crossing.
const memory = { reading: null, error: null };

/** The last successful reading (null before the first one). */
export const lastReading = () => memory.reading;
/** The message of the last failed read (null when the last read worked). */
export const lastError = () => memory.error;
/** Forget what was read (tests). */
export function resetMemory() {
  memory.reading = null;
  memory.error = null;
}

const PRICE_FEATURES = [
  { key: FEATURE.PRICE, name: 'LMP ($/MWh)', field: 'price' },
  { key: FEATURE.ENERGY, name: 'Energy component ($/MWh)', field: 'energy' },
  { key: FEATURE.CONGESTION, name: 'Congestion component ($/MWh)', field: 'congestion' },
  { key: FEATURE.LOSS, name: 'Loss component ($/MWh)', field: 'loss' },
];

/** external_id of the LMP feature (the widget's live tile). */
export function priceFeatureExternalId(gladys, config) {
  return gladys.externalIds(DEVICE_TYPE, platformId(config)).feature(FEATURE.PRICE);
}

/** external_id of the congestion feature. */
export function congestionFeatureExternalId(gladys, config) {
  return gladys.externalIds(DEVICE_TYPE, platformId(config)).feature(FEATURE.CONGESTION);
}

/**
 * Read the price and publish it as device states. Fires NO scene event: it
 * also runs on behalf of a scene action, which must never loop back into a scene.
 * Returns the reading and the one before it.
 */
export async function readAndPublish(gladys, config, fetchImpl) {
  let reading;
  try {
    reading = await fetchLmp(config, fetchImpl);
  } catch (err) {
    memory.error = err.message;
    throw err;
  }
  const previous = memory.reading;
  memory.reading = reading;
  memory.error = null;
  const ids = gladys.externalIds(DEVICE_TYPE, platformId(config));
  const states = PRICE_FEATURES.filter(({ field }) => reading[field] !== null).map(
    ({ key, field }) => ({
      device_feature_external_id: ids.feature(key),
      state: reading[field],
    }),
  );
  await gladys.publishStates(states);
  return { reading, previous };
}

/** Fire the triggers whose limit the price just crossed. */
export async function fireTriggers(gladys, config, { reading, previous }) {
  const data = {
    iso: reading.iso,
    node: reading.node,
    price: reading.price,
    threshold: config.high_price_threshold,
    timestamp: reading.timestamp,
  };
  const wasAbove = previous && previous.price >= config.high_price_threshold;
  if (reading.price >= config.high_price_threshold && !wasAbove) {
    await gladys.publishSceneEvent(PRICE_ABOVE_THRESHOLD_TRIGGER, data);
  }
  const wasNegative = previous && previous.price < 0;
  if (reading.price < 0 && !wasNegative) {
    await gladys.publishSceneEvent(NEGATIVE_PRICE_TRIGGER, data);
  }
}

export const lmpNode = {
  key: DEVICE_TYPE,

  sceneTriggers: [PRICE_ABOVE_THRESHOLD_TRIGGER, NEGATIVE_PRICE_TRIGGER],

  deviceExternalId(gladys, config) {
    return gladys.externalIds(DEVICE_TYPE, platformId(config)).device;
  },

  buildDevice(gladys, config) {
    const ids = gladys.externalIds(DEVICE_TYPE, platformId(config));
    return {
      name: `LMP ${config.iso.toUpperCase()} ${config.node}`,
      external_id: ids.device,
      // Read once a minute at most; the user's interval is applied by the
      // poller (createPoller in ./index.js).
      should_poll: true,
      poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
      features: PRICE_FEATURES.map(({ key, name }) => ({
        name,
        external_id: ids.feature(key),
        category: DEVICE_FEATURE_CATEGORIES.CURRENCY,
        type: DEVICE_FEATURE_TYPES.CURRENCY.DECIMAL,
        unit: DEVICE_FEATURE_UNITS.DOLLAR,
        // Prices can go negative, and spike to the market cap (a few thousand).
        min: -2000,
        max: 10000,
        read_only: true,
        has_feedback: false,
        keep_history: true,
      })),
    };
  },

  // Manifest actions (Configuration screen buttons).
  actions: {
    async test_connection(gladys, { config }) {
      logger.info('Action test_connection -> live request to the market');
      const { reading } = await readAndPublish(gladys, config);
      const when = reading.timestamp;
      return {
        en: `OK: ${reading.price} $/MWh at ${reading.node} (${when}).`,
        fr: `OK : ${reading.price} $/MWh à ${reading.node} (${when}).`,
        de: `OK: ${reading.price} $/MWh bei ${reading.node} (${when}).`,
        es: `OK: ${reading.price} $/MWh en ${reading.node} (${when}).`,
      };
    },
  },

  async onPoll(gladys, config) {
    logger.info(`Polling ${config.iso} ${config.node}...`);
    const result = await readAndPublish(gladys, config);
    logger.info(`Read: ${result.reading.price} $/MWh`);
    await fireTriggers(gladys, config, result);
  },
};
