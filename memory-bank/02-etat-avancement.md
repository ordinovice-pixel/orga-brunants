# 02 — État d'avancement

Mise à jour : 21/12/2026

## En une phrase

La version opérationnelle d'entraînement est construite **par lots**. Les lots 1 à 6c sont installés et testés par Jeff ; ses 398 vrais adhérents sont dans l'outil (mode entraînement). La documentation (lot 7) et le guide sont livrés, le dépôt GitHub contient tout l'outil. Le **lot 9** (réunion du 24/11 + vrais prestataires + contrôle automatique des fichiers) est livré le 03/12 : à installer (20 fichiers), puis import des prestataires. Le **lot 9c** (demandes du 05/12 sur les activités : coût budgété automatique, sommes globales, paiements de plusieurs inscrits, cartes « payé · dépenses » et « déjà réglé l'année précédente ») est livré le 05/12 : 5 fichiers. Le **lot 9d** (cotisations : règlement saisi avec la nouvelle fiche, renouvellement groupé, rappel par mail) est livré le 08/12 : 7 fichiers, à installer après la formation du 09/12. Le **lot 10** (réunion du 09/12, CR corrigé et tableau de Patrice) est livré le 12/12 : 10 fichiers. Le **lot 11** (le Maillon : fiche Par Mail / Par Papier / Rien envoyer, envoi du Maillon par mail, listing de publipostage) est livré le 21/12 : 9 fichiers. Prochaines étapes : installation du lot 10, passage en mode réel et nettoyage de la base sur le feu vert du bureau.

## Les lots de la version opérationnelle

