# Outil de gestion « Les Brunants » — Lot 11 : le Maillon

Mise à jour à installer **par-dessus le lot 10**. Vos données ne sont pas touchées et aucune réinitialisation n'est nécessaire.

Ce lot répond à la demande du 21/12/2026. Il fait trois choses :
- il réorganise le Maillon dans la fiche adhérent ;
- il permet à Patrice d'envoyer le Maillon par mail depuis l'outil ;
- il sort le listing du Maillon papier pour le publipostage.

Tes choix du 21/12 :
- **Cases** : Mail et Papier peuvent être cochés ensemble. « Rien envoyer » décoche les deux autres.
- **Fiches existantes** : tout le monde passe en « Par Mail ». Ceux qui recevaient le Maillon papier gardent aussi « Par Papier ». Guy ajuste ensuite.
- **Publipostage** : une ligne par foyer. Un couple à la même adresse ne reçoit qu'une enveloppe.
- **Quota de Gmail** : si une liste de diffusion (groupe Google) est renseignée dans les paramètres, le Maillon part en un seul mail vers elle. Sinon, il part par lots sur plusieurs jours, sans rien faire.

## 1. Installer (10 minutes)

1. Dans l'outil, cliquez sur **💾 Sauvegarder maintenant**.
2. Ouvrez `Assistant_mise_a_jour_Lot11.html` et recopiez les **9 fichiers** :
   - `Code.gs`, `Donnees.gs`, `DonneesFictives.gs`, `Automatisations.gs` ;
   - `Index.html`, `Styles.html`, `Js_Adherents.html`, `Js_Administration.html`, `Js_Import.html`.

   Contrôlez chacun avec 🔎 Vérifier le collage.
3. 💾 **Enregistrez**, puis lancez **`setup`**. Le journal doit afficher :
   - « Contrôle des fichiers : 20 fichiers complets et à jour » ;
   - Adherents : colonne « Souhaite recevoir le Maillon papier » renommée « Maillon par papier » ;
   - Adherents : colonnes ajoutées « Maillon par mail » et « Maillon : rien envoyer » ;
   - « Onglet « Maillons » créé » ;
   - « Paramètres : 1 paramètre(s) ajouté(s) » ;
   - « Adhérents : Maillon « Par Mail » coché pour N fiche(s) ; « Par Papier » gardé pour M fiche(s) (sauvegarde faite juste avant) ».
4. **Déployer → Gérer les déploiements** → ✏️ → **Nouvelle version** → **Déployer**, puis `F5` dans l'outil. Le bas du menu de gauche affiche « **Lot 11** — le Maillon ».

> Aucune nouvelle autorisation Google n'est attendue : l'outil utilise déjà le Drive et Gmail. Le dossier **Maillon** est créé dans `Outil_Brunants` au premier fichier déposé.

## 2. Ce qui change, et comment le vérifier

### Fiche adhérent
- [ ] Sous « Communications », la case du Maillon a disparu.
- [ ] Un nouveau groupe **Maillon**, juste au-dessus de « Fin d'adhésion », affiche « Comment souhaite recevoir le Maillon : **Par Mail · Par Papier · Rien envoyer** » sur une ligne.
- [ ] Les cases fonctionnent ainsi :
  - nouvelle fiche : « Par Mail » est coché ;
  - Mail et Papier peuvent être cochés ensemble ;
  - « Rien envoyer » décoche les deux autres ;
  - « Ne plus rien envoyer » (Communications) coche aussi « Rien envoyer ».
- [ ] Une aide prévient dans deux cas :
  - « Par Mail » est coché alors que la fiche n'a pas d'adresse e-mail ;
  - « Par Papier » est coché alors que l'adresse postale est incomplète.
- [ ] Liste des adhérents, filtre **Maillon** : Mail, Papier, Mail + Papier, Rien envoyer. Le choix « **Mail — sans e-mail** » montre les personnes qui ne recevront pas le Maillon : il faut compléter leur e-mail ou cocher « Par Papier ».

### Envoyer le Maillon par mail (Adhérents → Listes)
- [ ] Le panneau « 📰 **Envoyer le Maillon par mail** » annonce :
  - le nombre d'adhérents qui le recevront ;
  - le mode d'envoi : liste de diffusion ou lots, avec le nombre de jours.
- [ ] On y remplit :
  - le numéro / titre, l'objet et le texte du mail ;
  - l'**image** du corps du mail (couverture, JPG ou PNG) ;
  - le **Maillon en PDF**.
