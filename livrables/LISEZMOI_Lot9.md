# Outil de gestion « Les Brunants » — Lot 9 : réunion du 24/11/2026

Version opérationnelle d'entraînement · décembre 2026 · OrdiNovice

Le lot 9 s'installe **par-dessus le lot 8**. Il applique le document « Modifications à réaliser dans l'outil » (réunion du 24/11/2026, Gérard, Guy, Jeff) :

- les **19 modifications décidées** (saisie d'une activité, fiche d'inscription de l'organisateur, inscriptions et paiements, contrôle d'ensemble) ;
- les **3 points « Divers »** du formulaire adhérent ;
- les **11 suggestions**.

Il ajoute aussi les **vrais prestataires**, à partir du fichier du bureau « Coordonnées Prestataires ». Ils remplacent la liste fictive du mode entraînement.

Il met en service le **contrôle automatique des fichiers recopiés**, préparé le 14/11 (DEC-100).

Vos réponses du 03/12 :
- « Recevoir toutes les communications par mail » est coché sur **toutes** les fiches existantes qui ont une adresse e-mail.
- **Point des paiements à l'organisateur** : vous n'avez pas répondu à cette question. J'ai choisi un envoi automatique **10 jours avant l'activité**, plus un bouton pour l'envoyer à la demande. Le délai est un paramètre que vous pouvez changer.

Vos vrais adhérents ne sont pas touchés. L'outil reste en **mode entraînement** : aucun mail ne part vers un adhérent.

---

## 1. Installer la mise à jour (environ 25 minutes)

1. Dans l'outil, cliquez sur **💾 Sauvegarder maintenant**.
2. Ouvrez le classeur `Brunants_Donnees` **avec le compte Google des Brunants**, puis **Extensions → Apps Script**.
3. Ouvrez `Assistant_mise_a_jour_Lot9.html`. **Cette fois, recopiez les 20 fichiers** : chacun a reçu une « marque de fin » (sa dernière ligne). Pour chaque carte, cliquez sur 📋 Copier, puis dans Apps Script faites `Ctrl`+`A` et `Ctrl`+`V` dans le fichier du même nom. Contrôlez ensuite avec 🔎 Vérifier le collage.
4. 💾 **Enregistrez le projet**, choisissez **setup**, puis **▶ Exécuter**.
   - **Nouveau** : `setup` contrôle d'abord les 20 fichiers. Si un fichier est absent, incomplet, collé à la place d'un autre ou resté dans une ancienne version, il s'arrête et donne la liste des fichiers à recopier. Rien n'est alors modifié dans le classeur. Recopiez ces fichiers et relancez `setup`.
   - Quand tout est bon, le journal affiche notamment :
     - colonnes ajoutées à l'onglet Activites : « Notes internes du bureau (jamais envoyées) », « Envoyer la fiche d'inscription à l'organisateur », « Dossier de l'activité (Drive) », « Point des paiements envoyé à l'organisateur le » ;
     - colonnes ajoutées à l'onglet Prestataires : « Objet / identifiant » et « Portable » ;
     - « Paramètres : 1 paramètre(s) ajouté(s) » ;
     - « Adhérents : « Recevoir toutes les communications par mail » coché pour N fiche(s) avec une adresse e-mail (sauvegarde faite juste avant) ».
   - Pour refaire le contrôle seul : exécutez `verifierFichiers`.
5. **Déployer → Gérer les déploiements** → ✏️ → Version : **Nouvelle version** → **Déployer**. Le lien de l'outil ne change pas.
6. Dans l'outil, appuyez sur `F5` : le bas de la barre latérale affiche **« Lot 9 »**.
7. **Importez les vrais prestataires** :
   1. Ouvrez **9. Administration → 📥 Assistant d'import**.
   2. Choisissez la table **Prestataires**, puis le fichier `Coordonnées Prestataires.xlsx` (dossier « Projet nouvelle Organisation »).
   3. Vérifiez que la ligne des en-têtes est la **ligne 3** et que les colonnes sont reconnues toutes seules : Prestataires, Objet/et Identifiant, Adresse, Ville, CP, Contact, Tél., Portable, Mail.
   4. Cliquez sur **Contrôler** : vous devez obtenir **18 lignes valides, 0 rejetée**.
   5. Choisissez le mode **Remplacer**, confirmez deux fois.

   Résultat :
   - les 13 prestataires fictifs disparaissent ;
   - les dépenses d'entraînement sont rattachées aux vrais prestataires de la même activité ;
   - Administration affiche « 🔒 Prestataires réels (18…) : conservés par la réinitialisation ».

