// -----------------------------------------------------------------------------
// Scene actions, declared in the manifest `scene_actions` and registered by
// index.js with `gladys.onSceneAction(key, ...)`.
//
// A scene action never fires a scene event: a scene bound to that event would
// loop through the integration. It publishes the states, which is enough.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { readAndPublish } from './devices/lmpNode.js';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  // Read the price now and hand it to the following actions of the scene.
  async refresh_price(gladys, { config }) {
    logger.info('Scene action refresh_price');
    const { reading } = await readAndPublish(gladys, config);
    return {
      price: reading.price,
      congestion: reading.congestion ?? 0,
      above_threshold: reading.price >= config.high_price_threshold,
      timestamp: reading.timestamp,
    };
  },
};
