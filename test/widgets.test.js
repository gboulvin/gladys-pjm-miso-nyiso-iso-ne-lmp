import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { buildDiscoveredDevices } from '../src/devices/index.js';
import { readAndPublish, resetMemory } from '../src/devices/lmpNode.js';
import { LMP_STATUS_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { normalizeConfig } from '../src/config.js';
import { NYISO_CSV, fakeFetch } from './fixtures.js';

const gladys = createFakeGladys();
const config = normalizeConfig();
const widget = WIDGETS[LMP_STATUS_WIDGET];
const getContent = () =>
  widget.get(gladys, { settings: {}, language: 'en', units: 'metric', config });

test('the content is valid before any reading and after one', async () => {
  resetMemory();
  assert.deepEqual(validateWidgetContent(await getContent()), []);
  await readAndPublish(gladys, config, fakeFetch(NYISO_CSV));
  assert.deepEqual(validateWidgetContent(await getContent()), []);
});

test('the live tiles reference features the integration publishes', async () => {
  const featureIds = new Set(
    buildDiscoveredDevices(gladys, config).flatMap((d) => d.features.map((f) => f.external_id)),
  );
  const tiles = (await getContent()).components.filter((c) => c.device_feature);
  assert.ok(tiles.length > 0);
  for (const tile of tiles) {
    assert.ok(featureIds.has(tile.device_feature));
  }
});

test('the refresh button reads the market and answers a short toast', async (t) => {
  t.mock.method(globalThis, 'fetch', fakeFetch(NYISO_CSV));
  const button = (await getContent()).components.find((c) => c.type === 'button');
  const message = await widget.action(gladys, { actionKey: button.action.key, params: {}, config });
  for (const lang of ['en', 'fr', 'de', 'es']) {
    assert.ok(message[lang].length <= 200);
  }
});

test('an unknown widget action fails', async () => {
  await assert.rejects(widget.action(gladys, { actionKey: 'nope', params: {}, config }), /Unknown/);
});

test('refreshWidgets nudges every widget', () => {
  const fresh = createFakeGladys();
  refreshWidgets(fresh);
  assert.deepEqual(fresh.fake.widgetRefreshes, Object.keys(WIDGETS));
});
