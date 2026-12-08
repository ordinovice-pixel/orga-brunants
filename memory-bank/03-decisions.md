# 03 — Registre des décisions

Mise à jour : 08/12/2026

Format : **DEC-xxx** · date · décision · source (qui a demandé ou validé). Une décision annulée n'est pas effacée : elle est barrée et renvoie vers celle qui la remplace.

## Organisation et périmètre

- **DEC-001** · 07/2026 · Le cahier des charges passe de 9 modules techniques (V1) à **7 chantiers métier** (V2) : Base adhérents, Budget & comptabilité, Fiche organisateur / Activités, Calendrier, Procédures, AG, Classement NAS. · Synthèse du président (22/07)
- **DEC-002** · 07/2026 · Jira retiré (outil interne du consultant). Sondages intégrés à l'AG, FAQ fusionnée avec Procédures, Emailing devient une fonction transverse. · CDC V2
- **DEC-003** · 08/2026 · Viser un **MVP (≈ 80 % du besoin)** puis des versions successives ; Jeff signale toute demande trop coûteuse (« on s'en passe »). · Réunion 11/08
- **DEC-004** · 08/2026 · Rubriques Procédures et AG = chantiers ultérieurs ; dans la version opérationnelle, AG est reprise du POC **sans fonctionnalité nouvelle**. · Réunion 11/08, prompt §5.7

## Vocabulaire

- **DEC-010** · 08/2026 · « Adhérents » = l'ensemble ; « **Titulaires** » et « **Sympathisants** » pour les deux types. · Réunion 11/08
- **DEC-011** · 08/2026 · « Économie » devient « **Participation Association** » (€ et %). · Réunion 11/08
- **DEC-012** · 10/2026 · « Solde annuel » devient « **Solde budget** » ; « Prix demandé par adhérent » devient « **Prix par personne** » (→ « Coût pour l'adhérent » depuis DEC-094) ; « Montant total subventionné » (mobil-home) devient « **Montant total** ». · Prompt opérationnel
- **DEC-094** · 11/11/2026 · Fiche activité : « Budget prévu » → « **Budget prévu global** » (ex. 20 places × 60 € = 1 200 €) ; « Prix par personne » → « **Coût pour l'adhérent** » (ce que la personne paie réellement) ; « Coût réel par personne » → « **Coût réel pour l'association, par personne** » ; « **Participation de l'association par personne (automatique)** ». Renommés partout : fiche, listes, fiche d'inscription, colonnes de l'onglet Activites (anciens titres reconnus). · CR du 10/11, lot 8
- **DEC-013** · 18/10/2026 · « Souhaite recevoir le Maillon » devient « **Souhaite recevoir le Maillon papier** » ; ajout de « **Recevoir toutes les communications par mail** » (entre Facebook et Maillon papier) ; ajout de « **Année entrée JMB** » et « **Date sortie JMB** ». · Jeff, lot 4b

## Tableau de bord et graphiques

- **DEC-020** · 08/2026 · Anniversaires supprimés. · Réunion 11/08
- **DEC-021** · 10/2026 · Retirés aussi : taux de recouvrement, cotisations impayées, « Équipement club (cumul) », comparaison 2026 vs 2025. · Prompt opérationnel
- ~~**DEC-022** · 08/2026 · Répartition des dépenses sur l'année en cours seulement ; détail au survol (infobulle).~~ → remplacée par DEC-023 pour l'affichage
- **DEC-023** · 18/10/2026 · Graphiques en secteurs (répartition des dépenses, répartition des activités) : **montants et % écrits sur le graphique** et dans la légende, sans survol. Listes et formulaires de Budget & Compta : en-têtes **vert clair pour les recettes**, **rouge clair pour les dépenses** ; graphique Recettes vs Dépenses avec les montants sur les barres (19/10). · Jeff, lots 4b et 4c
- **DEC-024** · 19/10/2026 · Tableau de bord (lot 5) : chiffres sur les graphiques comme dans Budget & Compta, au lieu du survol du cahier des charges. « Alertes en cours » **calculées** par l'outil : retards de paiement, activités presque complètes, dépassements de budget, cotisations supérieures, lignes à corriger, sauvegarde ancienne. Procédures, AG et NAS repris du POC tels quels, boutons inactifs. · Jeff (« ok pour tes 2 choix »)
- **DEC-083** · 19/10/2026 · Points du lot 5 validés : seuils des alertes (3 places ou moins = presque complète ; retard urgent au-delà de 30 jours ; sauvegarde signalée au-delà de 40 jours) ; calendrier limité aux dates d'échéances saisies dans la fiche activité ; participation par membre visible sur le tableau de bord par les utilisateurs de l'outil (le bureau) ; camembert des activités mesuré par défaut en nombre d'inscrits. · Jeff (« ok pour tout », ex-Q-60 à Q-63)

## Méthode de développement

- **DEC-030** · 08/2026 · Chaque version est un **delta ciblé** sur la précédente, jamais une réécriture ; les éléments inchangés ne sont pas touchés. · Jeff
- **DEC-031** · 10/2026 · Développement **par lots** ; à chaque lot : tests automatiques chez Claude, ZIP + assistant de mise à jour + LISEZMOI avec tests manuels ; Jeff valide avant le lot suivant. · Prompt §8
- **DEC-032** · 10/2026 · Libellés Chart.js en **UTF-8 direct**, jamais d'entités HTML. · Leçon POC
- **DEC-033** · 16/10/2026 · Le projet est versionné dans le **dépôt GitHub privé** `ordinovice-pixel/orga-brunants` (https://github.com/ordinovice-pixel/orga-brunants), branche `main`. Claude commite à chaque étape (lot, correction, mise à jour de la memory bank). Le `.gitignore` exclut le confidentiel (mots de passe, clés, **données personnelles réelles**), le lourd (vidéos, archives) et l'inutile (journaux, temporaires). · Jeff
- **DEC-099** · 11/11/2026 · Affichage (suggestions approuvées du 10/11) : **fond moins blanc** (gris clair, panneaux blanc cassé, zones adoucies) dans l'outil et le guide ; **téléphones par paires** (06 32 45 54 89) dans les listes d'adhérents, les exports et la fiche d'inscription ; **export CSV des adhérents** avec Adresse / Complément / Code postal / Ville séparés ; **recherche du guide** agrandie (résultats sur toute la largeur, plus jamais coupés par le bandeau d'accueil). · Jeff, Guy, lot 8
- **DEC-100** · 14/11/2026 · **Contrôle d'intégrité du copier-coller** (après l'erreur `ReferenceError: estCopieTest_ is not defined` du 14/11, `Import.gs` mal collé). Deux niveaux :
  1. **Assistant de mise à jour** (dès le lot 8) : chaque carte a « 🔎 Vérifier le collage » ; on recopie depuis Apps Script ce qui est réellement dans le fichier, l'assistant compare ligne par ligne à l'original et dit : identique (coche « Fait »), contenu d'un autre fichier, collage incomplet, lignes en trop, ou première ligne différente. Consigne : **cliquer dans la zone de code** avant `Ctrl`+`A`.
  2. **Contrôle automatique au lancement de `setup`** (à partir du lot 9) : chaque fichier se termine par une **marque de fin** qui porte son nom et son empreinte (MD5, 8 caractères, fins de ligne et espaces de fin ignorés) ; `Code.gs` contient la liste des empreintes attendues. `setup` vérifie **avant toute écriture** : .gs → marque présente et bonne version ; .html → relu, marque présente et à son nom, empreinte recalculée. En cas de problème, il s'arrête avec la liste des fichiers à recopier (au lieu d'une erreur technique). `verifierFichiers()` donne le même compte rendu sans rien lancer. Issue de secours : propriété du script `CONTROLE_FICHIERS = desactive`. Conséquence : à la mise à jour du lot 9, **tous les fichiers sont à recopier une fois** (20, sans `appsscript.json`). · Jeff (« je suis d'accord », 14/11) — **Correctif du 05/12** : les .html sont relus en texte brut (`createTemplateFromFile().getRawContent()`, car `getContent()` retire les commentaires) ; si aucune marque HTML n'est lisible, avertissement au lieu de blocage.
- **DEC-090** · 02/11/2026 · Le dépôt contient **tout l'outil** (code lot 6c, simulateur et tests, versions de référence, livrables, guide) et une présentation complète (README) ; une **version vitrine anonymisée** est dans `docs/Presentation_vitrine.md`, réutilisable comme cas client OrdiNovice. Le développement assisté par l'IA est présenté dans une section dédiée. Les données de test inspirées du vrai fichier ont été rendues fictives avant le dépôt. · Jeff

## Architecture

- **DEC-040** · 10/2026 · Hébergement : **application web Google Apps Script** liée à un **classeur Google Sheets unique** (`Brunants_Donnees`, un onglet par table), sur le compte Google des Brunants. Le NAS sert de copie de sauvegarde (export .xlsx). · Prompt §2
- **DEC-041** · 10/2026 · Accès : exécution « en tant que l'utilisateur qui accède » ; seul le bureau a le classeur en éditeur. · Prompt §2
- **DEC-042** · 10/2026 · Liens entre tables **toujours par ID** (ADH-0001, ACT-2026-001, REC-2026-0001…). L'année d'un ID est fixée à la création, même si la date est corrigée ensuite. · Prompt §2, lot 3
- ~~**DEC-043** · 10/2026 · Sauvegarde mensuelle automatique (copie + .xlsx), 12 conservées, bouton « Sauvegarder maintenant ». · Prompt §6 bis~~ → remplacée par DEC-088 pour le nombre conservé
- **DEC-098** · 11/11/2026 · **Calendrier** : le calendrier général reste dans **Google Agenda** (compte des Brunants, agendas superposables) ; l'outil affiche un **lien** (paramètre LIEN_AGENDA) et un message « connectez-vous au compte des Brunants » ; la vue mensuelle de l'outil est **conservée** (choix de Jeff le 11/11). **Accès du CA** à l'outil non retenu à ce stade (priorité : prise en main par le bureau). · CR du 10/11, Jeff
- **DEC-088** · 22/10/2026 · Sauvegarde mensuelle automatique (copie + .xlsx) et bouton « Sauvegarder maintenant » ; **24 sauvegardes conservées** (toutes origines : mensuelles, manuelles, avant import / réinitialisation / restauration). Un classeur resté à 12 passe à 24 au `setup` ; une autre valeur choisie à la main est conservée. · Jeff (ex-Q-64), lot 6c
- **DEC-044** · 10/2026 · Mode entraînement : bandeau visible, **tous les e-mails redirigés** vers l'adresse de test. · Prompt §6
- **DEC-045** · 18/10/2026 · Avant tout import réel : **test d'import dans une copie** de Brunants_Donnees (dossier `Outil_Brunants/Tests_import`), lancé depuis Administration ; le classeur de l'outil n'est jamais modifié par le test ; l'outil refuse de travailler dans une copie de test. Les 0 initiaux perdus (codes postaux, téléphones) sont complétés à l'import (lot 4c). Depuis le lot 6, le test se fait avec l'**assistant d'import** (mode « Tester dans une copie ») : le fichier est choisi sur le PC, plus besoin de le déposer sur le Drive. · Jeff, lots 4b, 4c et 6
- **DEC-084** · 19/10/2026 · **Assistant d'import** (lot 6) : tables Adhérents, Activités, Prestataires, Catégories ; fichier CSV ou Excel lu dans le navigateur (SheetJS depuis cdnjs) ; correspondance des colonnes proposée d'après leur nom ; contrôle sans écriture (Valide / À corriger / Rejetée, rapport CSV) ; doublons dans le fichier : seule la 2de occurrence est rejetée ; trois modes : **tester dans une copie**, **ajouter**, **remplacer** (vide aussi les tables dépendantes pour ne laisser aucun lien cassé ; « Autre » des prestataires protégé) ; sauvegarde complète avant ajouter / remplacer ; ID du fichier gardé s'il est au bon format et libre. · Prompt §6 / §7, Claude ; tests réussis par Jeff (22/10)
- **DEC-085** · 19/10/2026 · **Restauration** depuis Administration : une sauvegarde du dossier `Sauvegardes` (et seulement de ce dossier) est recopiée dans le classeur de l'outil, **toutes les tables de données à la fois**, colonnes reprises par leur titre ; paramètres et journal conservés ; sauvegarde de l'état actuel juste avant ; sauvegarde incomplète refusée. Pour une petite erreur (une fiche effacée), on recopie la ligne depuis la sauvegarde ouverte dans Google Sheets au lieu de restaurer. Procédure de secours (outil inaccessible) : Corbeille Drive, sinon copie de la dernière sauvegarde + `setup` + nouveau déploiement. · Prompt §6 bis, Claude ; validé par Jeff le 22/10 (choix 1, ex-Q-65)

## Règles de gestion

- **DEC-050** · 08/2026 · Participation de l'association plafonnée à **600 € par personne** pour une semaine ou une escapade. · Réunion 11/08 (à écrire dans la fiche activité)
- **DEC-051** · 10/2026 · Mobil-home : aide de **60 € par semaine, 2 fois au plus par titulaire et par an**, sympathisants exclus ; **plafond imposé par l'outil**, suivi par titulaire et semaines vendues **par camping** et au total. · Jeff, lot 4
- **DEC-102** · 03/12/2026 · **Lot 9, activités** (réunion du 24/11) :
  - statuts affichés « En préparation (le mail n'est jamais envoyé) » / « Ouvert aux inscriptions (envoi immédiat, ou à la date programmée si elle est renseignée) », valeurs enregistrées inchangées ;
  - champ **Notes internes** jamais envoyé ;
  - **dossier Drive par activité** (`Outil_Brunants/Activites/ACT-… — nom`) créé à l'enregistrement, renommé avec l'activité ; la plaquette et la fiche y sont rangées ;
  - case **« Envoyer la fiche d'inscription à l'organisateur »** (cochée par défaut) : le PDF part par mail à chaque génération ;
  - **« Terminé » seulement sans somme due** : bouton « Clôturer » avec récapitulatif pour la trésorière ;
  - **verrou sur l'échéancier** : avec des inscrits, un changement de coût ou de nombre d'échéances demande « nouveaux inscrits seulement » ou « recalculer ceux qui n'ont rien payé » ;
  - **historique** (journal détaillé champ par champ) ;
  - aperçu du mail et « m'envoyer un test » (adresse du compte seulement) ;
  - point des paiements à l'organisateur. · Doc « Modifications_outil_Brunants_2026-11-24 »
- **DEC-103** · 03/12/2026 · **Fiche d'inscription de l'organisateur** : A4 portrait ; une ligne par personne (N°, Nom, Prénom, Payé par échéance, Observation) ; ni téléphone ni e-mail ; au moins 30 lignes ; 5 lignes « Liste d'attente » ; en-tête avec date limite de paiement ; descriptif seul. La case « Payé » est à confirmer avec Maryse le 09/12. · Réunion 24/11
- **DEC-104** · 03/12/2026 · **Inscriptions et paiements** :
  - inscription **par liste**, en un seul enregistrement, avec le **conjoint en un clic** ;
  - paiement de **plusieurs échéances en une fois**, mode **Virement** par défaut.
  · Réunion 24/11
- **DEC-105** · 03/12/2026 · **Report** (complète DEC-096) : une activité reportée reste **visible dans les années où elle a des recettes ou dépenses** (en général son année de création : listes, indicateurs, mention « Reportée au … ») **et** dans l'année du report. Le tableau « Budget de l'activité par année » donne l'année de création, l'année du report et le total. Le calendrier montre la date réelle. · Réunion 24/11
- **DEC-106** · 03/12/2026 · **Point des paiements à l'organisateur** :
  - automatique **10 jours avant** l'activité, une seule fois, si la case « envoyer à l'organisateur » est cochée (paramètre `JOURS_POINT_PAIEMENTS`, 0 = jamais) ;
  - bouton pour l'envoyer à la demande.
  · Choix de Claude, question non répondue le 03/12 (Q-77)
- **DEC-107** · 03/12/2026 · **« Recevoir toutes les communications par mail »** cochée par défaut (nouvelle fiche, ajout d'un e-mail), et cochée **une fois pour toutes** sur les fiches existantes avec e-mail au `setup` du lot 9 (propriété `LOT9_MIGRE`, sauvegarde juste avant). Formulaire adhérent : des croix « xxxxxx » au lieu des exemples. · Jeff (« oui sur toutes », 03/12)
- **DEC-108** · 03/12/2026 · Interface (suggestions du 24/11) :
  - messages vert 10 s, bleu 25 s, rouge 45 s (retenus au survol) ;
  - pendant un enregistrement : barre + secondes écoulées, second clic ignoré.
  · Réunion 24/11
- **DEC-110** · 08/12/2026 · **Lot 9d, cotisations** :
  - nouvelle fiche : bloc « Cotisation réglée » (case cochée par défaut, date, **mode de paiement en liste, Virement par défaut**, année de cotisation) → la fiche et une recette **8.2 Adhésion** rattachée à l'adhérent sont créées ensemble (tout ou rien) ; montant = cotisation de la fiche ; pas de bloc en modification ;
  - « cotisation réglée » = recette de montant positif, rattachée à l'adhérent, avec la nouvelle colonne `anneeCotisation` = l'année (à défaut : sous-catégorie 8.2 datée de l'année) ; cotisation de fiche à 0 € = exonéré ;
  - panneau **Renouvellement des adhésions** (rubrique Adhérents) : année N−1 / N / N+1, filtres, cases, « + conjoint », « Cocher les personnes affichées », barre date / mode / total, une recette par personne en une écriture groupée ; déjà à jour, archivé ou à 0 € ignoré et signalé ;
  - indicateur « Cotisations réglées » (réglées / attendues, encaissé) ; **rappel par mail** aux non réglés (texte modifiable, Cci) ; alerte du tableau de bord passé la date limite (paramètre, 31/03) ;
  - budget d'une cotisation payée d'avance : par défaut l'année du paiement ; paramètre « recette dans le budget de l'année cotisée » (datée du 1er janvier) — **à trancher avec Maryse** ;
  - filtre de la liste et désinscription groupée des non-renouvelés : proposés, non retenus.
  · Jeff (« Panneau à cocher », « Indicateur », « Mail de rappel », « On décide demain avec Maryse », 08/12)
- **DEC-109** · 05/12/2026 · **Lot 9c, coûts et suivi d'une activité** :
  - « Coût réel pour l'association, par personne » renommé **« Coût budgété pour l'association, par personne (€) »** (colonne renommée au `setup`) ; « Coût pour l'adhérent » porte la mention « montant à saisir » ;
  - **coût budgété = budget prévu global ÷ places max**, arrondi au centime, calculé et verrouillé quand les deux sont remplis (à la saisie, à l'écriture et à la lecture : une activité existante se recalcule) ; **saisie à la main sinon** ; participation = coût budgété − coût adhérent, comme avant ;
  - sommes globales « adhérents / association » : ligne **Inscrits** (Σ montants dus ; Σ (coût budgété − montant dû)) et ligne **Prévu** (toutes les places) ;
  - carte **« Payé par les adhérents · dépenses »** (toutes années, solde, % du budget dépensé) ; carte **« Déjà réglé en AAAA »** quand des mouvements existent dans une autre année que celle de la date de début (activité à cheval, reportée) ;
  - **« ☑ Cocher les paiements de plusieurs inscrits »** : échéances cochées (orange) chez plusieurs personnes, barre récapitulative (nombre, total, date, mode, Virement par défaut), un seul enregistrement (`payerEcheances`), date future refusée.
  · Jeff (choix « ÷ nombre de places », « Inscrits + prévu », « Auto, sinon saisie », 05/12)
- **DEC-052** · 10/2026 · Une location de mobil-home crée automatiquement la **dépense** (camping) et la **recette** (part de l'adhérent), en **1.2 Villégiature en mobil-home** depuis le lot 6b. · Jeff, lot 4
- **DEC-053** · 10/2026 · **Budget consommé = dépenses « Budgété »**, sans déduire les recettes. · Jeff, lot 3
- **DEC-091** · 11/11/2026 · **Annonce d'une activité** : « En préparation » = **aucun mail** ; « Ouvert aux inscriptions » sans date = envoi à l'**enregistrement** ; avec **date et heure d'envoi** = envoi à ce moment (déclencheur `envoisProgrammes` tous les quarts d'heure, installé par setup, exécuté avec le compte qui a lancé setup) ; une seule fois (une modification ne renvoie pas ; bouton « Envoyer l'annonce maintenant » pour renvoyer, refusé en préparation). Traces « Annonce envoyée le … — N destinataire(s) » / « Échec … » dans la fiche (pas de nouvel essai automatique après échec). Activités existantes au passage au lot 8, et activités importées déjà ouvertes : marquées « déjà annoncées » (aucun envoi en masse). Fiche d'inscription disponible dès la création (activité sélectionnée aussitôt, l'année affichée suit une activité de l'année suivante). · CR du 10/11, lot 8
- **DEC-092** · 11/11/2026 · **Contenu du mail d'annonce** : sujet = nom de l'activité ; corps = **uniquement le descriptif** rédigé (ni date, ni prix, ni places), obligatoire pour une activité ouverte annoncée ; **pièce jointe** (fiche ou plaquette) choisie sur le PC → rangée dans `Outil_Brunants/Pieces_jointes`, ou lien Drive collé ; « À » = compte de l'association (preuve dans « Messages envoyés »), adhérents en **copie cachée** (règle de Guy) ; texte type et mise en forme à fournir par le bureau (Q-70). · CR du 10/11, Guy, lot 8
- **DEC-093** · 11/11/2026 · **Relance unique** à la date « Relance programmée le » (proposée 10 jours après l'envoi, même heure), **aux seuls adhérents pas encore inscrits** ; seulement si l'activité est encore « Ouvert aux inscriptions » et pas passée ; une relance déjà dépassée au moment de l'annonce est recalée à 10 jours après l'envoi réel. · CR du 10/11, Jeff (choix du 11/11)
- **DEC-096** · 11/11/2026 · **Report d'une activité** (bouton « 📅 Reporter à une autre date ») : même ID, mêmes inscrits et paiements ; date de fin, dates d'échéances de la fiche et échéances **non payées** décalées du même nombre de jours ; « Date initiale (avant report) » gardée ; une activité annulée reportée repasse « En préparation ». **Ce qui est payé une année reste dans le budget de cette année** (CR 5.1, à confirmer avec Maryse) ; la fiche rappelle pour information recettes, dépenses et solde par année de paiement. · CR du 10/11, Jeff (choix du 11/11)
- ~~**DEC-054** · 10/2026 · Cocher « Payé » sur une échéance crée **une** recette ; décocher la supprime après confirmation ; « Rembourser » crée la dépense.~~ → remplacée par DEC-077 pour le remboursement
- **DEC-055** · 10/2026 · Champs **Mode de paiement, Justificatif, Commentaire** ajoutés aux recettes et dépenses (repris du POC). · Jeff, lot 4
- **DEC-056** · 10/2026 · Désinscrit ou Décès → l'adhérent passe aux **archives** (date et motif demandés) ; bouton « Réinscrire ». · Prompt §5.2
- **DEC-057** · 10/2026 · Région calculée par le code postal : Île-de-France = 75, 77, 78, 91, 92, 93, 94, 95 ; sinon Province. · Prompt §10
- **DEC-058** · 10/2026 · « Subvention » = toute participation de l'association > 0 € (activité ou mobil-home). · Prompt §10
- ~~**DEC-059** · 10/2026 · Rattachement à une année : adhérent actif à un moment de l'année ; recette / dépense = date de paiement ; activité = date de début. · Prompt §3.2~~ → pour l'effectif et la liste des adhérents, remplacée par DEC-095 (le reste inchangé)
- **DEC-095** · 11/11/2026 · **Effectif en temps réel** : effectif, répartitions et **liste des adhérents** = adhérents actifs **aujourd'hui** (année en cours ou suivante) ou au **31/12** (année passée) ; un décès ou une désinscription retire aussitôt la personne (elle est dans les Archives). Les cotisations supérieures et la part des subventionnés gardent la règle « actif à un moment de l'année ». · CR du 10/11, Guy, Jeff (choix du 11/11)
- **DEC-077** · 19/10/2026 · « Rembourser » une échéance **déduit le remboursement des recettes** : recette négative, origine « Remboursement », liée à l'échéance ; aucune dépense. Cocher « Payé » crée toujours **une** recette ; décocher la supprime après confirmation. · Jeff (Q-01), lot 5
- **DEC-078** · 19/10/2026 · Les 2 aides mobil-home vont aux **2 premières semaines du calendrier** de l'année, pas aux 2 premières saisies. · Jeff (Q-02)
- **DEC-079** · 19/10/2026 · Dépense et recette d'une location de mobil-home datées du **jour de la saisie par défaut**, date modifiable dans le formulaire. · Jeff (Q-03), lot 5
- **DEC-080** · 19/10/2026 · **Dates d'échéances personnalisables** dans la fiche activité (une case par échéance ; une date peut être après l'activité) ; option pour les appliquer aux échéances non payées des inscrits ; modification d'une échéance depuis le suivi. · Jeff (Q-04), lot 5
- **DEC-081** · 19/10/2026 · Prix modifié après des inscriptions : échéances existantes inchangées (Q-05) ; fiche d'inscription pré-remplie avec les inscrits du moment (Q-07). · Jeff
- **DEC-082** · 19/10/2026 · Activités et comptes réels : **pas encore**. On garde les activités et les comptes fictifs. · Jeff
- **DEC-086** · 19/10/2026 · Justificatif d'une recette ou d'une dépense : si le champ contient un lien (Drive…), les listes Dépenses et Recettes (et les factures de la fiche prestataire) affichent **« 📎 Ouvrir »**, qui ouvre le fichier dans un nouvel onglet ; un lien sans « https:// » est complété ; un simple n° de facture reste en texte. · Jeff, lot 6
- **DEC-097** · 11/11/2026 · Catégories : **7.5 « Local et logistique » → « 7.5 Intendance »** (fournitures, consommables, entretien, petites réparations, logistique des réunions) et nouvelle **7.8 « Équipement du club »** (achats durables isolés). Renommage reporté automatiquement sur les lignes existantes au setup. Descriptifs rédigés par Claude, à relire par Jeff (Q-75). · CR du 10/11, lot 8
- **DEC-087** · 22/10/2026 · **Catégories du bureau** (dossier budgétaire V5) : 7 catégories du document (1. Séjours et villégiatures … 7. Fonctionnement association) + **8. Subvention et Adhésions** (8.1 Subvention, 8.2 Adhésion, **8.3 Dons**). Les recettes liées à une activité, un séjour, une fête, un atelier… vont dans **les mêmes catégories et sous-catégories** que les dépenses (types « Les deux ») ; la catégorie 8 est « recettes seulement » (pas de budget de dépenses, absente des formulaires de dépense et de la fiche activité). **Numéros gardés** dans les noms (ordre des listes). « Randonnées » (notée 3.3 sous la catégorie 2) renumérotée **2.3**. Champ **« Ce qu'elle recouvre »** (descriptif du document) affiché sous la sous-catégorie dans les formulaires dépense / recette / activité, modifiable dans Administration ; descriptifs 8.1 à 8.3 rédigés par Claude (validés) ; « maintenance informatique » seulement en **7.7** (retirée du descriptif de 7.2). Lot 6b testé par Jeff le 22/10. Ancienne Q-10 close. · Jeff, lots 6b et 6c

## Import des vraies données (fichier « base de données Brunants MAJ 2025-06-16-copie », onglet « Base de données »)

- **DEC-070** · 18/10/2026 · Une **lettre** dans « Adhérent » (R, R1, V, D, E, E1, S, C — **V compris**) → Type **Titulaire** + libellé de la lettre en commentaire ; « Sympa. » rempli → **Sympathisant**. · Jeff
- **DEC-071** · 18/10/2026 · Date d'entrée Brunants absente → **date du conjoint**, sinon **01/01/2000 provisoire** (mention en commentaire, à compléter). · Jeff
- **DEC-072** · 18/10/2026 · **Anciens adhérents** (NonAdhérent / NonSympa.) importés **en archives avec toutes leurs coordonnées** (Désinscrit, date de fin 31/12/2024 provisoire, motif « Autre ») pour pouvoir les réinscrire. · Jeff (date provisoire : choix de Claude)
- **DEC-073** · 18/10/2026 · **Décédés** importés en archives (Décès + date) ; décédés « X » = Titulaires. · Jeff
- **DEC-074** · 18/10/2026 · Noms composés (« NOM1/NOM2 ») **gardés tels quels** ; couleurs de ligne ignorées. · Jeff
- **DEC-075** · 18/10/2026 · Couples : même nom et même adresse, ou nom du conjoint écrit dans le nom ; **reliés même si l'adresse diffère**. · Jeff
- **DEC-076** · 18/10/2026 · « Nbre Colis Brunant », rupture conventionnelle, admission exceptionnelle, n° de l'ancien fichier → **commentaire** ; lettre **S → cotisation 0 €** ; e-mails : virgule → point ; textes des colonnes téléphone → commentaire. · Jeff
- **DEC-089** · 22/10/2026 · **Vrais adhérents importés dès maintenant** (avant la phase de test), en restant en **mode entraînement**, pour vérifier l'import et compléter les fiches. Import par l'assistant, mode « Remplacer », après installation du lot 6c. Protection : outil marqué « adhérents réels » (propriété ADHERENTS_REELS + présence d'e-mails réels) ; la **réinitialisation et `setup` ne touchent plus aux adhérents** et ne rechargent ni inscriptions, ni échéances, ni locations, ni lignes liées à un adhérent ; alerte si « Remplacer » est relancé sur les adhérents ; filtre **« À compléter »** dans la liste des adhérents. Activités et comptes restent fictifs jusqu'au passage complet au réel (après la phase de test). · Jeff (choix 2, ex-Q-66)

- **DEC-101** · 03/12/2026 · **Vrais prestataires** :
  - source : le fichier du bureau **« Coordonnées Prestataires.xlsx »** (sur le PC de Jeff : `Documents\Atelier brunants 2025 - 2026\Projet nouvelle Organisation\`, mis à jour le 26/10/2026, 18 prestataires) ; il remplace la liste fictive du mode entraînement ;
  - import par l'assistant (table Prestataires, mode Remplacer, en-têtes en ligne 3, colonnes reconnues toutes seules) ;
  - nettoyage : site web écrit dans « Mail » → Site web, « sans » → vide, cedex → ville, domaine déduit de l'objet ;
  - protection comme les adhérents : propriété `PRESTATAIRES_REELS` ; ni la réinitialisation ni `setup` n'y touchent ;
  - les dépenses d'entraînement sont rattachées aux vrais prestataires du même domaine ;
  - nouveaux champs « Objet / identifiant » et « Portable » ;
  - **le fichier reste sur le PC et dans le classeur, jamais dans le ZIP ni dans le dépôt** (DEC-062) ; pour les futures itérations, le relire sur le PC de Jeff (dossier relié à Claude).
  · Jeff (03/12)

## Données personnelles

- **DEC-060** · 08/2026 · Participation Association par adhérent : analyse **globale**, réservée au bureau ; exemple neutre en présentation. · Réunion 11/08
- **DEC-061** · 08/2026 · Pas de création de compte Facebook sans passer par Guy et le président. · Réunion 11/08
- **DEC-062** · 18/10/2026 · Les fichiers contenant de vraies données (fichier source, CSV d'import, rapport HTML) restent sur le PC de Jeff et le Drive des Brunants : jamais publiés, jamais dans le ZIP ni dans le dépôt GitHub. Depuis DEC-089, le classeur de l'outil et ses sauvegardes contiennent aussi de vraies données : partage limité au bureau. · Claude, conforme à DEC-033
