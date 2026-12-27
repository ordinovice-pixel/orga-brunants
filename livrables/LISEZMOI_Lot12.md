# Outil de gestion « Les Brunants » — Lot 12 : mise en service (version opérationnelle)

La période de test est terminée. Ce lot fait passer l'outil en **version opérationnelle**. Il s'installe **par-dessus le lot 11**.

Il apporte deux fonctions, à lancer depuis l'éditeur Apps Script, comme `setup` :
- `verifierMiseEnService` fait une simulation, sans rien modifier ;
- `miseEnService` retire les données de test, une seule fois.

**Aucun écran de l'outil ne change.** Toutes les fonctions restent les mêmes.

Tes choix du 27/12/2026 :
- **Données réelles** : en dehors des adhérents et des prestataires, rien n'a été saisi en vrai pendant les tests. Tout le reste est donc retiré.
- **Mode entraînement** : il reste à **Oui** après la mise en service. Les e-mails partent encore vers l'adresse de test. Tu le passeras à Non toi-même (voir le point 6).

## 1. Ce que fait la mise en service

| | |
|---|---|
| **Conservé à l'identique** | Le fichier des adhérents (onglet Adherents : toutes les fiches, toutes les colonnes, y compris les cases du Maillon), la liste des prestataires (avec « Autre »), les catégories du budget, les paramètres |
| **Retiré (données de test)** | Activités, inscriptions, échéances, recettes, dépenses, budgets (et recettes prévues), locations de mobil-home, Maillons d'essai |
| **Remis à zéro** | Le journal (onglet Journal). Sa première ligne devient « Mise en service — Version opérationnelle ». L'ancien journal reste dans la sauvegarde « fin des tests ». |
| **Sauvegardé** | `Sauvegarde_Brunants_AAAA-MM-JJ_FIN_DES_TESTS` est faite **avant**. Elle garde tout l'état de fin des tests. `Sauvegarde_Brunants_AAAA-MM-JJ_MISE_EN_SERVICE` est faite **après** : c'est l'état de départ de la version opérationnelle. Ces deux sauvegardes ne sont **jamais** mises à la corbeille par la rotation des 24 sauvegardes. |
| **Verrouillé** | L'outil ne recharge plus jamais de données d'entraînement : ni par `setup`, ni par « Réinitialiser les données d'entraînement », qui refuse désormais d'agir. Une nouvelle mise en service est aussi refusée. |

La mise en service est refusée, sans rien modifier, dans trois cas :
- l'onglet Adherents est vide ;
- les adhérents ne sont pas les vrais (aucun import, ou seulement des adresses en example.com) ;
- la mise en service a déjà été faite.

Si des fiches n'ont qu'une adresse fictive en example.com, la simulation les signale, mais ne les supprime pas.

## 2. Avant de commencer

1. Prévenez le bureau : personne ne saisit dans l'outil pendant l'opération (20 minutes).
2. Dans l'outil, cliquez sur **💾 Sauvegarder maintenant**.

## 3. Installer et mettre en service (20 minutes)

1. Ouvrez `Assistant_mise_a_jour_Lot12.html`.
2. Recopiez les **4 fichiers** : `Code.gs`, `Donnees.gs`, `Automatisations.gs`, `Import.gs`.
   - Pour chaque fichier, testez d'abord le collage avec « 🔎 Vérifier le collage ».
   - La case « Fait » se coche toute seule quand le collage est identique.
3. 💾 **Enregistrez**, puis lancez **`setup`**. Le journal affiche « Contrôle des fichiers : 20 fichiers complets et à jour ».
   - `setup` ne modifie aucune donnée.
   - Il indique encore les onglets déjà remplis, car la mise en service n'est pas encore faite.
4. Publiez la nouvelle version :
   - **Déployer → Gérer les déploiements** → ✏️ → **Nouvelle version** → **Déployer** ;
   - **notez le numéro de version** affiché, par exemple « Version 23 ». C'est le point de retour du code (point 5).
5. Appuyez sur `F5` dans l'outil. Le bas du menu de gauche affiche « Version opérationnelle · **Lot 12** — version opérationnelle… ».
6. **Simulation** : dans Apps Script, choisissez **`verifierMiseEnService`** dans la liste à côté de « Débogage », puis cliquez sur **▷ Exécuter**. Le journal d'exécution affiche :
   - « SIMULATION — rien n'a été modifié » ;
   - « Conservé tel quel : Adherents (N ligne(s)), Prestataires (…), Categories (…) » ;
   - « Données de test à retirer : Activites (…), Inscriptions (…), … » ;
   - « Tout est prêt ».

   S'il affiche une ligne ⛔, ne lancez rien et envoie-moi le texte.
7. **Mise en service** : choisissez **`miseEnService`**, puis cliquez sur **▷ Exécuter**. Comptez 1 à 2 minutes. Attendez « Mise en service terminée » : le journal d'exécution donne le nom des deux sauvegardes permanentes.
8. Dans l'outil, cliquez sur **⟳ Actualiser**.

## 4. Contrôles après la mise en service (10 minutes)

