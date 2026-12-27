# 04 — Architecture technique

Mise à jour : 27/12/2026

## Vue d'ensemble

```
Navigateur (page unique à onglets, une rubrique par onglet)
   │  google.script.run
   ▼
Application web Apps Script (Code.gs, Donnees.gs, Automatisations.gs…)
   │  lecture à chaque chargement / écriture sous LockService
   ▼
Classeur Google Sheets « Brunants_Donnees » (13 onglets depuis le lot 11)
   ├─ Drive : Outil_Brunants/Sauvegardes/        (copies mensuelles + .xlsx)
   ├─ Drive : Outil_Brunants/Fiches_inscription/ (Google Docs + PDF)
   └─ MailApp (redirigé en mode entraînement)
```

## Stack

- Front : HTML / CSS / JavaScript « vanilla », Chart.js 4.4.1 et chartjs-plugin-datalabels 2.2.0, SheetJS 0.18.5 pour l'assistant d'import (tous depuis cdnjs).
- Serveur : Google Apps Script (V8, fuseau Europe/Paris), HtmlService, LockService, MailApp, DriveApp, DocumentApp (depuis le lot 4).
- Données : Google Sheets, en-têtes en français, première ligne figée, dates JJ/MM/AAAA, montants en nombres. **Aucune formule indispensable** : les calculs sont faits par l'application.

## Les 13 onglets du classeur

