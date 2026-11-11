# Outil de gestion « Les Brunants » — Lot 8 : décisions de la réunion du 10/11/2026

Version opérationnelle d'entraînement · novembre 2026 · OrdiNovice

Le lot 8 s'installe **par-dessus le lot 6c** (la documentation du lot 7 n'a pas changé le code). Il applique :

- le tableau « Actions décidées » du compte rendu du 10/11/2026 ;
- les suggestions approuvées du document « Modifications ou suggestions d'amélioration de l'outil » ;
- vos réponses du 11/11 : bouton de report, effectif et liste en temps réel, relance aux seuls non-inscrits, vue du calendrier gardée avec le lien vers Google Agenda.

**Rien d'autre ne change.** Vos vrais adhérents ne sont pas touchés, et l'outil reste en **mode entraînement** : aucun mail ne part vers un adhérent.

---

## 1. Installer la mise à jour (environ 15 minutes)

1. Dans l'outil, cliquez sur **💾 Sauvegarder maintenant**.
2. Ouvrez le classeur `Brunants_Donnees` **avec le compte Google des Brunants**, puis **Extensions → Apps Script**.
3. Ouvrez `Assistant_mise_a_jour_Lot8.html` et remplacez les **14 fichiers** qu'il indique : un bouton « Copier » par fichier, puis `Ctrl`+`A` et `Ctrl`+`V` dans le fichier du même nom.
4. 💾 **Enregistrez le projet**, puis choisissez **setup** et cliquez sur **▶ Exécuter**. Si Google demande une autorisation, acceptez-la.

   Le journal d'exécution doit afficher, entre autres :
   - les colonnes ajoutées à l'onglet Activites : « Envoi de l'annonce programmé le », « Relance programmée le », « Pièce jointe du mail »… ;
   - les colonnes renommées : « Prix par personne (€) » → « Coût pour l'adhérent (€) », etc. ;
   - « 7.5 Local et logistique » renommée « 7.5 Intendance » ;
   - « 7.8 Équipement du club » ajoutée ;
   - « N activité(s) existante(s) marquée(s) « déjà annoncée(s) » » : ce message garantit qu'aucun mail ne repartira pour les activités déjà créées ;
   - « Annonces programmées et relances des activités vérifiées tous les quarts d'heure ».
5. **Déployer → Gérer les déploiements** → ✏️ → Version : **Nouvelle version** → **Déployer**. Le lien de l'outil ne change pas.
6. Dans l'outil, appuyez sur `F5` : le bas de la barre latérale affiche **« Lot 8 »**.

> ⚠️ Lancez **setup** avec le **compte Google des Brunants** : c'est ce compte qui enverra les annonces programmées, et elles seront rangées dans ses « Messages envoyés ».

Le **guide d'utilisation** est mis à jour : remplacez `Guide_utilisation_Brunants.html` par la nouvelle version (dossier `guide`).

---

## 2. Checklist : vérifiez vous-même chaque modification

Cochez au fur et à mesure. Entre crochets, d'où vient la demande : **CR** = actions décidées du compte rendu du 10/11 ; **Sugg.** = document « Modifications ou suggestions ».

### A. Écran

- [ ] **Fond moins blanc** [Sugg., Jeff] : le fond général est gris clair, les panneaux sont blanc cassé, les trois zones (bleu, vert, jaune) sont plus douces. Les champs à remplir restent bien visibles.

### B. Fiche activité (rubrique 3. Activités → zone Saisie)

- [ ] **Libellés renommés** [CR] :
  - « Budget prévu » → **« Budget prévu global (€) »**, avec l'exemple « 20 places × 60 € = 1 200 € » ;
  - « Prix par personne » → **« Coût pour l'adhérent (€) »**, avec « Ce que la personne paie réellement » ;
  - « Coût réel par personne » → **« Coût réel pour l'association, par personne (€) »** ;
  - « Participation de l'association / pers. » → **« Participation de l'association par personne (automatique) »**.
- [ ] Les mêmes libellés se retrouvent :
  - dans la liste des activités (colonne **« Coût adhérent »**) ;
  - dans le tableau « Coût par activité » (**« Coût adhérent / pers. »**) ;
  - dans le résumé de l'activité sélectionnée ;
  - dans la **fiche d'inscription** générée (Google Doc / PDF) ;
  - dans les titres des colonnes de l'onglet `Activites` du classeur.
- [ ] Le champ **« Descriptif — texte du mail envoyé aux adhérents »** est plus grand.
- [ ] Le nouveau bloc **« Annoncer l'activité par mail aux adhérents »** contient : Envoi programmé le · à (heure) · Relance unique le · Pièce jointe · une ligne d'état.

### C. Règle d'envoi de l'annonce [CR]

