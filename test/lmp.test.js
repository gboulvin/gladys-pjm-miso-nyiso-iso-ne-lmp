import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fetchLmp } from '../src/lmp.js';
import { normalizeConfig } from '../src/config.js';
import { ISONE_JSON, MISO_JSON, NYISO_CSV, PJM_JSON, fakeFetch } from './fixtures.js';

const NOW = new Date('2026-12-17T19:10:00Z');

test('NYISO: the latest row of the zone, from the public CSV', async () => {
  const fetchImpl = fakeFetch(NYISO_CSV);
  const reading = await fetchLmp(normalizeConfig({ iso: 'nyiso', node: 'N.Y.C.' }), fetchImpl, NOW);
  assert.equal(reading.price, 45.5);
  assert.equal(reading.congestion, 3);
  assert.equal(reading.loss, 1.5);
  assert.equal(reading.energy, 41);
  assert.equal(reading.timestamp, '2026-12-17T19:05:00.000Z'); // 14:05 EST
  assert.match(fetchImpl.calls[0].url, /20261217realtime_zone\.csv$/);
});

test('NYISO: an unknown zone is an error', async () => {
  await assert.rejects(
    fetchLmp(normalizeConfig({ iso: 'nyiso', node: 'NOPE' }), fakeFetch(NYISO_CSV), NOW),
    /not found/,
  );
});

test('MISO: the node of the data broker, no credentials', async () => {
  const reading = await fetchLmp(
    normalizeConfig({ iso: 'miso', node: 'aeci' }),
    fakeFetch(MISO_JSON),
    NOW,
  );
  assert.equal(reading.price, -3);
  const wells = await fetchLmp(
    normalizeConfig({ iso: 'miso', node: 'ALTW.WELLS1' }),
    fakeFetch(MISO_JSON),
    NOW,
  );
  assert.equal(wells.congestion, 1);
  assert.equal(wells.loss, -0.31);
});

test('PJM: needs the key, sends it as a header, reads the components', async () => {
  const config = normalizeConfig({ iso: 'pjm', node: '51288' });
  await assert.rejects(fetchLmp(config, fakeFetch(PJM_JSON), NOW), /key is missing/);
  const fetchImpl = fakeFetch(PJM_JSON);
  const reading = await fetchLmp({ ...config, api_key: 'secret-key' }, fetchImpl, NOW);
  assert.equal(reading.price, 52.4);
  assert.equal(reading.energy, 48);
  assert.equal(fetchImpl.calls[0].options.headers['Ocp-Apim-Subscription-Key'], 'secret-key');
  assert.match(fetchImpl.calls[0].url, /pnode_id=51288/);
});

test('ISO-NE: basic auth, components of the location', async () => {
  const config = normalizeConfig({ iso: 'isone', node: '4000' });
  await assert.rejects(fetchLmp(config, fakeFetch(ISONE_JSON), NOW), /missing/);
  const fetchImpl = fakeFetch(ISONE_JSON);
  const reading = await fetchLmp({ ...config, username: 'u', password: 'p' }, fetchImpl, NOW);
  assert.equal(reading.price, 61.2);
  assert.equal(reading.timestamp, '2026-12-17T14:05:00.000Z');
  assert.equal(
    fetchImpl.calls[0].options.headers.Authorization,
    `Basic ${Buffer.from('u:p').toString('base64')}`,
  );
});

test('an HTTP error never leaks the credentials', async () => {
  const config = { ...normalizeConfig({ iso: 'pjm', node: '1' }), api_key: 'secret-key' };
  await assert.rejects(fetchLmp(config, fakeFetch('', { status: 401 }), NOW), (err) => {
    assert.match(err.message, /HTTP 401/);
    assert.ok(!err.message.includes('secret-key'));
    return true;
  });
});