| Onglet | Contenu | Remarques |
|---|---|---|
| `Adherents` | Fiche complète (ID ADH-xxxx, type, adresse, région calculée, contacts, cotisation, Facebook, Maillon, conjoint, décès, désinscription…) ; lot 10 : cotisation offerte pour l'année (`cotisationOfferte`, tenue par l'outil, DEC-116) ; lot 11 : Maillon par mail (`maillonMail`, défaut Oui), par papier (`recoitMaillon`, renommée), rien envoyer (`maillonRien`) (DEC-117) | Clé commune à toutes les tables |
| `Activites` | ID ACT-AAAA-xxx, catégorie, dates, descriptif (= texte du mail), budget prévu global, coût pour l'adhérent, coût budgété pour l'association (lot 9c : `calculerChamps_` le fixe à budget ÷ places quand les deux sont remplis), participation (automatique), nombre d'échéances (1 à 12), notification ; lot 8 : envoi programmé le / heure, relance programmée le, pièce jointe, annonce envoyée le, relance envoyée le, date initiale (avant report) ; lot 9 : notes internes, envoyer la fiche à l'organisateur, dossier Drive de l'activité, point des paiements envoyé le ; lot 10 : réponse souhaitée avant le, image du mail, et la synthèse de diffusion tenue par l'outil (`diffEnvoiAutre`, `diffRelanceAutre`, `diffDrive`, `diffFacebook`, `diffCommentaire`, `diffMaj`, DEC-111) | Les 3 derniers champs sont tenus par l'outil (`serveur: true`), jamais effacés par un formulaire |
| `Inscriptions` | Lien activité ↔ adhérent, statut, montant dû | |
| `Echeances` | Une ligne par échéance ; Payé, date, ID recette générée, remboursé, ID dépense générée | Dates prévues réparties jusqu'à la veille de l'activité |
| `Recettes` | ID REC-AAAA-xxxx ; budgété / hors budget ; origine (manuelle / automatique) ; mode de paiement, justificatif, commentaire ; lot 9d : année de cotisation (tenue par l'outil) | Cotisation réglée = recette 8.2 rattachée à l'adhérent pour l'année (DEC-110) |
| `Depenses` | ID DEP-AAAA-xxxx ; prestataire ; activité liée ; origine (manuelle / automatique / remboursement) ; mode de paiement, justificatif, commentaire | |
| `Categories` | Catégorie, sous-catégorie, type, « Ce qu'elle recouvre » | Catégories du bureau (DEC-087). Renommer cascade dans les autres tables |
| `Budgets` | Année, catégorie, budget prévisionnel ; lot 10 : `sens` (Dépenses / Recettes) | Unicité (année, catégorie, sens) ; recettes prévues = DEC-114 |
| `Prestataires` | ID PRE-xxx, coordonnées, objet / identifiant et portable (lot 9), début de relation ; **vrais prestataires importés depuis le lot 9** (propriété `PRESTATAIRES_REELS`, DEC-101) | Entrée « Autre » permanente |
| `MobilHome` | Adhérent, année, semaine, **camping**, coût, aide, part payée ; lot 10 : date du paiement, conjoint qui part aussi, aide du conjoint | Plafond 2 × 60 € par titulaire et par an, aux **premières semaines payées** ; couple de titulaires 2 × 60 € (DEC-115) |
| `Maillons` (lot 11) | ID MAI-AAAA-xxx, titre, date, objet, texte, image, PDF, envoi programmé ; suivi tenu par l'outil : statut, mode, prévus, envoyés, lots, reste à envoyer (ID), suivi | Onglet `facultatif` : une sauvegarde d'avant le lot 11 reste restaurable (DEC-118, 119) |
| `Parametres` | Mode entraînement, e-mail de test, aide mobil-home, départements IDF, nombre de sauvegardes (24), adresse de liste de diffusion (facultative), lien vers les agendas Google (LIEN_AGENDA), point des paiements à l'organisateur (JOURS_POINT_PAIEMENTS = 10, lot 9) | |
| `Journal` | Date, utilisateur, action, table, ID, résumé | Toutes les écritures et automatisations |

**Les catégories du bureau** (DEC-087) : 1. Séjours et villégiatures … 7. Fonctionnement association (dépenses et recettes liées), + 8. Subvention et Adhésions (recettes seulement : 8.1 Subvention, 8.2 Adhésion, 8.3 Dons, 8.4 Placements et intérêts — lot 10).

## Automatisations en place

| Déclencheur | Effet |
|---|---|
| Inscription à une activité | Crée autant d'échéances que prévu |
| Échéance cochée « Payé » | Crée la recette (décocher la supprime) |
| « Rembourser » | Crée une **recette négative** (origine « Remboursement ») liée à l'échéance, sans dépense (DEC-077) |
| Enregistrement d'une location de mobil-home | Calcule l'aide (plafond), crée dépense + recette ; ajout ou suppression recalcule les aides |
| Création d'une activité avec notification | E-mail aux adhérents (quota ≈ 100/jour en compte gratuit ; liste de diffusion possible) |
| Bouton fiche d'inscription | Google Doc + PDF (A4 portrait, 30 lignes, liste d'attente) dans le **dossier de l'activité** `Activites/ACT-… — nom`, l'ancienne fiche mise à la corbeille (`ficheInscription_`, lot 10) ; plus d'envoi à la génération : bouton « Envoyer l'état à jour » (`genererFicheInscription(id, true)`) |
| Annonce envoyée (lot 10) | Image de la plaquette dans le corps (`inlineImages` cid:plaquette) ; si « envoyer à l'organisateur » : mail « Annonce et fiche d'inscription » avec fiche + plaquette (`envoyerFicheOrganisateur_`, DEC-112, 113) |
| ✎ de la synthèse de diffusion (lot 10) | `majDiffusion` : date d'envoi / relance = le vrai mail programmé ; « autre moyen » = l'outil n'envoie pas (`envoisProgrammes` le respecte) (DEC-111) |
| 1er du mois, la nuit | Sauvegarde complète + .xlsx, 24 conservées (DEC-088) |
| Tous les quarts d'heure (`envoisProgrammes`) | Annonces programmées arrivées à échéance, puis relances (DEC-091, 093) ; échec noté « Échec … » dans la fiche ; lot 10 : relance non envoyée si inscrits ≥ places (« Non envoyée : complet ») |
| Enregistrement d'une activité « Ouvert aux inscriptions » sans date d'envoi | Annonce envoyée aussitôt (descriptif seul + pièce jointe, adhérents en Cci) |
| Bouton « Reporter » | Nouvelle date, échéances non payées décalées, date initiale gardée (DEC-096) ; l'activité reste visible dans les années de ses paiements, côté interface `ANNEE.activite` (DEC-105) |
| Enregistrement d'une activité (lot 9) | Dossier Drive créé ou renommé (`dossierActivite_`), plaquette déposée avant la création déplacée dedans ; journal détaillé champ par champ (`changementsActivite_`) ; « Terminé » refusé s'il reste une somme due ; recalcul des inscrits sans paiement sur demande (`recalculerInscrits_`) |
| Inscription par liste / paiement de plusieurs échéances (lot 9) | `inscrireActivites`, `payerEcheances` : un seul appel, un seul verrou (DEC-104) |
| `envoisProgrammes` (lot 9) | + point des paiements à l'organisateur N jours avant (`envoyerPointPaiements_`, DEC-106) |
| `setup` du lot 9 (une fois) | « Tout par mail » coché sur les fiches avec e-mail, sauvegarde avant ; activités proches marquées pour le point des paiements (`miseAJourLot9_`, propriété `LOT9_MIGRE`) |
| Import des prestataires (ajouter / remplacer) | Nettoyage du fichier du bureau, domaine deviné ; en mode entraînement, dépenses et locations rattachées aux nouveaux prestataires du même domaine ; propriété `PRESTATAIRES_REELS` → conservés par la réinitialisation et `setup` (DEC-101) |
| Nouvelle fiche avec « Cotisation réglée » (lot 9d) | `enregistrerAdherentEtCotisation` : fiche + recette 8.2 sous un même verrou |
| Renouvellement des adhésions (lot 9d) | `renouvelerAdhesions` : une recette 8.2 par personne, écriture groupée (`ecrireImport_`) ; `envoyerRappelCotisations` : rappel en Cci aux non réglés ; lot 10 : cotisation offerte ignorée par les deux |
| Nouvelle fiche « Cotisation offerte » (lot 10) | `enregistrerAdherentEtCotisation(obj, { offerte: true, annee })` : fiche avec `cotisationOfferte`, aucune recette |
| Location de mobil-home (lot 10) | `recalculerAides_` recalcule toute l'année : ordre des paiements (`datePaiement`, sinon date de la dépense), quota par personne, aide du conjoint |
| `setup` du lot 10 | `miseAJourLot10_` : sens « Dépenses » sur les budgets existants ; aides mobil-home recalculées une fois (propriété `LOT10_MIGRE`) ; 8.4 ajoutée par `completerCategoriesBureau_` |
| Envoi du Maillon (lot 11) | `deposerFichierMaillon` (dossier `Outil_Brunants/Maillon`, sans doublon) ; `lancerEnvoiMaillon` → liste de diffusion (un mail) ou `envoyerLotMaillon_` (≤ 90, quota − `MAILLON_MARGE_QUOTA`) ; `envoisProgrammes` démarre les Maillons programmés et envoie les lots suivants ; `arreterEnvoiMaillon` / `reprendreEnvoiMaillon` |
| `setup` du lot 11 | `miseAJourLot11_` : « Par Mail » pour toutes les fiches, « Par Papier » gardé (une fois, `LOT11_MIGRE`, sauvegarde avant si adhérents réels) |
| Mise en service (lot 12) | `verifierMiseEnService` (simulation) / `miseEnService` (une fois) : `etatMiseEnService_` (refus sans vrais adhérents ou si déjà faite), sauvegarde `…_FIN_DES_TESTS`, vidage des tables hors `TABLES_CONSERVEES_MISE_EN_SERVICE` (Adherents, Prestataires, Categories), journal vidé, propriété `MISE_EN_SERVICE` (date, auteur, sauvegardes), sauvegarde `…_MISE_EN_SERVICE`. `estSauvegardePermanente_` : ces deux sauvegardes sont exclues de la rotation. `miseEnServiceFaite_()` bloque le jeu d'entraînement dans `chargerDonneesDeDepart_`, `reinitialiserDonnees` et le relinkage des prestataires à l'import |
| Listing de publipostage (lot 11) | Côté interface : `maiFoyers` (une ligne par foyer), exports du composant Liste |
| Boutons 📊 Excel et 🖨️ PDF des listes (lot 10) | Côté interface seulement : `exporterExcel` (SheetJS chargé à la demande depuis cdnjs) et `exporterPdf` (page imprimable dans un nouvel onglet) |
| Assistant d'import (ajouter / remplacer) | Sauvegarde avant écriture ; « Remplacer » vide aussi les tables dépendantes ; import d'adhérents → outil marqué « adhérents réels » (DEC-084, 089) |
| Restauration | Sauvegarde de l'état actuel, puis recopie de toutes les tables (DEC-085) |
| Toute écriture | Ligne dans `Journal` |

