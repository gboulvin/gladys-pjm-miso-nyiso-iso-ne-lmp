// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the `config_schema` of
// the manifest. This module provides the defaults and normalizes the received
// object, so the rest of the code never deals with `undefined`.
// -----------------------------------------------------------------------------

export const ISOS = ['nyiso', 'miso', 'pjm', 'isone'];

// Defaults: they MUST stay consistent with the `default` values of the manifest.
// NYISO is the default because its public data needs no account.
export const DEFAULT_CONFIG = {
  iso: 'nyiso',
  node: 'N.Y.C.',
  api_key: '',
  username: '',
  password: '',
  // $/MWh above which the `price_above_threshold` trigger fires.
  high_price_threshold: 100,
  // Seconds between two reads. Gladys polls at most once a minute: slower
  // intervals are applied by skipping polls (see createPoller).
  poll_frequency: 300,
};

const text = (value, fallback) => (typeof value === 'string' ? value.trim() : fallback);

/**
 * Merge the user config with the defaults, forcing the types (a form may send
 * numbers as strings).
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  const number = (key) => {
    const value = Number(raw[key] ?? DEFAULT_CONFIG[key]);
    return Number.isFinite(value) ? value : DEFAULT_CONFIG[key];
  };
  return {
    iso: ISOS.includes(raw.iso) ? raw.iso : DEFAULT_CONFIG.iso,
    node: text(raw.node, DEFAULT_CONFIG.node) || DEFAULT_CONFIG.node,
    api_key: text(raw.api_key, ''),
    username: text(raw.username, ''),
    password: typeof raw.password === 'string' ? raw.password : '',
    high_price_threshold: number('high_price_threshold'),
    poll_frequency: number('poll_frequency'),
  };
}
