# 05 — Carte des fichiers

Mise à jour : 27/12/2026

But : savoir **quel fichier fait quoi** sans parcourir les dossiers. À compléter à chaque création de fichier.

## 0. Dépôt GitHub (référence de tout le projet)

Dépôt privé **https://github.com/ordinovice-pixel/orga-brunants** (compte personnel de Jeff), branche `main`. L'application GitHub « Claude » y est installée (accès limité à ce dépôt).

| Élément du dépôt | Contenu |
|---|---|
| `README.md` | Présentation complète : raison du projet, fonctionnalités, avantages, stack, guide HTML, données personnelles, méthode IA, historique, installation, organisation du dépôt |
| `.gitignore` | Exclusions : confidentiel, données personnelles réelles, fichiers lourds, journaux et temporaires |
| `memory-bank/` | Cette memory bank (copie identique aux documents du projet claude.ai) |
| `docs/` | Cahier des charges opérationnel, compte rendu du 11/08, `Description_des_tables.md` (générée depuis le schéma), `Presentation_vitrine.md` (cas client **anonymisé**, DEC-090), `captures/` (24 captures de l'outil + 6 du guide, adhérents aux noms inventés, galerie `captures/LISEZMOI.md`) |
| `apps_script/` | **Code de l'outil, version opérationnelle lot 12** (21 fichiers) + `LISEZMOI.md` (rôle de chaque fichier) |
| `outils/` | Simulateur, tests serveur et interface, générateurs, versions de référence `reference_lot3` … `reference_lot12`, `test_serveur_lot12.js` (mise en service), `test_assistant_mise_a_jour.py`, `empreintes.py` (marques de fin, DEC-100) + `LISEZMOI.md` |
| `livrables/` | `LISEZMOI_Lot12.md` (**mise en service** : procédure, contrôles, retour en arrière, nettoyage du Drive), `Assistant_mise_a_jour_Lot12.html` (4 fichiers), `Version_operationnelle_2026-12-27/` (archive de la version mise en service : 21 fichiers + procédure de retour) ; LISEZMOI des lots 1 à 8 (le lot 8 avec checklist et changements pour le bureau), assistant d'installation, assistant de mise à jour du lot 8, aperçu local, modèle d'import, `guide/` (guide illustré) |

Depuis le 02/11/2026, **le dépôt est la version de référence du code** (même contenu que `Outil_Brunants_Lot8.zip`). Pour reprendre le développement : cloner le dépôt.

## 1. Code Apps Script (21 fichiers, dossier `apps_script/` du dépôt)

> **Version de référence : dossier `apps_script/` du dépôt GitHub**, version opérationnelle lot 12 (`VERSION_OUTIL` « Lot 12 — version opérationnelle : mise en service, données de test retirées (décembre 2026) »), archivée dans `livrables/Version_operationnelle_2026-12-27` et la branche `version-operationnelle-2026-12-27`. Historique : (lot 8, `VERSION_OUTIL` « Lot 8 — annonces programmées, report d'activité, effectif en temps réel (novembre 2026) »). Copie identique : `Outil_Brunants_Lot8.zip`.

| Fichier | Rôle | Si on cherche… |
|---|---|---|
| `appsscript.json` | Manifeste : V8, fuseau Europe/Paris, mode d'exécution de l'application web, autorisations | une autorisation Google, le fuseau |
| `Code.gs` | `doGet()` (affiche l'outil), `include()`, **`setup()`** (installation, onglets, dossiers, déclencheur), menu « Brunants » du classeur ; **lot 12** : `verifierMiseEnService`, `miseEnService`, `miseEnServiceFaite_` (propriété `MISE_EN_SERVICE`) | l'installation, la création des dossiers, la mise en service |
| `Donnees.gs` | **Description des 12 onglets** (colonnes, validations), lecture robuste, écriture sous verrou, journal, paramètres | une colonne, une liste déroulante, une ligne ignorée |
| `DonneesFictives.gs` | Jeu d'entraînement : catégories du bureau, budgets, adhérents fictifs, activités, inscriptions, mobil-home ; réinitialisation (n'écrase pas les adhérents réels, DEC-089) | les données de test |
| `Automatisations.gs` | Paiement → recette, remboursement, échéances, mobil-home, fiche d'inscription, e-mails (Cci), **annonces programmées et relances** (`envoisProgrammes`), pièce jointe (`deposerPieceJointe`), **report** (`reporterActivite`), sauvegardes | une automatisation |
| `Import.gs` | Assistant d'import côté serveur : contrôle, test dans une copie, ajouter / remplacer, marque ADHERENTS_REELS ; sauvegardes (liste, vérification, restauration) | l'import, la restauration |
| `Index.html` | Squelette de la page unique et inclusion de tous les fichiers ci-dessous | l'ordre des rubriques |
| `Styles.html` | Charte graphique du POC, 3 zones colorées | une couleur, une mise en forme |
| `Logo.html` | Logo en base64 | le logo |
| `Js_Commun.html` | Socle de l'interface : état `APP`, appels serveur, **sélecteur d'année**, navigation, notifications, formulaires, **composant Liste** (recherche, filtres, tri, Modifier / Supprimer, export CSV) | un comportement commun à toutes les listes |
| `Js_TableauDeBord.html` | Rubrique Tableau de bord | lot 5 |
| `Js_Adherents.html` | Rubrique Adhérents : indicateurs, fiche, liste, archives, historique | lot 2 |
| `Js_Budget.html` | Rubrique Budget & Compta | lot 3 |
| `Js_Activites.html` | Rubrique Activités : fiche, inscriptions, échéances, mobil-home, subventions, coût par activité | lot 4 |
| `Js_Prestataires.html` | Rubrique Prestataires | lot 3 |
| `Js_Calendrier.html` | Rubrique Calendrier | lot 5 |
| `Js_Procedures.html`, `Js_AG.html`, `Js_NAS.html` | Rubriques reprises du POC | lot 5 |
| `Js_Administration.html` | Paramètres, mode entraînement, sauvegardes et restauration, catégories et descriptifs, réinitialisation, avertissements de lecture | l'administration |
| `Js_Import.html` | Assistant d'import côté navigateur : lecture CSV / Excel (SheetJS), correspondance des colonnes, rapport | l'import |

## 2. Outils de Claude (dossier `outils/` du ZIP, **ne pas copier dans Apps Script**)

| Fichier | Rôle |
|---|---|
| `faux_gas.js` | Simulateur des services Google pour tester hors ligne |
| `test_serveur.js`, `test_serveur_lot2.js` … `_lot8.js`, `test_serveur_import.js` | Tests automatiques du serveur, lot par lot (≈ 390 vérifications, tous rejoués à chaque lot) |
| `test_interface_lot*.py` | Tests Playwright de l'interface sur l'aperçu (≈ 410 vérifications) |
| `construire_apercu.py` | Fabrique `Apercu_local_Brunants.html` |
| `construire_assistant_mise_a_jour.py` | Fabrique `Assistant_mise_a_jour_LotN.html` (fichiers modifiés seulement) |
| `construire_assistant_installation.py` | Fabrique `Assistant_installation.html` (les 21 fichiers, nouvelle installation) |
| `construire_modele_import.py` | Fabrique `Modele_import_adherents.xlsx` |
| `empreintes.py` | Marques de fin et empreintes des fichiers de `apps_script/`, liste des empreintes attendues dans `Code.gs` ; appelé par les générateurs ; `--verifier` avant commit (DEC-100) |
| `test_serveur_controle.js` | Contrôle des fichiers au lancement de `setup` (15 vérifications) |
| `reference_lotN/` | Copie des fichiers du lot précédent, sert à détecter ce qui a changé |

## 3. Livrables à la racine de chaque ZIP

| Fichier | Rôle | Pour qui |
|---|---|---|
| `Assistant_mise_a_jour_LotN.html` | Une carte par fichier modifié, bouton « Copier le contenu » | Jeff, pour mettre à jour Google |
| `Assistant_installation.html` | Installation complète sur un nouveau projet | Nouvelle installation |
| `LISEZMOI_LotN.md` | Étapes de mise à jour, contenu du lot, **tests manuels avec valeurs attendues**, choix à valider | Jeff |
| `Apercu_local_Brunants.html` | Aperçu hors ligne (rien n'est enregistré) | Démonstration sans Google |

Historique des ZIP : `Outil_Brunants_Lot1.zip` → `…Lot2.zip` (6 fichiers modifiés) → `…Lot3.zip` (9) → `…Lot4.zip` (11) → `…Lot4b/4c` → `…Lot5` → `…Lot6` → `…Lot6b` → `…Lot6c` → `…Lot8.zip` (14 fichiers modifiés). Le dépôt GitHub garde tout ; garder aussi le dernier ZIP sur le poste de Jeff et sur le NAS. → `…Lot9.zip` (20 fichiers : marques de fin) → correctif 9b (`Code.gs`) → lot 9c (`Assistant_mise_a_jour_Lot9c.html`, 5 fichiers, `LISEZMOI_Lot9c.md` ; tests `test_serveur_lot9c.js` et `test_interface_lot9c.py`) → lot 9d (`Assistant_mise_a_jour_Lot9d.html`, 7 fichiers, `LISEZMOI_Lot9d.md` ; tests `test_serveur_lot9d.js` et `test_interface_lot9d.py`) → lot 10 (`Assistant_mise_a_jour_Lot10.html`, 10 fichiers, `LISEZMOI_Lot10.md` ; tests `test_serveur_lot10.js` et `test_interface_lot10.py`) → lot 11 (`Assistant_mise_a_jour_Lot11.html`, 9 fichiers, `LISEZMOI_Lot11.md` ; tests `test_serveur_lot11.js` et `test_interface_lot11.py`)

## 4. Sur le Drive des Brunants

`Mon Drive / Nouvelle Organisation / Outil_Brunants/`

| Élément | Rôle |
|---|---|
| `Brunants_Donnees` | **Le classeur de données** (12 onglets) ; le projet Apps Script lui est rattaché (Extensions → Apps Script) |
| `Sauvegardes/` | `Sauvegarde_Brunants_AAAA-MM-JJ` + export .xlsx |
| `Fiches_inscription/` | Fiches d'inscription générées jusqu'au lot 8 (Doc + PDF) |
| `Activites/` | Lot 9 : un dossier par activité (`ACT-AAAA-xxx — nom`) avec sa plaquette et sa fiche d'inscription (DEC-102) |
| `Maillon/` | Lot 11 : les numéros du Maillon (PDF) et les images des mails, déposés depuis l'outil sans doublon (DEC-118) |
| `Pieces_jointes/` | Lot 8 : fiches et plaquettes jointes aux annonces ; depuis le lot 9, seulement en attente de la création de l'activité (le fichier rejoint ensuite le dossier de l'activité) |

## 5. Documents du projet claude.ai

| Fichier | Rôle |
|---|---|
| `claude/compte-rendu-2026-08-11-reunion-prototype.md` | Compte rendu de la réunion de présentation du prototype au président |
| `claude/prompt-outil-operationnel.md` | **Cahier des charges de la version opérationnelle** (§1 à §10) : référence de tous les lots |
| `memory-bank/*.md` | Cette memory bank |

## 6. Documents antérieurs (chez Jeff)

| Fichier | Rôle |
|---|---|
| POC HTML V4 puis V5 / pass 6 (fichier unique ~150 Ko) | Prototype validé : référence visuelle de l'interface |
| CDC V1 (9 modules) et V2 (7 chantiers), comparatif V1/V2, liste d'arbitrages | Cahier des charges initial |
| `Pilotage_Brunants_2026.xlsx` | Classeur de pilotage (6 onglets, ~50 formules) |
| 12 modèles de mails YAMM | Adhésion / activités / vie associative |
| Présentations PowerPoint (CDC 17 diapos, synthèse 11 diapos, prototype 7 diapos du 07/10) | Supports de présentation |
| Mode d'emploi du POC (Word, 12 pages) | Guide rubrique par rubrique du prototype |
| **`Coordonnées Prestataires.xlsx`** (dossier `Projet nouvelle Organisation\`, PC de Jeff, relié à Claude) | **Vrais prestataires** (18, mis à jour le 26/10/2026), importés au lot 9 (DEC-101). À relire sur le PC à chaque itération ; jamais copié dans le dépôt ni dans un ZIP |
| `Création Outil Gestion\Modifications_outil_Brunants_2026-11-24.docx` | Demandes de la réunion du 24/11 (19 modifications, 3 divers, 11 suggestions) : source du lot 9 |

## 7. Guide d'utilisation pour le bureau (22/10/2026)

| Fichier | Rôle |
|---|---|
| `livrables/guide/Guide_utilisation_Brunants.html` | **Le guide** : fichier autonome (~3 Mo, images intégrées), hors ligne, téléphone, impression. Ancres stables (`#adh-liste`, `#act-suivi`, `#tuto-rembourser`…) et `window.GuideBrunants.aller(id)` pour un futur bouton « ? » ; à ouvrir à terme depuis la rubrique 6. Procédures |
| `guide/source/guide_source.html` | Squelette : styles, volet vert, accueil (« Je veux… », index), Les bases |
| `guide/source/rub_1_tdb.html` … `rub_5_fin.html` | Une rubrique par fichier (Prestataires, Calendrier, À venir, Administration et Glossaire dans `rub_5_fin`) |
| `guide/source/guide.js` | Navigation, index automatique, recherche libre (accents ignorés, synonymes dans `SYN`) |
| `guide/outils/captures_guide.py` | Les captures (89 au lot 11), prises dans `Apercu_local_Brunants.html` (données fictives) en rejouant les 10 exercices |
| `guide/outils/construire_guide.py` | Assemble le fichier unique, contrôle ancres et liens |
| `guide/outils/verifier_guide.py` | Erreurs JS, 18 recherches types, ancres, affichage téléphone |
| `guide/LISEZMOI_Guide.md` | Contenu et commandes de régénération après un nouveau lot |