## Déploiement

- Application web : « Exécuter en tant que l'utilisateur qui accède », « Toute personne disposant d'un compte Google » ; la sécurité vient du partage du classeur.
- **Mise à jour d'une version** : Déployer → Gérer les déploiements → ✏️ → Version : *Nouvelle version* → Déployer. L'URL ne change pas. Voir `08-lecons-et-procedures.md`.

## Chaîne de test côté Claude (dossier `outils/` du dépôt)

- `faux_gas.js` : simulateur Node.js des services Google (SpreadsheetApp, DriveApp, LockService, MailApp, DocumentApp…).
- `test_serveur_lotN.js` : exécute les vrais `.gs` contre le simulateur.
- `construire_apercu.py` → `Apercu_local_Brunants.html` : aperçu hors ligne qui fait tourner le vrai code.
- `test_interface_lotN.py` : tests Playwright de l'aperçu, avec recalcul indépendant des indicateurs. Chart.js est servi en local (le CDN ne répond pas dans l'environnement de Claude).
- `construire_assistant_mise_a_jour.py` : compare `apps_script/` avec `outils/reference_lotN/` et génère l'assistant (une carte par fichier modifié, avec « 🔎 Vérifier le collage » et la dernière ligne attendue).
- `empreintes.py` : marques de fin et empreintes des fichiers, liste `EMPREINTES_FICHIERS_` dans `Code.gs` (DEC-100) ; appelé par les générateurs. `test_serveur_controle.js` : 15 vérifications du contrôle (autre fichier collé, tronqué, ancienne version, HTML modifié, absent, fins de ligne Windows tolérées, aucune écriture avant le contrôle).

## Contrôle des fichiers au lancement de setup (lot 9, DEC-100)

- Fin de chaque `.gs` : `var EMPREINTE_IMPORT_GS = '…';   // Fin du fichier Import.gs : rien après cette ligne.` ; fin de chaque `.html` : `<!-- Fin du fichier Js_Activites.html · empreinte … -->`.
- `controleInstallation_(true)` est la première instruction de `setup()` ; `verifierFichiers()` pour un compte rendu seul. `include()` retire la marque de fin (indispensable pour `Logo.html`, qui est une adresse `data:`).
- Les .gs ne peuvent pas être relus par le script : on contrôle leur marque (présence = fin du fichier collée ; valeur = bonne version). Les .html sont relus **en texte brut** (`HtmlService.createTemplateFromFile(nom).getRawContent()` ; `getContent()` retire les commentaires, donc la marque, correctif du 05/12) et leur empreinte recalculée. Si aucune marque HTML n'est lisible, simple avertissement. Si tous les .html diffèrent malgré des marques correctes, simple avertissement (calcul non fiable sur le compte). Secours : propriété `CONTROLE_FICHIERS = desactive`.
