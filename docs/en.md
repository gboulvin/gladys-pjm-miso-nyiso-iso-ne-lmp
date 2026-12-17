# PJM

Local marginal prices (LMP) of PJM, MISO, NYISO and ISO-NE, for indexed energy plans in the Northeast and Midwest of the United States.

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **PJM** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

Open the **Configuration** tab and fill in:

- **Market**: NYISO, MISO, PJM or ISO-NE.
- **Node / zone**: NYISO zone name (e.g. `N.Y.C.`), MISO node name, PJM `pnode_id` or ISO-NE location id (e.g. `4000`).
- **PJM subscription key**: only for PJM, a free key from [Data Miner](https://dataminer2.pjm.com/).
- **ISO-NE login and password**: only for ISO-NE, a free web services account.
- **High price threshold** ($/MWh) and **refresh interval** (markets publish every 5 minutes).

NYISO and MISO need no account. Use **Test the connection** to check your settings. Credentials are only sent to the market's own servers.

## Usage

The integration creates one device with the real-time LMP and its energy, congestion and loss components, in $/MWh, with history.

## Scenes and dashboards

**Triggers**: _Price above threshold_ (the LMP just reached your threshold) and _Negative price_, filterable by market. **Action**: _Refresh the price_ reads the LMP now and returns the price, the congestion, whether it is above the threshold and its time. **Widget**: _LMP price_ shows the live price and congestion, the market, the price level and a refresh button.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-pjm-miso-nyiso-iso-ne-lmp/issues).