| Lot | Contenu | État |
|---|---|---|
| 1 | Socle : `setup()`, 12 onglets, navigation, sélecteur d'année, 3 zones, listes génériques, journal, mode entraînement, sauvegardes, rubrique Administration | ✅ Validé |
| 2 | Adhérents : fiche, liste, archives, désinscription / réinscription, indicateurs, historique de participation | ✅ Validé |
| 3 | Budget & Compta (recettes, dépenses, budgets par catégorie, solde budget) et Prestataires | ✅ Validé |
| 4 | Activités : inscriptions, échéances, recettes automatiques, mobil-home (plafond 2 × 60 €), fiche d'inscription Doc/PDF, notification mail | ✅ Testé ; choix tranchés le 19/10 (DEC-077 à 082) |
| 4b / 4c | Retouches du 18-19/10, test d'import dans une copie, import robuste aux 0 perdus | ✅ Installés |
| 5 | Tableau de bord, Calendrier, Procédures / AG / NAS repris du POC ; remboursement en recette négative, dates d'échéances personnalisables | ✅ Validé (DEC-083) |
| 6 | Assistant d'import, modèle `Modele_import_adherents.xlsx`, sauvegardes (liste, vérification, restauration), liens « 📎 Ouvrir » vers les justificatifs | ✅ Testé par Jeff (22/10) |
| 6b | Catégories du bureau (dossier budgétaire V5), « Ce qu'elle recouvre » sous la sous-catégorie | ✅ Testé par Jeff (22/10) |
| 6c | Vrais adhérents protégés, filtre « À compléter », 8.3 Dons, 24 sauvegardes | ✅ Installé, 398 adhérents importés, vérifié par Jeff (22/10 : effectif 2026 = 241 = 233 actifs + 8 décédés en 2026) |
| 7 | **Documentation** : doc claude.ai « Documentation de l'outil Les Brunants » (https://claude.ai/artifact/6CYCsAjhF8jHaUGsqS4Z2R), 3 onglets (Installation et maintenance · Prise en main avec 10 exercices · Description des tables) ; **guide d'utilisation illustré** `livrables/guide/Guide_utilisation_Brunants.html` | ✅ Livré le 22/10 |
| Dépôt GitHub | Code lot 6c, simulateur et tests, versions de référence, livrables, README complet, présentation vitrine anonymisée, description des tables (DEC-090) | ✅ 02/11/2026 |
| 8 | Décisions du 10/11 (CR + suggestions) : annonce programmée, relance unique aux non-inscrits, pièce jointe, mail = descriptif seul, report d'activité, effectif et liste en temps réel, téléphones lisibles, export CSV adresse découpée, 7.5 Intendance / 7.8 Équipement, lien Google Agenda, fond moins blanc ; guide mis à jour (18 tutos, 44 termes, 71 captures, recherche agrandie) | ✅ Livré le 11/11 (ZIP + assistant de mise à jour 14 fichiers + LISEZMOI_Lot8 avec checklist et changements pour le bureau) ; à installer et vérifier par Jeff |
| 9 | Réunion du 24/11 (19 modifications, 3 divers, 11 suggestions), vrais prestataires (DEC-101 à 108), contrôle automatique des fichiers dans `setup` (DEC-100) ; guide 20 tutos / 79 captures ; check-list Word du bureau | ✅ Livré le 03/12 (ZIP, assistant 20 fichiers, LISEZMOI_Lot9, `Brunants_Checklist_Lot9_03-12-2026.docx`) ; à installer par Jeff, puis import de « Coordonnées Prestataires.xlsx » |
| 9b / 9c | 9b (05/12) : `setup` relit les .html en texte brut (Code.gs seul). 9c (05/12) : coût budgété = budget ÷ places (automatique), sommes globales inscrits + prévu, carte « Payé par les adhérents · dépenses », carte « Déjà réglé en AAAA », cases de paiement de plusieurs inscrits cochées avant un seul enregistrement, alignement du formulaire d'inscription (DEC-109) | ✅ Livrés le 05/12 (9c : assistant 5 fichiers, `LISEZMOI_Lot9c.md`, guide 81 captures, 982 vérifications) ; à installer par Jeff |
| 9d | Cotisations (demandes du 08/12) : bloc « Cotisation réglée » dans la nouvelle fiche (mode en liste, Virement par défaut) → recette 8.2 créée avec la fiche ; panneau « Renouvellement des adhésions » (cases, + conjoint, cocher les affichés, barre date / mode / total, une recette 8.2 par personne) ; indicateur « Cotisations réglées » ; rappel par mail ; alerte du tableau de bord après la date limite (DEC-110) | ✅ Livré le 08/12 (assistant 7 fichiers, `LISEZMOI_Lot9d.md`, guide mis à jour) ; à installer par Jeff **après** la formation du 09/12 ; budget d'une cotisation payée d'avance à trancher avec Maryse (paramètre) |
| 10 | Réunion du 09/12 (CR corrigé + tableau de Patrice) : synthèse « Diffusion des plaquettes » liée aux envois programmés (✎, autre moyen, Drive, Facebook, ⚠️ même semaine, exports), fiche d'inscription envoyée avec l'annonce + plaquette et remplacée, colonnes resserrées, image dans le mail, pas de relance si complet, exports Excel / PDF sur toutes les listes, Solde en cours, recettes prévues + second solde, 8.4, mobil-home (semaines payées, couple de titulaires), cotisation offerte, aide « Copier le lien » (DEC-111 à 116) | ✅ Livré le 12/12 (assistant 10 fichiers, `LISEZMOI_Lot10.md`, guide 86 captures, 1 157 vérifications) ; à installer par Jeff |
| 11 | Le Maillon (demande du 21/12) : groupe « Comment souhaite recevoir le Maillon » (Par Mail · Par Papier · Rien envoyer), « Par Mail » pour tous à la mise à jour ; envoi du Maillon par mail (texte, image, PDF rangé dans Outil_Brunants/Maillon sans doublon, test, brouillon, programmation, liste de diffusion ou lots quotidiens repris automatiquement) ; listing de publipostage par foyer, Excel et CSV (DEC-117 à 120) | ✅ Livré le 21/12 (assistant 9 fichiers, `LISEZMOI_Lot11.md`, guide 89 captures, 1 239 vérifications) ; à installer par Jeff |
| Phase de test | Tests de l'outil par le bureau ; séance avec Maryse et Patrice le 09/12 ; refaire l'ensemble des tests avant le 31/12 | ⏳ En cours |
| Passage complet au réel | Vider activités et comptes fictifs (bouton à fournir), saisir les vrais, couper le mode entraînement | ⏳ Après la phase de test |

## Prochaine action

