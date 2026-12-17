// -----------------------------------------------------------------------------
// Dashboard widgets, declared in the manifest `widgets` and registered by
// index.js. Contents are declarative (no HTML): the core renders them.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import {
  congestionFeatureExternalId,
  lastError,
  lastReading,
  priceFeatureExternalId,
  readAndPublish,
} from './devices/lmpNode.js';

const logger = createLogger({ name: 'widgets' });

export const LMP_STATUS_WIDGET = 'lmp_status';
const LMP_STATUS_ACTIONS = { REFRESH: 'refresh' };

const ISO_NAMES = { nyiso: 'NYISO', miso: 'MISO', pjm: 'PJM', isone: 'ISO-NE' };

export const WIDGETS = {
  [LMP_STATUS_WIDGET]: {
    async get(gladys, { config }) {
      logger.debug(`onWidgetGet <- ${LMP_STATUS_WIDGET}`);
      const reading = lastReading();
      const error = lastError();
      const price = reading?.price;
      let priceColor = WIDGET_COLORS.NEUTRAL;
      if (price !== undefined) {
        if (price < 0) {
          priceColor = WIDGET_COLORS.INFO;
        } else if (price >= config.high_price_threshold) {
          priceColor = WIDGET_COLORS.DANGER;
        } else {
          priceColor = WIDGET_COLORS.SUCCESS;
        }
      }
      return {
        ttl_seconds: 300,
        components: [
          // Live tiles follow the published states in real time.
          {
            type: 'value',
            label: { en: 'LMP', fr: 'LMP', de: 'LMP', es: 'LMP' },
            icon: 'zap',
            device_feature: priceFeatureExternalId(gladys, config),
          },
          {
            type: 'value',
            label: { en: 'Congestion', fr: 'Congestion', de: 'Engpass', es: 'Congestión' },
            icon: 'activity',
            device_feature: congestionFeatureExternalId(gladys, config),
          },
          {
            type: 'status',
            items: [
              {
                label: { en: 'Market', fr: 'Marché', de: 'Markt', es: 'Mercado' },
                icon: 'map-pin',
                value: `${ISO_NAMES[config.iso]} · ${config.node}`,
                color: WIDGET_COLORS.NEUTRAL,
              },
              {
                label: {
                  en: 'Price level',
                  fr: 'Niveau de prix',
                  de: 'Preisniveau',
                  es: 'Nivel de precio',
                },
                icon: 'trending-up',
                value:
                  price === undefined
                    ? { en: 'Unknown', fr: 'Inconnu', de: 'Unbekannt', es: 'Desconocido' }
                    : {
                        en: `${price} $/MWh`,
                        fr: `${price} $/MWh`,
                        de: `${price} $/MWh`,
                        es: `${price} $/MWh`,
                      },
                color: priceColor,
              },
              {
                label: {
                  en: 'Last read',
                  fr: 'Dernière lecture',
                  de: 'Letzte Messung',
                  es: 'Última lectura',
                },
                icon: 'clock',
                value: error
                  ? { en: 'Failed', fr: 'Échec', de: 'Fehlgeschlagen', es: 'Fallida' }
                  : (reading?.timestamp ?? {
                      en: 'Pending',
                      fr: 'En attente',
                      de: 'Ausstehend',
                      es: 'Pendiente',
                    }),
                color: error ? WIDGET_COLORS.DANGER : WIDGET_COLORS.NEUTRAL,
              },
            ],
          },
          {
            type: 'button',
            label: {
              en: 'Refresh now',
              fr: 'Actualiser',
              de: 'Jetzt aktualisieren',
              es: 'Actualizar ahora',
            },
            icon: 'refresh-cw',
            style: 'secondary',
            action: { key: LMP_STATUS_ACTIONS.REFRESH, params: {} },
          },
        ],
      };
    },

    async action(gladys, { actionKey, config }) {
      logger.info(`onWidgetAction <- ${LMP_STATUS_WIDGET}.${actionKey}`);
      if (actionKey === LMP_STATUS_ACTIONS.REFRESH) {
        const { reading } = await readAndPublish(gladys, config);
        return {
          en: `Updated: ${reading.price} $/MWh`,
          fr: `Mis à jour : ${reading.price} $/MWh`,
          de: `Aktualisiert: ${reading.price} $/MWh`,
          es: `Actualizado: ${reading.price} $/MWh`,
        };
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/** Ask the core to re-pull every widget now instead of waiting for the TTL. */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