Faites ces essais avec une activité de test (par exemple « Test annonce », catégorie 2, dans quelques mois). En mode entraînement, les mails n'arrivent **que** dans la boîte de l'adresse de test.

- [ ] **« En préparation »** : à l'enregistrement, le message dit « Aucun mail envoyé : l'activité est « En préparation » ». Aucun mail n'arrive. Le bouton « ✉️ Envoyer l'annonce maintenant » est grisé.
- [ ] Une activité **« Ouvert aux inscriptions »** avec l'annonce cochée mais **sans descriptif** est refusée : « Descriptif : rédigez le texte du mail d'annonce ».
- [ ] **« Ouvert aux inscriptions » sans date d'envoi** : l'annonce part **à l'enregistrement**. Un seul mail arrive, avec :
  - pour **sujet** le nom de l'activité ;
  - pour **contenu** uniquement le descriptif, retours à la ligne compris : ni date, ni prix, ni nombre de places.
- [ ] **Modifier** ensuite la fiche (par exemple le lieu) ne renvoie **pas** de mail. La ligne d'état indique « Annonce envoyée le JJ/MM/AAAA HH:MM — N destinataire(s) ».
- [ ] **Avec une date et une heure d'envoi** (aujourd'hui, environ 30 minutes plus tard) :
  - à l'enregistrement, le message dit « Annonce programmée le … à … » ;
  - le mail arrive **dans le quart d'heure qui suit** l'heure choisie ;
  - en choisissant une date, l'heure 09:00 est proposée et la relance se place 10 jours plus tard.
- [ ] **Relance** [CR] : avec une relance programmée pour le lendemain, un mail **« Rappel : nom de l'activité »** arrive à la même heure. Dans le bandeau du mail de test, les adhérents **déjà inscrits** à l'activité **n'apparaissent pas**. Il n'y a qu'une seule relance.
- [ ] **Pièce jointe** [CR] :
  - **📎 Choisir sur le PC** → un PDF : le lien Drive s'inscrit dans le champ ;
  - le fichier est rangé dans `Outil_Brunants/Pieces_jointes` ;
  - le mail d'annonce arrive avec la pièce jointe ;
  - le résumé de l'activité affiche « 📎 Ouvrir ».
- [ ] **Copie cachée** [Sugg., Guy] : le bandeau en tête du mail de test explique qu'en mode réel, le champ « À » est le compte des Brunants (preuve de l'envoi dans « Messages envoyés ») et que les adhérents sont en **copie cachée (Cci)**.
- [ ] **Case « Ne plus rien envoyer »** [CR] : cochez-la sur la fiche d'un adhérent qui a un e-mail, puis envoyez une annonce de test. Son adresse **ne doit pas** figurer dans la liste du bandeau. Décochez-la ensuite.
- [ ] **Les activités qui existaient avant la mise à jour ne reçoivent aucun mail.** Leur résumé indique « Annonce : Avant le lot 8… » ou « Données d'entraînement ».

### D. Fiche d'inscription dès la création [CR]

- [ ] Créez une activité « En préparation » : elle s'affiche aussitôt dans « Sélectionner une activité existante », et **🖨 Générer la fiche d'inscription** est disponible tout de suite.
- [ ] Une activité créée pour **l'année suivante** (programme 2027) fait passer l'année affichée à 2027, avec un message.

### E. Reporter une activité [CR, votre choix du 11/11]

- [ ] Inscrivez une personne à l'activité de test et cochez une échéance « Payé ».
- [ ] Cliquez sur **📅 Reporter à une autre date**. La fenêtre propose la même date un an plus tard ; choisissez une date, laissez cochée « Décaler aussi les échéances non payées », puis **Reporter**. Ensuite :
  - l'activité garde **son numéro**, ses inscrits et ses paiements ;
  - la date de fin et les échéances **non payées** sont décalées ; l'échéance **payée** ne bouge pas ;
  - le résumé indique « Reportée : date initiale le … » ;
  - un tableau « **Recettes et dépenses par année de paiement** » rappelle, pour information, les recettes, dépenses et le solde de 2026 ;
  - la recette déjà encaissée **reste dans le budget 2026**.
- [ ] Une activité **« Annulé »** que l'on reporte repasse **« En préparation »**.

### F. Adhérents : effectif en temps réel [CR + Sugg., Guy]