## 2. Checklist

Le document Word **`Brunants_Checklist_Lot9_03-12-2026.docx`** donne la liste complète, point par point, pour le bureau. Il a une colonne « Bureau » à cocher pendant la séance du 9 décembre. Les contrôles essentiels :

### A. Fiche activité
- [ ] Statut : « En préparation (le mail n'est jamais envoyé) » et « Ouvert aux inscriptions (envoi immédiat, ou à la date programmée si elle est renseignée) ».
- [ ] Champ « 🔒 Notes internes du bureau ». Le texte n'apparaît ni dans l'aperçu du mail ni dans la fiche d'inscription.
- [ ] Case « Envoyer la fiche d'inscription à l'organisateur (par mail) », cochée par défaut.
- [ ] 👁 Aperçu du mail, puis ✉️ M'envoyer un test : le mail arrive dans la boîte de réception des Brunants, et nulle part ailleurs.
- [ ] À la création, le message indique « Dossier de l'activité créé sur le Drive ». Le résumé montre le lien « 📁 dossier sur le Drive ». La plaquette choisie sur le PC est rangée dans ce dossier.
- [ ] Changer le coût d'une activité qui a des inscrits ouvre une fenêtre : « ne rien changer pour eux » ou « recalculer les inscrits qui n'ont encore rien payé ».

### B. Fiche d'inscription (🖨 Générer la fiche d'inscription)
- [ ] Format A4 **portrait**, au moins **30 lignes**, une ligne par personne.
- [ ] Colonnes : N°, Nom, Prénom, Payé (une case par échéance, avec sa date), **Observation**. Ni téléphone, ni e-mail.
- [ ] En-tête : descriptif seul, dates, lieu, organisateur, places, budget global, coût adhérent, participation, **date limite de paiement**. En bas, **5 lignes « Liste d'attente »**.
- [ ] Case cochée : l'organisateur reçoit le PDF par mail. En mode entraînement, c'est l'adresse de test qui le reçoit, et le bandeau donne l'adresse réelle.

### C. Inscriptions et paiements
- [ ] Choisir plusieurs personnes : elles s'ajoutent à « À inscrire ». Le bouton ➕ propose le conjoint. Un seul clic sur « Inscrire les N personnes ».
- [ ] Cocher « Payé » ouvre une fenêtre avec toutes les échéances de la personne. On en coche plusieurs, avec **Virement** par défaut : une recette est créée par échéance.
- [ ] Pendant l'enregistrement, la roue tourne, une barre avance et le temps écoulé s'affiche. Un second clic est ignoré.
- [ ] Les listes se mettent à jour seules après chaque enregistrement.

### D. Report, clôture, suivi
- [ ] Reporter une activité payée en partie à l'année suivante.
  - [ ] Elle reste dans la liste de son année de création, avec « Reportée au … ».
  - [ ] Les cases d'échéance sont visibles dans les deux années.
  - [ ] Le tableau « Budget de l'activité par année » donne l'année de création, l'année du report et le total.
- [ ] ✅ Clôturer l'activité : refusé tant qu'il reste une somme due (avec la liste des personnes). Accepté sinon, avec le récapitulatif pour la trésorière.
- [ ] 📊 Point des paiements à l'organisateur : le mail liste les payés et les impayés.
- [ ] 🕘 Historique des modifications : qui, quand, quoi (« Coût pour l'adhérent : « 40 » → « 45 » »).
- [ ] Messages : un avertissement bleu reste 25 s, une erreur rouge 45 s.

### E. Adhérents et prestataires
- [ ] Nouvelle fiche adhérent : des croix « xxxxxx » dans les champs vides, « Recevoir toutes les communications par mail » coché.
- [ ] Les fiches existantes qui ont un e-mail ont cette case cochée.
- [ ] Prestataires : colonnes « Objet » et téléphone + portable dans la liste ; champs « Objet / identifiant » et « Portable » dans la fiche.
- [ ] Administration → Réinitialiser les données d'entraînement : les vrais adhérents **et** les vrais prestataires sont conservés.

## 3. Tests à rejouer après chaque mise à jour (suggestion 11)

Ces contrôles prennent environ 15 minutes. Ils repèrent tout de suite une régression comme celle du 24/11.

1. `setup` sans erreur : le contrôle des fichiers passe.
2. Créer une activité « En préparation » : aucun mail ne part.
3. La passer « Ouvert aux inscriptions » : l'annonce part (adresse de test).
4. Générer la fiche d'inscription : format portrait ; mail à l'organisateur si la case est cochée.
5. Inscrire 3 personnes en une fois.
6. Payer 2 échéances en une fois, puis une échéance seule.
7. Rembourser une échéance.
8. Reporter l'activité à l'année suivante : les cases d'échéance sont toujours là, dans les deux années.
9. Annuler l'activité : l'inscription devient impossible.
10. Clôturer une activité entièrement payée.

Les mêmes contrôles sont rejoués automatiquement par `outils/test_serveur_lot9.js` (partie 10, « circuit complet ») et `outils/test_interface_lot9.py`.

## 4. Points à confirmer ou en attente

- **Case « Payé » de la fiche d'inscription** : elle est conservée. À confirmer avec Maryse le 9/12.
- **Test complet avec le bureau le 9/12** (modification 19) : le circuit complet a été rejoué automatiquement. Il reste à le refaire en séance.
- **Cases d'échéance disparues après un report** (modification 16) :
  - le cas n'a pas été reproduit dans les tests (report avec ou sans décalage, modification après report, nouvel inscrit, changement d'année) ;
  - depuis le lot 9, l'activité reportée reste aussi visible dans son année de création, avec ses cases ;
  - à revérifier le 9/12 sur le cas réel du 24/11.
- **LA POSTE** : le téléphone du fichier (« 8050224024 ») n'a pas le format d'un numéro français. À corriger dans la fiche du prestataire.
- **Point des paiements** : j'ai choisi « 10 jours avant » (paramètre « Point des paiements à l'organisateur »). Mettez 0 pour ne jamais l'envoyer automatiquement.
- **Toujours en attente** :
  - texte type des mails (bureau) ;
  - colonnes de la liste des adhérents et règles du Maillon (Gérard et Guy) ;
  - base vierge au 1er janvier (avant le 31/12) ;
  - suivi des inscriptions au fil de l'eau.

