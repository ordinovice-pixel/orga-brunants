# Version opérationnelle de l'outil « Les Brunants » — archive du 27/12/2026

Ce dossier garde **la version mise en service le 27/12/2026** (lot 12). Il sert à revenir à cette version si une évolution future posait problème.

| Fichier | Rôle |
|---|---|
| `Assistant_installation.html` | Les **21 fichiers** du code de cette version, chacun avec « 📋 Copier » et « 🔎 Vérifier le collage ». |
| `LISEZMOI.md` | Ce fichier. |

Le même code se trouve sur GitHub :
- branche `version-operationnelle-2026-12-27` du dépôt `ordinovice-pixel/orga-brunants` ;
- dossier `outils/reference_lot12` de la branche `main`.

## Revenir à cette version

1. Dans l'outil, cliquez sur **💾 Sauvegarder maintenant**.
2. **Retour immédiat de l'outil** : Apps Script → **Déployer → Gérer les déploiements** → ✏️ → Version : choisissez le numéro noté à la mise en service (`LISEZMOI_Lot12.md`, point 3.4) → **Déployer**.
3. **Code de l'éditeur** : ouvrez `Assistant_installation.html` et recopiez les 21 fichiers dans le **même** projet Apps Script (celui du classeur `Brunants_Donnees`). Contrôlez chaque fichier avec « 🔎 Vérifier le collage ».
   - Gardez le même projet : c'est lui qui garde la mémoire de la mise en service.
   - Ainsi, aucune donnée d'entraînement n'est rechargée.
4. 💾 **Enregistrez**, lancez **`setup`**, puis **publiez une nouvelle version** du déploiement existant.
5. **Données** (seulement si elles doivent elles aussi revenir en arrière) : Administration → Sauvegardes. Restaurez soit la dernière sauvegarde ordinaire, soit `Sauvegarde_Brunants_…_MISE_EN_SERVICE` (l'état de départ, jamais supprimé).