- [ ] L'**effectif** affiche « au JJ/MM/AAAA » et ne compte que les adhérents **d'aujourd'hui**. Les décédés et désinscrits de 2026 ne sont plus comptés : le chiffre baisse par rapport au lot 6c (241 auparavant, qui comprenait 8 décès de 2026).
- [ ] Désinscrivez un adhérent de test : **l'effectif baisse de 1 tout de suite**, la fiche **quitte la liste** et se retrouve dans les **Archives**. Réinscrivez-le ensuite.
- [ ] La liste des adhérents ne contient plus aucun décédé ni désinscrit.
- [ ] Pour une **année passée** (2025), l'effectif est celui du **31/12/2025**.
- [ ] Le tableau de bord et le badge « titulaires / sympathisants » du menu suivent la même règle.

### G. Téléphones et export CSV [Sugg., Jeff et Guy]

- [ ] Les téléphones de la liste des adhérents (et des archives) s'affichent **par paires : 06 32 45 54 89**.
- [ ] **Exporter en CSV** la liste des adhérents puis ouvrir le fichier dans Excel :
  - **Adresse**, **Complément d'adresse**, **Code postal** et **Ville** sont dans **4 colonnes séparées** ;
  - les téléphones sont au même format lisible.
- [ ] Sur la fiche d'inscription générée, le téléphone de l'organisateur et ceux des inscrits sont au même format.

### H. Catégories [CR]

- [ ] **Administration → Catégories** :
  - « 7.5 Local et logistique » est devenue **« 7.5 Intendance »**, avec un nouveau texte « Ce qu'elle recouvre » ;
  - **« 7.8 Équipement du club »** existe.
- [ ] Les dépenses qui étaient en 7.5 sont maintenant en **7.5 Intendance** (renommage automatique).
- [ ] Dans une nouvelle dépense, catégorie 7, les deux sous-catégories sont proposées avec leur descriptif.

> 📝 **À relire par vous** : le texte « Ce qu'elle recouvre » de **7.5 Intendance** et de **7.8 Équipement du club** a été rédigé par Claude. Il se modifie dans Administration → Catégories.

### I. Calendrier [CR]

- [ ] En haut de la rubrique **5. Calendrier**, un bandeau rappelle que le calendrier général est dans Google Agenda.
- [ ] Le bouton **« Ouvrir les agendas Google ↗ »** ouvre Google Agenda dans un nouvel onglet, sur le compte des Brunants. Le message rappelle de se connecter d'abord à ce compte.
- [ ] La vue mensuelle de l'outil est **conservée**, en dessous.
- [ ] **Administration → Paramètres** : le champ « Lien vers les agendas Google » permet de changer l'adresse.

### J. Guide d'utilisation [Sugg., Jeff]

- [ ] La **recherche** affiche ses résultats dans une zone **plus grande**, en plus gros caractères et jamais coupée : sur toute la largeur sous la barre du haut, et sous le champ de l'accueil (avant, le bandeau vert coupait les résultats).
- [ ] Le fond du guide est moins blanc.
- [ ] Les nouveautés sont documentées : annonce programmée, relance, pièce jointe, report, effectif en temps réel, agendas Google, 7.5 / 7.8.
- [ ] Il y a **2 tutos de plus** : « Préparer une activité et programmer son annonce » et « Reporter une activité à une autre date ».
- [ ] Le bas du menu indique « lot 8 ».

---

## 3. Ce qui change pour le bureau (à transmettre)

1. **Annonce des activités**
   - Une activité **« En préparation » n'envoie plus jamais de mail**. L'annonce part quand elle passe **« Ouvert aux inscriptions »** : soit à l'enregistrement, soit à la **date et l'heure programmées**.
   - On peut donc préparer tout le programme à l'avance (2027) sans rien envoyer.
2. **Le mail ne contient plus que le descriptif** (et la pièce jointe). Ni date, ni prix, ni nombre de places ne sont ajoutés automatiquement.
   - Le descriptif doit donc être rédigé **comme le texte définitif du mail**.
   - Il est obligatoire pour une activité « Ouvert aux inscriptions » annoncée par mail.
   - Le sujet du mail est le nom de l'activité.
3. **Une relance automatique**, une seule, environ 10 jours après l'annonce, **aux seuls adhérents pas encore inscrits** (sujet « Rappel : … »). Pour ne pas relancer, videz la date de relance.
4. **Pièce jointe** : la fiche ou la plaquette de Patrice peut être jointe à l'annonce. Le fichier est rangé sur le Drive, dans `Outil_Brunants/Pieces_jointes`.
5. **Destinataires en copie cachée** : le compte des Brunants est en « À » et garde la preuve de l'envoi dans « Messages envoyés ».
6. **Libellés renommés** dans la fiche activité, les listes, la fiche d'inscription et les colonnes du classeur :
   - « Prix par personne » → **« Coût pour l'adhérent »** ;
   - « Coût réel » → **« Coût réel pour l'association, par personne »** ;
   - « Budget prévu » → **« Budget prévu global »**.
