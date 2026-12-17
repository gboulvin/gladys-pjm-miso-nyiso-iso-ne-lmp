import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEVICE_POLL_FREQUENCIES } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import {
  buildDiscoveredDevices,
  createPoller,
  findBlueprintByDevice,
} from '../src/devices/index.js';
import {
  NEGATIVE_PRICE_TRIGGER,
  PRICE_ABOVE_THRESHOLD_TRIGGER,
  fireTriggers,
  lastError,
  lastReading,
  lmpNode,
  readAndPublish,
  resetMemory,
} from '../src/devices/lmpNode.js';
import { normalizeConfig } from '../src/config.js';
import { MISO_JSON, NYISO_CSV, fakeFetch } from './fixtures.js';

const config = normalizeConfig();

test('Gladys accepts the discovery payload', async () => {
  const gladys = createFakeGladys();
  await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, config));
  assert.equal(gladys.fake.discoveredDevices.length, 1);
});

test('every feature carries the columns Gladys needs to create it', () => {
  const gladys = createFakeGladys();
  for (const device of buildDiscoveredDevices(gladys, config)) {
    assert.equal(device.poll_frequency, DEVICE_POLL_FREQUENCIES.EVERY_MINUTES);
    for (const f of device.features) {
      assert.equal(typeof f.name, 'string');
      assert.equal(typeof f.min, 'number');
      assert.equal(typeof f.max, 'number');
      assert.ok(f.min <= f.max);
      assert.equal(typeof f.read_only, 'boolean');
      assert.equal(typeof f.has_feedback, 'boolean');
    }
  }
});

test('the device identity follows the market and the node', () => {
  const gladys = createFakeGladys();
  const a = lmpNode.deviceExternalId(gladys, config);
  const b = lmpNode.deviceExternalId(gladys, normalizeConfig({ iso: 'miso', node: 'AECI' }));
  assert.notEqual(a, b);
  assert.equal(findBlueprintByDevice(gladys, { external_id: a }, config), lmpNode);
  assert.equal(findBlueprintByDevice(gladys, { external_id: b }, config), undefined);
});

test('a read publishes the price and its components, and remembers it', async () => {
  resetMemory();
  const gladys = createFakeGladys();
  await readAndPublish(gladys, config, fakeFetch(NYISO_CSV));
  assert.equal(gladys.fake.states.length, 4);
  assert.equal(lastReading().price, 45.5);
  assert.equal(lastError(), null);
  assert.equal(gladys.fake.sceneEvents.length, 0, 'reading fires no scene event');
});

test('a failed read is remembered and thrown', async () => {
  resetMemory();
  const gladys = createFakeGladys();
  await assert.rejects(readAndPublish(gladys, config, fakeFetch('', { status: 500 })), /HTTP 500/);
  assert.match(lastError(), /HTTP 500/);
});

test('the threshold trigger fires on the crossing only, not while the price stays high', async () => {
  const gladys = createFakeGladys();
  const cfg = normalizeConfig({ high_price_threshold: 40 });
  const reading = { iso: 'nyiso', node: 'N.Y.C.', price: 45, timestamp: 't' };
  await fireTriggers(gladys, cfg, { reading, previous: { price: 30 } });
  await fireTriggers(gladys, cfg, { reading, previous: { price: 44 } });
  assert.equal(gladys.fake.sceneEvents.length, 1);
  assert.equal(gladys.fake.sceneEvents[0].key, PRICE_ABOVE_THRESHOLD_TRIGGER);
  assert.equal(gladys.fake.sceneEvents[0].data.price, 45);
});

test('the negative price trigger fires when the price drops below zero', async () => {
  const gladys = createFakeGladys();
  const reading = { iso: 'miso', node: 'AECI', price: -3, timestamp: 't' };
  await fireTriggers(gladys, config, { reading, previous: null });
  await fireTriggers(gladys, config, { reading, previous: { price: -1 } });
  assert.deepEqual(
    gladys.fake.sceneEvents.map((e) => e.key),
    [NEGATIVE_PRICE_TRIGGER],
  );
});

test('onPoll reads, publishes and fires through the real client', async (t) => {
  resetMemory();
  const gladys = createFakeGladys();
  t.mock.method(globalThis, 'fetch', fakeFetch(MISO_JSON));
  await lmpNode.onPoll(gladys, normalizeConfig({ iso: 'miso', node: 'AECI' }));
  assert.equal(gladys.fake.sceneEvents[0].key, NEGATIVE_PRICE_TRIGGER);
});

test('the manifest action reports the price in four languages', async (t) => {
  resetMemory();
  const gladys = createFakeGladys();
  t.mock.method(globalThis, 'fetch', fakeFetch(NYISO_CSV));
  const message = await lmpNode.actions.test_connection(gladys, { config });
  for (const lang of ['en', 'fr', 'de', 'es']) {
    assert.match(message[lang], /45\.5/);
  }
});

test('the poller reads at the refresh interval of the config', async (t) => {
  resetMemory();
  t.mock.timers.enable({ apis: ['Date'] });
  t.mock.method(globalThis, 'fetch', fakeFetch(NYISO_CSV));
  const gladys = createFakeGladys();
  const pollDevice = createPoller();
  const device = { external_id: lmpNode.deviceExternalId(gladys, config) };
  const cfg = normalizeConfig({ poll_frequency: 300 });
  assert.equal(await pollDevice(gladys, device, cfg), true);
  t.mock.timers.tick(60_000);
  assert.equal(await pollDevice(gladys, device, cfg), false, 'skipped after 1 min');
  t.mock.timers.tick(240_000);
  assert.equal(await pollDevice(gladys, device, cfg), true, 'read again at 5 min');
});
