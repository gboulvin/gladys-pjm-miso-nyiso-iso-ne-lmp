# PJM

Lokale Grenzpreise (LMP) von PJM, MISO, NYISO und ISO-NE, für indexierte Stromtarife im Nordosten und Mittleren Westen der USA.

## Installation

1. Öffnen Sie in Gladys **Integrationen**, dann den Store für externe Integrationen.
2. Suchen Sie **PJM** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist: Die Integration erscheint in der Liste.

## Konfiguration

Öffnen Sie den Tab **Konfiguration** und tragen Sie ein:

- **Markt**: NYISO, MISO, PJM oder ISO-NE.
- **Knoten / Zone**: NYISO-Zonenname (z. B. `N.Y.C.`), MISO-Knotenname, PJM-`pnode_id` oder ISO-NE-Standort-ID (z. B. `4000`).
- **PJM-Abonnementschlüssel**: nur für PJM, ein kostenloser Schlüssel von [Data Miner](https://dataminer2.pjm.com/).
- **ISO-NE-Benutzername und -Passwort**: nur für ISO-NE, ein kostenloses Webservice-Konto.
- **Schwelle für hohen Preis** ($/MWh) und **Aktualisierungsintervall** (die Märkte veröffentlichen alle 5 Minuten).

NYISO und MISO brauchen kein Konto. Mit **Verbindung testen** prüfen Sie Ihre Einstellungen. Zugangsdaten gehen nur an die Server des Marktes.

## Verwendung

Die Integration legt ein Gerät mit dem Echtzeit-LMP und seinen Komponenten Energie, Engpass und Verluste an, in $/MWh, mit Verlauf.

## Szenen und Dashboards

**Auslöser**: _Preis über Schwelle_ (der LMP hat Ihre Schwelle erreicht) und _Negativer Preis_, nach Markt filterbar. **Aktion**: _Preis aktualisieren_ liest den LMP jetzt und liefert Preis, Engpass, Schwellenüberschreitung und Zeit. **Widget**: _LMP-Preis_ zeigt Preis und Engpass live, den Markt, das Preisniveau und eine Aktualisieren-Schaltfläche.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-pjm-miso-nyiso-iso-ne-lmp/issues).