- [ ] **Adhérents** : même effectif qu'avant, et quelques fiches ouvertes sont intactes (coordonnées, Maillon, cotisation offerte).
- [ ] **Prestataires** : même liste qu'avant, avec « Autre ».
- [ ] **Activités**, **Budget & Compta**, **Mobil-home**, **Maillon** (historique des envois) : vides.
- [ ] **Tableau de bord** : il s'affiche sans erreur, et les indicateurs financiers sont à 0.
- [ ] **Administration → Catégories** : toutes les catégories du bureau sont là.
- [ ] **Administration → Journal des opérations** : une ligne « Mise en service » et une ligne « Sauvegarde ».
- [ ] **Administration → Sauvegardes** : on y trouve `…_FIN_DES_TESTS` et `…_MISE_EN_SERVICE`.
- [ ] **Administration → Réinitialiser les données d'entraînement** : le bouton refuse, avec le message « L'outil est en service depuis le … ».
- [ ] **Essai** : créez une activité « EXERCICE mise en service ». Elle reçoit le numéro ACT-2027-001 (ou de l'année choisie). L'annonce part seulement à l'adresse de test. Supprimez ensuite l'activité.

## 5. Revenir en arrière (procédure de retour)

Trois niveaux, du plus léger au plus complet :

| Besoin | Ce qu'on fait |
|---|---|
| **Revenir aux données de départ** (juste après la mise en service, ou après une fausse manœuvre) | Outil → **Administration → Sauvegardes** → `Sauvegarde_Brunants_…_MISE_EN_SERVICE` → **Vérifier**, puis **Restaurer**. L'outil sauvegarde d'abord l'état actuel. Après quelques semaines d'usage, restaurez plutôt la **dernière sauvegarde ordinaire**, pour ne pas perdre les saisies. |
| **Revenir au code de la version opérationnelle** (après un lot futur qui poserait problème) | Apps Script → **Déployer → Gérer les déploiements** → ✏️ → Version : choisissez **le numéro noté au point 3.4** → **Déployer**. L'outil revient tout de suite à cette version, à la même adresse. Ensuite, recopiez les fichiers de la version (voir la ligne suivante) : les tâches automatiques (sauvegarde mensuelle, envois programmés) utilisent le code enregistré dans l'éditeur, pas la version publiée. |
| **Réinstaller entièrement le code de la version opérationnelle** | Dossier `Version_operationnelle_2026-12-27` → `Assistant_installation.html` : les 21 fichiers de cette version, chacun avec « 🔎 Vérifier le collage ». Recopiez-les dans le **même** projet Apps Script, lancez `setup`, puis publiez une nouvelle version. Le code est aussi gardé sur GitHub, dans la branche `version-operationnelle-2026-12-27`. |

**Annuler complètement la mise en service** (retrouver les données de test) : restaurez `…_FIN_DES_TESTS`. Ce n'est utile que pour consulter l'ancien état. L'outil reste « en service » : il ne rechargera pas de nouvelles données fictives par lui-même.

**Copie hors du Drive** : téléchargez sur le PC ou le NAS le fichier `Sauvegarde_Brunants_…_MISE_EN_SERVICE.xlsx` (dossier `Outil_Brunants/Sauvegardes`). C'est la copie de secours de l'état de départ.

## 6. Ce qu'il faut supprimer dans le Drive (compte des Brunants)

L'outil ne supprime aucun fichier du Drive. Les documents fabriqués pendant les tests restent dans `Outil_Brunants`. Il ne reste aucun lien vers eux : tu peux les supprimer **après la mise en service**.

| Dossier dans `Outil_Brunants` | Quoi faire |
|---|---|
| `Activites` | Supprimer **tous les sous-dossiers** (un par activité d'essai : fiches d'inscription, plaquettes). |
| `Fiches_inscription` | Supprimer **tous les fichiers** (fiches Google Docs et PDF des activités d'essai). |
| `Pieces_jointes` | Supprimer **tous les fichiers** (pièces jointes des annonces d'essai). |
| `Maillon` | Supprimer les PDF et les images d'essai. Garder un vrai numéro du Maillon si Patrice veut l'archiver. |
| `Tests_import` | Supprimer **tous les fichiers**. Ce sont des copies du classeur faites pour tester les imports : elles contiennent les vrais adhérents, donc elles ne doivent pas traîner. |
| `Sauvegardes` | **Garder** les deux sauvegardes permanentes `…_FIN_DES_TESTS` et `…_MISE_EN_SERVICE` (copie et .xlsx). Les sauvegardes plus anciennes datent de la période de test : supprime-les quand tu le souhaites (conseillé : après un mois sans problème). Sinon, la rotation les retire toute seule au fil des mois. |

**À ne jamais supprimer** : le classeur `Brunants_Donnees`, le dossier `Outil_Brunants` et ses sous-dossiers eux-mêmes. Si un sous-dossier est supprimé par erreur, l'outil le recrée au premier besoin.

Ensuite, si tu veux, vide la **corbeille** du Drive : Google garde les fichiers supprimés 30 jours. Les e-mails « [ENTRAÎNEMENT] » reçus sur l'adresse de test peuvent aussi être supprimés. L'outil n'a rien créé dans Google Agenda.

## 7. Plus tard : passer en mode réel

Quand le bureau est prêt :
1. Si un groupe Google des adhérents existe, renseigne son adresse dans **Administration → Paramètres → Adresse de la liste de diffusion**. Les annonces et le Maillon partiront alors en un seul e-mail.
2. Passe **Mode entraînement** à **Non**. Le bandeau orange disparaît, et les e-mails (annonces, Maillon, rappels de cotisation, point des paiements) partent vraiment aux adhérents.

## Fichiers du lot

- `Assistant_mise_a_jour_Lot12.html` : les 4 fichiers à recopier, avec le contrôle du collage.
- `Assistant_installation.html` : les 21 fichiers de la version opérationnelle (réinstallation complète).
- `Version_operationnelle_2026-12-27/` : l'archive de la version, pour revenir en arrière.
- `guide/Guide_utilisation_Brunants.html` : le guide, marqué « version opérationnelle », avec la nouvelle fiche « La mise en service et le retour en arrière ».
- `Apercu_local_Brunants.html` : l'aperçu hors ligne (données fictives).