- [ ] « Choisir sur le PC » range l'image et le PDF dans **Outil_Brunants/Maillon**. Le même fichier choisi deux fois n'est pas recopié : l'outil le dit et réutilise le fichier existant.
- [ ] Les boutons :
  - **👁️ Aperçu** ;
  - **✉️ M'envoyer un test** (votre adresse seulement) ;
  - **💾 Enregistrer le brouillon** ;
  - **📤 Envoyer aux adhérents**, avec confirmation. On peut aussi programmer une date et une heure.
- [ ] Sans liste de diffusion, le Maillon part par lots :
  - environ 90 adresses tout de suite ;
  - ensuite, l'outil reprend tout seul tous les quarts d'heure, dès que le quota de Gmail le permet, jusqu'au dernier destinataire (≈ 3 jours pour 230 adresses) ;
  - 10 envois par jour restent disponibles pour les annonces d'activités (nouveau paramètre « Maillon : envois gardés chaque jour pour les autres mails »).
- [ ] La liste des envois montre le statut (Brouillon, Programmé, En cours, Terminé, Arrêté), les envoyés / prévus, le lien du PDF et le suivi du dernier lot. Actions :
  - ⏸️ arrêter, ▶️ reprendre ;
  - 📋 reprendre le texte pour le numéro suivant ;
  - ✎ et 🗑 pour un brouillon seulement.
- [ ] Destinataires : les adhérents actifs « Par Mail » avec une adresse e-mail, en copie cachée. Ne le reçoivent pas :
  - ceux qui ont coché « Rien envoyer » ou « Ne plus rien envoyer » ;
  - les archives.

  Un couple qui partage une adresse ne reçoit qu'un mail. Une personne qui décoche « Par Mail » pendant l'envoi n'est plus servie.
- [ ] En **mode entraînement**, chaque lot part uniquement vers l'adresse de test.

### Maillon papier : listing pour le publipostage
- [ ] Le panneau « 📮 **Maillon papier — listing pour le publipostage** » liste les adhérents actifs « Par Papier ». Il y a une ligne par foyer, par exemple « M. et Mme DUPONT ». Une adresse incomplète est signalée ⚠️.
- [ ] **📊 Excel** et **📥 CSV** donnent ces colonnes : Destinataire, Civilité, Nom, Prénom(s), Adresse, Complément d'adresse, Code postal, Ville, Personnes, N° adhérent(s). Dans Word : Publipostage → Sélection des destinataires → Utiliser une liste existante.

## 3. Bon à savoir
- **Une liste de diffusion est conseillée** pour le passage au réel : avec un groupe Google, le Maillon part en un seul mail, le même jour pour tous.
  - Le groupe reçoit le mail tel quel : les cases « Par Mail » ne trient plus les destinataires, c'est la composition du groupe qui compte.
  - Le groupe est à renseigner dans Administration → Paramètres.
- Une sauvegarde faite avant le lot 11 n'a pas d'onglet « Maillons ». Elle reste restaurable : l'historique des envois est alors laissé tel quel.
- Le texte du mail est rédigé par Patrice à chaque numéro ; 📋 reprend celui du numéro précédent.

## 4. Pour la mémoire technique
- **Données** :
  - `Adherents` : `maillonMail` (défaut Oui) et `maillonRien` ; `recoitMaillon` devient « Maillon par papier » (ancien titre reconnu, défaut Non) ;
  - nouvel onglet `Maillons` (MAI-AAAA-xxx, `facultatif` pour la restauration) ;
  - paramètre `MAILLON_MARGE_QUOTA` ;
  - `miseAJourLot11_` (propriété `LOT11_MIGRE`, sauvegarde avant si adhérents réels).
- **Serveur** :
  - `deposerFichierMaillon` (dossier `Outil_Brunants/Maillon`, même nom + même taille = réutilisé) ;
  - `enregistrerMaillon`, `supprimerMaillon`, `envoyerTestMaillon`, `lancerEnvoiMaillon`, `demarrerEnvoiMaillon_`, `envoyerLotMaillon_` (lots ≤ 90, quota − marge) ;
  - `arreterEnvoiMaillon`, `reprendreEnvoiMaillon` ;
  - `envoisProgrammes` (Maillons programmés et en cours) ;
  - `majChamps_` (générique) ;
  - restauration tolérant un onglet facultatif absent.
- **Interface** :
  - `Js_Adherents` : `adhMajMaillon`, `adhModeMaillon`, panneau `mai*`, `maiFoyers` (publipostage par foyer) ;
  - `Js_Import` : synonymes des nouvelles colonnes.
- **Décisions** : DEC-117 à DEC-120.
- **Tests** :
  - `test_serveur_lot11.js` : 44 vérifications ;
  - `test_interface_lot11.py` : 38 vérifications ;
  - tous les tests précédents ont été rejoués. Ceux qui supposaient 12 onglets, un Maillon papier coché par défaut ou 30 colonnes d'import ont été adaptés.