7. **Fiche d'inscription disponible dès la création** de l'activité.
8. **Reporter une activité** avec le bouton 📅. L'activité garde son numéro, ses inscrits et ses paiements. **Ce qui est déjà payé reste dans le budget de l'année où cela a été payé** ; la fiche rappelle les montants de chaque année, pour information.
9. **L'effectif est en temps réel.**
   - Un décès ou une désinscription retire aussitôt la personne de l'effectif **et de la liste des adhérents**. Elle se retrouve dans les **Archives**.
   - Les chiffres de 2026 baissent donc par rapport à avant (les sortants de l'année ne sont plus comptés).
   - Pour une année passée, c'est l'effectif au 31 décembre.
10. **Téléphones** affichés « 06 32 45 54 89 ».
11. **Export CSV des adhérents** : l'adresse est découpée en **Adresse / Complément / Code postal / Ville**. Un modèle Excel d'étiquettes ou de publipostage basé sur l'ancienne colonne « Adresse postale » est à adapter.
12. **Catégories** : 7.5 s'appelle **« Intendance »** ; les achats d'**équipement** du club vont désormais en **7.8 « Équipement du club »**.
13. **Calendrier** : un bouton ouvre les **agendas Google des Brunants**. Il faut être connecté au compte des Brunants.
14. **Couleurs plus douces** : moins de blanc éblouissant.
15. **Quota d'envoi** (rappel) : un compte Gmail gratuit envoie à environ 100 destinataires par jour. En mode réel, une annonce à tous les adhérents, plus sa relance, dépasse ce quota **tant que la liste de diffusion n'est pas en place** (question Q-06).

---

## 4. Ce qui n'est pas dans ce lot (en attente)

| Sujet | Pourquoi | Qui / quand |
|---|---|---|
| Texte type et mise en forme des mails automatiques | À fournir par le bureau ; l'outil envoie aujourd'hui le descriptif tel quel | Bureau, avant la mise à jour suivante |
| Colonnes à afficher dans la liste des adhérents (date d'entrée dans l'association plutôt que dans l'ancienne société) | À choisir par Gérard et Guy | Réunion du 23/11 |
| Règles du Maillon (un seul envoi par foyer : prénom de madame si les deux sont titulaires, le titulaire si titulaire + sympathisant) | Règles « à peaufiner » | Gérard et Guy |
| Base vierge au 1er janvier (vider activités et comptes d'entraînement, garder les adhérents) | Prévu avant le 31/12, avec la campagne de tests | Jeff + Claude, décembre |
| Activités et cotisations à cheval sur deux années (validation comptable), cotisation 2027 reçue en 2026 | À valider avec Maryse ; le bouton de report couvre déjà le cas des activités reportées | Bureau avec Maryse |
| Suivi des inscriptions au fil de l'eau (fiche de l'organisateur ou tableau partagé) | Point non tranché | Bureau |
| Accès du CA | Non retenu à ce stade | Après la prise en main par le bureau |
| Lien automatique avec le conjoint d'une personne décédée | Signalé « sans gravité », non modifié | — |

---

## 5. Pour la mémoire technique

- **Fichiers modifiés** (14) : `Code.gs`, `Donnees.gs`, `DonneesFictives.gs`, `Automatisations.gs`, `Import.gs`, `Index.html`, `Styles.html`, `Js_Commun.html`, `Js_TableauDeBord.html`, `Js_Adherents.html`, `Js_Activites.html`, `Js_Calendrier.html`, `Js_Administration.html`, `Js_Import.html`.
- **Onglet `Activites`** : 7 colonnes ajoutées (envoi programmé le, heure d'envoi, relance programmée le, pièce jointe, annonce envoyée le, relance envoyée le, date initiale). 5 colonnes renommées ; l'outil les retrouve aussi sous leur ancien titre.
- **Paramètres** : `LIEN_AGENDA`, rempli à l'installation avec le compte qui lance setup.
- **Nouveau déclencheur** `envoisProgrammes`, tous les quarts d'heure, en plus de la sauvegarde mensuelle. Il s'exécute avec le compte qui a lancé setup. Une annonce qui échoue est notée « Échec … » dans la fiche et au journal, sans nouvel essai automatique ; le bouton « Envoyer l'annonce maintenant » permet de la renvoyer.
- **Activités importées** déjà ouvertes : marquées « Importée (pas d'annonce automatique) », pour qu'aucun envoi en masse ne parte à l'import.
- **Tests automatiques** : 46 vérifications serveur et 40 dans le navigateur pour le lot 8. Tous les tests des lots précédents ont été rejoués et adaptés aux nouvelles règles (effectif, libellés, catégories) : 798 vérifications (386 serveur, 412 navigateur), toutes réussies.
