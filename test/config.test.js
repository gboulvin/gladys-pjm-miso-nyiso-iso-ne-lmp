import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, DEFAULT_CONFIG } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig keeps user values and coerces numeric strings', () => {
  const config = normalizeConfig({
    iso: 'pjm',
    node: ' 51288 ',
    high_price_threshold: '250',
    poll_frequency: '600',
  });
  assert.equal(config.iso, 'pjm');
  assert.equal(config.node, '51288');
  assert.equal(config.high_price_threshold, 250);
  assert.equal(config.poll_frequency, 600);
});

test('normalizeConfig falls back on an unknown market or a bad number', () => {
  const config = normalizeConfig({ iso: 'ercot', node: '  ', poll_frequency: 'abc' });
  assert.equal(config.iso, DEFAULT_CONFIG.iso);
  assert.equal(config.node, DEFAULT_CONFIG.node);
  assert.equal(config.poll_frequency, DEFAULT_CONFIG.poll_frequency);
});
