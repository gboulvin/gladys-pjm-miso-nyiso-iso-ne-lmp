# PJM

Prix marginaux locaux (LMP) de PJM, MISO, NYISO et ISO-NE, pour les offres d'énergie indexées du Nord-Est et du Midwest des États-Unis.

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis le store des intégrations externes.
2. Cherchez **PJM** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur : l'intégration apparaît dans la liste.

## Configuration

Ouvrez l'onglet **Configuration** et renseignez :

- **Marché** : NYISO, MISO, PJM ou ISO-NE.
- **Nœud / zone** : nom de zone NYISO (ex. `N.Y.C.`), nom de nœud MISO, `pnode_id` PJM ou identifiant de lieu ISO-NE (ex. `4000`).
- **Clé d'abonnement PJM** : uniquement pour PJM, clé gratuite de [Data Miner](https://dataminer2.pjm.com/).
- **Identifiant et mot de passe ISO-NE** : uniquement pour ISO-NE, compte gratuit de services web.
- **Seuil de prix élevé** ($/MWh) et **intervalle de rafraîchissement** (les marchés publient toutes les 5 minutes).

NYISO et MISO n'exigent aucun compte. Utilisez **Tester la connexion** pour vérifier vos réglages. Les identifiants ne sont envoyés qu'aux serveurs du marché.

## Utilisation

L'intégration crée un appareil avec le LMP temps réel et ses composantes énergie, congestion et pertes, en $/MWh, avec historique.

## Scènes et tableaux de bord

**Déclencheurs** : _Prix au-dessus du seuil_ (le LMP vient d'atteindre votre seuil) et _Prix négatif_, filtrables par marché. **Action** : _Actualiser le prix_ lit le LMP maintenant et renvoie le prix, la congestion, le dépassement du seuil et l'heure. **Widget** : _Prix LMP_ montre le prix et la congestion en direct, le marché, le niveau de prix et un bouton d'actualisation.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez une issue sur le [dépôt GitHub](https://github.com/gboulvin/gladys-pjm-miso-nyiso-iso-ne-lmp/issues).