000. **Jeff** : installer le **lot 11** par-dessus le 10 (`Assistant_mise_a_jour_Lot11.html`, 9 fichiers : Code.gs, Donnees.gs, DonneesFictives.gs, Automatisations.gs, Index.html, Styles.html, Js_Adherents.html, Js_Administration.html, Js_Import.html ; `setup` ; nouvelle version ; menu « Lot 11 »), puis `LISEZMOI_Lot11.md` : test du Maillon avec Patrice, listing papier avec Guy. Conseillé avant le réel : créer un groupe Google des adhérents (paramètre « liste de diffusion »).
00. **Jeff** : installer le **lot 10** par-dessus le 9d (`Assistant_mise_a_jour_Lot10.html`, 10 fichiers : Code.gs, Donnees.gs, DonneesFictives.gs, Automatisations.gs, Index.html, Styles.html, Js_Commun.html, Js_Adherents.html, Js_Budget.html, Js_Activites.html ; `setup` ; nouvelle version ; menu « Lot 10 »), puis `LISEZMOI_Lot10.md` (tableau de diffusion à montrer à Patrice). Ensuite : mode réel et nettoyage de la base sur le feu vert du bureau.
0. **Jeff** : après la formation du 09/12, installer le **lot 9d** (`Assistant_mise_a_jour_Lot9d.html`, 7 fichiers : Code.gs, Donnees.gs, Automatisations.gs, Index.html, Js_Adherents.html, Js_TableauDeBord.html, Styles.html ; `setup` ; nouvelle version ; menu « Lot 9d »), puis `LISEZMOI_Lot9d.md`. Le cahier de formation du 09/12 n'a pas été modifié (choix de Jeff).
1. **Jeff** : installer le **lot 9c** par-dessus le 9b (`Assistant_mise_a_jour_Lot9c.html`, 5 fichiers : Code.gs, Donnees.gs, Index.html, Js_Activites.html, Styles.html ; `setup` ; nouvelle version du déploiement ; menu « Lot 9c »), puis dérouler `LISEZMOI_Lot9c.md`.
   - Avant : installer le lot 9 (05/12 : 20 fichiers recopiés, `setup` bloqué à tort sur les .html → **correctif 9b : recopier seulement `Code.gs`** avec `Assistant_mise_a_jour_Lot9b.html`, relancer `setup`, puis reprendre `LISEZMOI_Lot9.md` à l'étape 5).
   - Recopier les **20 fichiers** avec l'assistant (marques de fin), lancer `setup` : le contrôle des fichiers passe d'abord.
   - Importer **Coordonnées Prestataires.xlsx** (assistant, table Prestataires, mode Remplacer, 18 lignes).
   - Dérouler `LISEZMOI_Lot9.md`, transmettre au bureau `Brunants_Checklist_Lot9_03-12-2026.docx`.
   - Corriger le téléphone de LA POSTE (Q-79).
2. **Séance du 09/12** (Maryse et Patrice) :
   - test complet d'une activité avec le bureau ;
   - case « Payé » (Q-76) ;
   - point 16 sur le cas réel (Q-78) ;
   - fréquence du point des paiements (Q-77).
3. **Lot suivant** (Claude) : bouton « base vierge » (vider activités et comptes d'entraînement, garder les adhérents **et les prestataires**) pour le passage en mode réel, sur le feu vert du bureau (CR du 09/12 ; le lot 10 a traité les autres retours du 09/12). Seuls les fichiers modifiés seront à recopier ; `setup` vérifiera les 20 fichiers.
4. **Rappel automatique** chaque lundi matin de novembre à mars : demander à Jeff les adresses des listes de diffusion Gmail (tâche planifiée « Rappel Brunants : listes de diffusion Gmail »).

## À savoir

- **Le dépôt GitHub est la version de référence du code** (dossier `apps_script/`, version lot 11). Le dernier ZIP livré (`Outil_Brunants_Lot9.zip`) contient les mêmes fichiers.
- **Vrais prestataires** : source `Coordonnées Prestataires.xlsx` sur le PC de Jeff (dossier relié), 18 prestataires ; dans le classeur après l'import du lot 9 ; protégés comme les adhérents (DEC-101). Jamais dans le dépôt ni les ZIP.
- Accès multi-comptes : un navigateur connecté à plusieurs comptes Google ouvre l'outil avec le premier compte (« Désolé, impossible d'ouvrir le fichier ») → fenêtre privée ou profil Chrome dédié au compte lesbrunants@gmail.com (voir 08).
- Activités et comptes réels : pas encore disponibles. On garde les données fictives (DEC-082), reclassées dans les catégories du bureau ; elles restent pour l'entraînement à côté des vrais adhérents (DEC-089) et des vrais prestataires (DEC-101).
- Parmi les 233 adhérents actifs : 49 dates d'entrée provisoires (01/01/2000), 31 sans e-mail, 13 sans téléphone, 1 sans date de naissance (contrôle local du 22/10) ; Jeff les complète avec le filtre « À compléter ».

## Où vit l'outil

- Compte Google des Brunants (lesbrunants@gmail.com) → `Mon Drive / Nouvelle Organisation / Outil_Brunants/` ; copies de test dans `Outil_Brunants/Tests_import` ; sauvegardes dans `Outil_Brunants/Sauvegardes`.
- Le classeur `Brunants_Donnees` et ses sauvegardes contiennent les vrais adhérents (DEC-089). Fichier source, CSV d'import et rapport : sur le PC de Jeff, `Documents\Atelier brunants 2025 - 2026\Projet nouvelle Organisation\`. Rien de réel dans les ZIP ni dans le dépôt GitHub (DEC-062).
- Code, tests, livrables, guide : dépôt privé https://github.com/ordinovice-pixel/orga-brunants.
- Documentation : doc claude.ai privé (à partager depuis le menu Partager du doc).
