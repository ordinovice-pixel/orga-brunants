# 08 — Leçons apprises et procédures

Mise à jour : 28/12/2026

## Procédure : mettre à jour l'outil après un nouveau lot

1. Dans l'outil : **💾 Sauvegarder maintenant**.
2. Ouvrir `Assistant_mise_a_jour_LotN.html`. Pour chaque carte : **Copier le contenu**, puis dans Apps Script cliquer sur le fichier du même nom **puis dans la zone de code** (curseur qui clignote), `Ctrl`+`A`, `Ctrl`+`V`. **Contrôle** (depuis le lot 8) : dans le code, `Ctrl`+`A`, `Ctrl`+`C`, coller dans « 🔎 Vérifier le collage » de la carte (il s'ouvre tout seul après « Copier ») : l'assistant compare ligne par ligne (identique / autre fichier / incomplet / lignes en trop / première ligne différente) et coche « Fait » seulement si c'est identique.
   **Règle de Jeff (21/12/2026), à garder pour tous les lots** : on **teste d'abord le copier-coller** ; la case « Fait » n'est **jamais cochée** à l'ouverture ni **à la main** (case non cliquable) : seul un test « ✔ Identique à l'original » la coche, un nouveau test faux la décoche. Avant chaque livraison : `python3 outils/test_assistant_mise_a_jour.py livrables/Assistant_mise_a_jour_LotN.html` (10 contrôles).
3. **💾 Enregistrer le projet** (plus aucun point orange).
4. Choisir **`setup`** dans la liste à côté de « Débogage », puis **▶ Exécuter**. Accepter une nouvelle autorisation si Google la demande. **Depuis le lot 9**, `setup` commence par contrôler tous les fichiers (DEC-100) : s'il affiche « Contrôle des fichiers : N problème(s) », rien n'a été modifié ; recopier les fichiers cités (avec « 🔎 Vérifier le collage »), enregistrer, relancer. `verifierFichiers` (même liste déroulante) donne le compte rendu sans rien lancer.
5. **Publier** : Déployer → **Gérer les déploiements** → ✏️ → Version : **Nouvelle version** → Déployer.
6. Recharger l'outil (`F5`) ; le bas de la barre latérale affiche le numéro du lot.
7. Si le LISEZMOI le demande : Administration → Réinitialiser les données d'entraînement.
8. Faire les tests du `LISEZMOI_LotN.md`.

## Procédure : mise en service et retour en arrière (lot 12, DEC-121 à DEC-123)

1. **Mise en service** (une fois) : 💾 Sauvegarder maintenant → recopier les 4 fichiers du lot 12 → `setup` → nouvelle version du déploiement (**noter son numéro**) → `verifierMiseEnService` (simulation, aucun ⛔) → `miseEnService` → ⟳ Actualiser → contrôles de `LISEZMOI_Lot12.md`.
2. **Retour des données** : Administration → Sauvegardes → `…_MISE_EN_SERVICE` (état de départ) ou la dernière sauvegarde ordinaire → Restaurer. `…_FIN_DES_TESTS` sert seulement à consulter l'ancien état.
3. **Retour du code publié** : Gérer les déploiements → ✏️ → Version notée → Déployer. Puis recopier le code de l'éditeur, car les déclencheurs utilisent le code enregistré, pas la version publiée.
4. **Réinstallation complète** : `livrables/Version_operationnelle_2026-12-27/Assistant_installation.html` (ou branche `version-operationnelle-2026-12-27`), **dans le même projet Apps Script**. La propriété `MISE_EN_SERVICE` y est gardée, donc aucune donnée fictive n'est rechargée.
5. **Ne jamais supprimer** la propriété du script `MISE_EN_SERVICE`. Sans elle, `setup` rechargerait des données d'entraînement dans les onglets vides.

## Pièges déjà rencontrés

| Symptôme | Cause | Solution |
|---|---|---|
| Le classeur garde son nom (« outil test »), pas de dossiers ni d'onglets | `setup()` n'a jamais été exécuté (seul l'outil était déployé) | Exécuter `setup` |
| On exécute `doGet` au lieu de `setup` | Mauvaise fonction choisie dans la liste | Choisir **`setup`** dans la liste à côté de « Débogage » |
| L'outil reste à l'ancienne version | Code enregistré mais pas publié | Gérer les déploiements → ✏️ → **Nouvelle version** |
| Nouvelle URL après une mise à jour | « Nouveau déploiement » au lieu de modifier l'existant | Toujours passer par **Gérer les déploiements → ✏️** |
| Des noms de fichiers collés *dans* un fichier | Consigne ambiguë du lot 1 | Utiliser l'assistant (un bouton Copier par fichier) |
| « Google n'a pas validé cette application » | Normal pour un outil interne | Paramètres avancés → Accéder à Outil Brunants → Autoriser |
| Dossiers créés à la racine du Drive | Ancienne version de `Code.gs` | Corrigé : les dossiers sont créés à côté du classeur |
| Accents cassés dans les infobulles des graphiques | Entités HTML dans les libellés Chart.js | Écrire les caractères UTF-8 directement |
| Chiffres faussés après un lot qui ajoute des colonnes | Anciennes données d'entraînement incomplètes | Réinitialiser les données d'entraînement |
| Claude ne voit aucun dépôt alors que GitHub est « connecté » | L'application GitHub Claude est autorisée mais pas **installée** (elle n'est pas dans la Marketplace) | Installer via https://github.com/apps/claude/installations/new et sélectionner le dépôt |
| Annonce mail refusée en mode réel | Quota ≈ 100 e-mails par jour (compte gratuit) | Liste de diffusion (voir Q-06) |
| `ReferenceError: … is not defined` au lancement de `setup` (14/11, `estCopieTest_`) | Un fichier `.gs` ne contient pas le bon code (autre fichier collé, collage partiel ou non fait) : le copier-coller de 14 fichiers n'avait aucun contrôle | Recopier le fichier qui définit la fonction ; vérifier chaque fichier avec « 🔎 Vérifier le collage » de l'assistant |
| Annonce programmée qui ne part pas | Activité encore « En préparation », case d'annonce décochée, déclencheur absent (setup non relancé), ou « Échec … » noté dans la fiche (pièce jointe introuvable, quota) | Vérifier statut et case ; relancer `setup` avec le compte des Brunants ; lire la ligne d'état ; « Envoyer l'annonce maintenant » |
| `setup` : « marque de fin absente » pour **tous** les fichiers .html, les .gs passent (05/12, lot 9) | Le contrôle du lot 9 livré le 03/12 relisait les .html avec `getContent()`, qui retire les commentaires HTML (donc la marque de fin) | Correctif 9b : recopier **seulement `Code.gs`** (assistant `Assistant_mise_a_jour_Lot9b.html`), relancer `setup`. En dépannage immédiat : propriété du script `CONTROLE_FICHIERS` = `desactive` |
| Annonces programmées envoyées par un autre compte | `setup` lancé avec un autre compte que celui des Brunants (le déclencheur s'exécute avec ce compte) | Relancer `setup` connecté au compte des Brunants |

## Procédure : versionner sur GitHub

- À chaque étape (lot livré, correction, décision), Claude met à jour la memory bank puis **commite** dans le dépôt privé, avec un message en français : `Lot 5 : tableau de bord et calendrier`.
- Une version livrée se repère par son message de commit (`Lot N : …`). Les étiquettes (tags) ne passent pas depuis les sessions de Claude ; Jeff peut en créer depuis GitHub (Releases) s'il le souhaite.
- Avant tout ajout, vérifier qu'aucun fichier confidentiel n'est pris : `git status` ; en cas de doute, ne pas forcer (`git add -f`).
- Les vraies données des adhérents ne vont **jamais** dans Git : elles restent sur le Drive des Brunants.

## Procédure : importer les vrais prestataires (lot 9, DEC-101)

1. Après l'installation du lot 9 : **9. Administration → 📥 Assistant d'import**, table **Prestataires**.
2. Fichier `Coordonnées Prestataires.xlsx` (PC de Jeff) : l'onglet et la **ligne des en-têtes (3)** sont trouvés tout seuls ; les colonnes Prestataires, Objet/et Identifiant, Adresse, Ville, CP, Contact, Tél., Portable et Mail sont reconnues.
3. **Contrôler** : 18 lignes valides attendues (contrôle fait par Claude le 03/12 avec le vrai fichier, en local, sans le copier dans le dépôt).
4. Mode **Remplacer** (double confirmation, sauvegarde automatique avant). Les dépenses d'entraînement suivent les vrais prestataires du même domaine.
5. Le fichier change ? Refaire l'import en mode Remplacer, ou corriger directement dans la rubrique Prestataires.

## Leçons de méthode

- Toujours **sauvegarder avant** une mise à jour ou un import.
- Les tests de Claude passent hors ligne (simulateur) ; **seuls les tests du LISEZMOI dans Google font foi**.
- Si l'onglet `Adherents` contient déjà des lignes, `setup()` n'y touche pas : pour recharger le jeu fictif, utiliser la réinitialisation (ou vider l'onglet en gardant la ligne 1).
- Une modification à la main dans le classeur est prise en compte après **« Actualiser »** ; une ligne incomplète est ignorée et signalée dans Administration.
- Le dossier de travail de Claude est effacé entre deux conversations : le dépôt GitHub fait référence (à défaut, joindre le dernier ZIP).
- **Un copier-coller manuel de 14 à 21 fichiers doit toujours être contrôlé** (14/11) : un clic sur le nom d'un fichier dans Apps Script ne met pas forcément le curseur dans le code, et un presse-papiers peut contenir autre chose que ce qu'on croit. Le contrôle est outillé : « 🔎 Vérifier le collage » dans l'assistant, et contrôle automatique dans `setup` (DEC-100).
- **Pour Claude** : chaque fichier de `apps_script/` doit finir par sa marque de fin. `outils/empreintes.py` les recalcule (et la liste des empreintes dans `Code.gs`) ; les générateurs (assistants, aperçu) l'appellent eux-mêmes. Avant un commit : `python3 outils/empreintes.py --verifier`. Ne jamais écrire de code après la marque de fin.
- **Marque de fin et fichiers relus par d'autres outils** (03/12) : `Logo.html` finit par `<!-- Fin du fichier … -->`. Tout générateur qui lit `Logo.html` (aperçu, guide…) doit retirer cette ligne, sinon l'image `data:` est cassée (ERR_INVALID_URL). Corrigé dans `guide/outils/construire_guide.py`.
- **Le simulateur doit imiter Google, y compris ses transformations** (05/12) : `faux_gas.js` renvoyait le fichier HTML tel quel, alors que Google retire les commentaires dans `getContent()` ; les 15 tests du contrôle passaient, l'installation réelle a bloqué. Pour lire un fichier du projet tel qu'il est écrit : `HtmlService.createTemplateFromFile(nom).getRawContent()`.
- **Un bug signalé en réunion et non reproduit** (cases d'échéance après un report, 24/11) : ne pas le déclarer corrigé. On écrit les scénarios testés, on ajoute le test, et on le note « à revérifier sur le cas réel » (Q-78).
- Si le contrôle bloquait à tort (calcul d'empreinte différent chez Google), issue de secours : Paramètres du projet → Propriétés du script → `CONTROLE_FICHIERS` = `desactive`, puis prévenir Claude.
- **Tests qui dépendent du jour** (12/12) : en décembre, « aujourd'hui + 20 jours » tombe l'année suivante. Les scripts de captures et de tests créent leurs activités d'exemple dans l'année affichée (au plus tard le 30/12) et calculent la date de report à partir de la date de l'activité, pas du jour.
- **Changer une règle de gestion déjà en service** (aides mobil-home, 12/12) : la décision remplacée est barrée et renvoie vers la nouvelle ; `setup` recalcule une fois les données existantes (propriété `LOT10_MIGRE`) ; les anciens tests qui encodaient l'ancienne règle sont réécrits, pas supprimés.
- **À chaque lot, guide et memory bank** (rappel de Jeff, 21/12) : mettre à jour le guide de l'utilisateur (fiches, tutos, captures, glossaire, « Je veux… », recherche) et la memory bank du projet (02 à 08, puis synchronisation des documents du projet). Pour une fonction qui envoie des mails ou dépend d'un réglage (quota, liste de diffusion), le guide explique **ce qui se passe** du point de vue de la personne qui s'en sert (étapes, ce que reçoit l'adhérent, cas « groupe » / « lots »), pas seulement les boutons.
- **Assistant de mise à jour, même modèle à chaque lot** (21/12) : Jeff a trouvé la v11 « pas construite comme les autres ». Elle sortait pourtant du même générateur que la v10 (seuls le titre, le nombre de fichiers et les textes de début et de fin changeaient). La demande réelle : pouvoir tester le collage avant, et ne jamais trouver « Fait » coché sans test. Le générateur (`construire_assistant_mise_a_jour.py`) l'impose maintenant pour tous les lots, et `test_assistant_mise_a_jour.py` le vérifie. Ne jamais livrer un assistant construit à la main ou par un autre script.
- **Base vierge sans changer l'interface** (27/12) : la mise en service est une fonction de l'éditeur, comme `setup`, avec une simulation d'abord. On garde l'interface intacte, on évite un bouton dangereux dans l'outil et on suit la même routine qu'une mise à jour. Toute opération irréversible sur les vraies données suit ce schéma : simulation → sauvegarde nommée et permanente → opération → sauvegarde de l'état obtenu → verrou (propriété) contre une seconde exécution et contre le rechargement de données fictives.
- **Après la mise en service, la recopie de données fictives est un risque permanent** : tout chemin qui chargeait le jeu d'entraînement (`setup`, réinitialisation, import des prestataires) doit d'abord tester `miseEnServiceFaite_()`. Un nouveau chemin de ce genre doit faire de même, avec un test dans `test_serveur_lot12.js`.
- **Une balise en trop casse tout ce qui suit** (guide, 28/12) : au lot 11, un `</div>` de trop dans une rubrique a vidé l'affichage des 7 rubriques suivantes. Les contrôles d'alors (ancres, liens, recherche) passaient tous. Désormais, `construire_guide.py` compte les balises de chaque fichier source et refuse de construire s'il y a un déséquilibre. `verifier_guide.py` clique sur chaque entrée du menu et exige une rubrique visible, dans `<main>`. Leçon : vérifier ce que **voit** l'utilisateur (chaque rubrique ouverte), pas seulement que les ancres existent.
- **Avant de conclure « tout fonctionne »** : inventaire automatique du lot de référence contre la version actuelle (fonctions serveur, éléments d'écran, libellés de boutons, appels serveur depuis l'interface), puis la régression complète. Le script de régression copie l'aperçu et le modèle d'import depuis `livrables/`.
