import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { SCENE_TRIGGER_KEYS } from '../src/devices/index.js';
import { normalizeConfig } from '../src/config.js';
import { NYISO_CSV, fakeFetch } from './fixtures.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);

test('refresh_price resolves exactly the declared outputs and fires no event', async (t) => {
  const gladys = createFakeGladys();
  t.mock.method(globalThis, 'fetch', fakeFetch(NYISO_CSV));
  const out = await SCENE_ACTIONS.refresh_price(gladys, {
    fields: {},
    config: normalizeConfig({ high_price_threshold: 40 }),
  });
  const declared = manifest.scene_actions.find((a) => a.key === 'refresh_price').outputs;
  assert.deepEqual(Object.keys(out).sort(), declared.map((o) => o.key).sort());
  assert.equal(out.price, 45.5);
  assert.equal(out.above_threshold, true);
  assert.equal(gladys.fake.sceneEvents.length, 0, 'no loop through a scene trigger');
  assert.equal(gladys.fake.states.length, 4);
});

test('a failing market fails the action', async (t) => {
  t.mock.method(globalThis, 'fetch', fakeFetch('', { status: 503 }));
  await assert.rejects(
    SCENE_ACTIONS.refresh_price(createFakeGladys(), { fields: {}, config: normalizeConfig() }),
    /HTTP 503/,
  );
});

test('every trigger the code fires publishes with its declared variables', () => {
  for (const key of SCENE_TRIGGER_KEYS) {
    const trigger = manifest.scene_triggers.find((entry) => entry.key === key);
    assert.ok(trigger.variables.length > 0);
    assert.ok(trigger.fields.length > 0);
  }
});
