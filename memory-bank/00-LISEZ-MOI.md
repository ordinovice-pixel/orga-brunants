# Memory bank — Outil de gestion « Les Brunants »

Mise à jour : 03/12/2026 · Tenue par Jeff (OrdiNovice) et Claude

Cette memory bank est la **trace de référence** du projet : ce qui a été décidé, où on en est, quels fichiers existent et à quoi ils servent. Elle évite de tout redemander ou de rescanner les dossiers à chaque conversation.

## Les fichiers de la memory bank

| Fichier | Contenu | Quand le lire |
|---|---|---|
| `00-LISEZ-MOI.md` | Ce fichier : sommaire et règles de tenue | Toujours en premier |
| `01-contexte-projet.md` | Association, personnes, objectifs, contraintes, charte graphique | Pour situer le projet |
| `02-etat-avancement.md` | Où on en est, lot en cours, prochaine action, ce qu'on attend | **Au début de chaque séance de travail** |
| `03-decisions.md` | Registre numéroté des décisions (DEC-xxx), avec date et source | Avant de changer une règle ou un comportement |
| `04-architecture-technique.md` | Stack, onglets du classeur, automatisations, déploiement | Avant de toucher au code ou aux données |
| `05-carte-des-fichiers.md` | Chaque fichier (code, outils, livrables, Drive) et son rôle | Pour savoir quel fichier fait quoi |
| `06-journal-evolutions.md` | Historique daté des versions (POC puis lots) | Pour retrouver quand et pourquoi une chose a changé |
| `07-questions-ouvertes.md` | Points à trancher, avec qui et pour quand | Avant une réunion ou un nouveau lot |
| `08-lecons-et-procedures.md` | Pièges rencontrés, procédures d'installation et de mise à jour | En cas de problème ou de mise à jour dans Google |

## Règles de tenue

1. **Une information, un seul endroit.** Les autres fichiers renvoient vers lui (ex. « voir DEC-012 »).
2. **À la fin de chaque séance** (lot livré, réunion, décision) : mettre à jour `02`, ajouter une ligne dans `06`, et compléter `03` / `07` si besoin. La date de mise à jour en tête de chaque fichier est changée.
3. **Une question tranchée** passe de `07` à `03` (elle devient une décision avec un numéro).
4. **Un nouveau fichier de code ou un nouveau livrable** est ajouté dans `05` au moment où il est créé.
5. Les noms des personnes et les montants sont ceux validés par le bureau. En cas de doute (transcription automatique), le signaler par « (à vérifier) ».

## Pour Claude, au début d'une conversation

- Lire `02-etat-avancement.md` puis le fichier utile pour la demande.
- **Le dossier de travail de Claude ne survit pas d'une conversation à l'autre.** La version de référence du code est le **dépôt GitHub** `ordinovice-pixel/orga-brunants` (dossier `apps_script/`, voir `05`). Pour reprendre le développement, cloner le dépôt (à défaut, demander le dernier ZIP à Jeff) ; ne pas repartir de zéro ni réécrire un fichier de mémoire.
- Méthode inchangée : modifications ciblées sur la version précédente, jamais de réécriture complète (voir DEC-030).
- Chaque fichier de `apps_script/` finit par une **marque de fin** avec son empreinte, contrôlée par `setup` (DEC-100) : après toute modification, les générateurs relancent `outils/empreintes.py` ; vérifier avant commit avec `python3 outils/empreintes.py --verifier`.
- **Vraies données à garder en mémoire pour chaque itération** (relues sur le PC de Jeff, dossier relié `Documents\Atelier brunants 2025 - 2026\Projet nouvelle Organisation\`, jamais copiées dans le dépôt) :
  - le fichier des **adhérents** (DEC-089) ;
  - le fichier **`Coordonnées Prestataires.xlsx`** (18 prestataires, DEC-101).
  Dans le classeur de l'outil, ils sont protégés : ni la réinitialisation ni `setup` n'y touchent. Les tests et l'aperçu n'utilisent que des données fictives au même format.
- Proposer en fin de séance la mise à jour de la memory bank, puis **commiter** dans le dépôt GitHub privé (voir DEC-033 et `08`).