## 5. Pour la mémoire technique

- **Nouvelles fonctions serveur** :
  - `inscrireActivites`, `payerEcheances` ;
  - `cloturerActivite` (et `recapitulatifActivite_`) ;
  - `envoyerTestAnnonce`, `envoyerPointPaiements` (et le passage automatique dans `envoisProgrammes`) ;
  - `dossierActivite_`, `recalculerInscrits_`, `changementsActivite_` (détail du journal) ;
  - `prestatairesReels_`, `correspondancePrestataires_`, `miseAJourLot9_` (une seule fois par classeur, propriété `LOT9_MIGRE`) ;
  - dans l'import : `normaliserPrestataireImport_` et `domainePrestataire_`.
- **Propriétés du script** :
  - `PRESTATAIRES_REELS` (posée par un import « Ajouter » ou « Remplacer » des prestataires) ;
  - `ID_DOSSIER_ACTIVITES` ;
  - `LOT9_MIGRE`.
- **Nouveau paramètre** : `JOURS_POINT_PAIEMENTS` (10).
- **Tests** :
  - `test_serveur_lot9.js` : 83 vérifications ;
  - `test_interface_lot9.py` : 46 vérifications ;
  - tous les tests des lots précédents ont été rejoués.
- **Données réelles** : le fichier « Coordonnées Prestataires » reste sur le PC de Jeff et dans le classeur. Il n'est ni dans le ZIP ni dans le dépôt (DEC-062). Les tests utilisent un exemple fictif de même présentation.
