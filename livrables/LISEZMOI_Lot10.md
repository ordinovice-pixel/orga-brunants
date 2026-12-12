# Outil de gestion « Les Brunants » — Lot 10 : réunion du 09/12/2026

Mise à jour à installer **par-dessus le lot 9d**. Vos données ne sont pas touchées, et aucune réinitialisation n'est nécessaire.

Ce lot applique le compte rendu corrigé du 09/12 et le tableau de Patrice « Diffusion des plaquettes d'activité 2026 ».

Vos choix du 12/12 :
- **Synthèse liée aux envois** : modifier la date d'envoi ou de relance dans le tableau programme le vrai mail. Une case « par un autre moyen » note un envoi fait hors de l'outil.
- **Mobil-home** : la règle du CR est codée.
  - Les 2 aides vont aux 2 premières semaines **payées**.
  - Une location peut être prise pour un couple de titulaires (2 × 60 €).
- **Cotisations** : option « **Offerte cette année** » pour une inscription en fin d'année. La fiche garde 15 €, et la personne sera à régler l'année suivante.
- **Recettes** : budget des recettes pour **toutes** les catégories de recettes. Un tableau « prévu / réalisé » donne un second solde.

## 1. Installer (10 minutes)

1. Dans l'outil, cliquez sur **💾 Sauvegarder maintenant**.
2. Ouvrez `Assistant_mise_a_jour_Lot10.html` et recopiez les **10 fichiers** :
   - `Code.gs`, `Donnees.gs`, `DonneesFictives.gs`, `Automatisations.gs` ;
   - `Index.html`, `Styles.html`, `Js_Commun.html`, `Js_Adherents.html`, `Js_Budget.html`, `Js_Activites.html`.

   Contrôlez chacun avec 🔎 Vérifier le collage.
3. 💾 **Enregistrez**, puis lancez **`setup`**. Le journal doit afficher :
   - « Contrôle des fichiers : 20 fichiers complets et à jour » ;
   - les colonnes ajoutées dans 4 onglets :
     - Adherents : « Cotisation offerte pour l'année » ;
     - Activites : « Réponse souhaitée avant le… », « Image dans le corps du mail », les 6 colonnes de diffusion ;
     - Budgets : « Dépenses ou recettes » ;
     - MobilHome : « Date du paiement », « Conjoint qui part aussi », « Dont aide pour le conjoint » ;
   - « Budgets : 14 budget(s) existant(s) marqué(s) « Dépenses » » ;
   - « Catégories : sous-catégorie « 8.4 Placements et intérêts » ajoutée ».
4. **Déployer → Gérer les déploiements** → ✏️ → **Nouvelle version** → **Déployer**, puis `F5` dans l'outil. Le bas du menu de gauche affiche « **Lot 10** — réunion du 09/12 ».

> Aucune nouvelle autorisation n'est attendue : les droits sur le Drive et Gmail sont les mêmes qu'au lot 9. Si Google en demande une malgré tout, acceptez-la avec le compte des Brunants.

## 2. Ce qui change, et comment le vérifier

### Diffusion des plaquettes (Activités → Listes, sous « Liste des activités »)
- [ ] Un tableau « **Diffusion des plaquettes d'activité 2026** » : une ligne par activité de l'année, dans l'ordre des dates.
- [ ] Les colonnes sont celles du tableau de Patrice : Activité, Date de l'événement, Réponse avant le, Envoi, Relance, MAJ Drive, Facebook, Terminé, Commentaires. En haut à droite : « Mise à jour du … ».
- [ ] Envoi et relance montrent les **vrais mails** de l'outil :
  - « ✔ 12/09/2026 » : parti ;
  - « 🕘 prévu le … » : programmé ;
  - « pas de relance ».
- [ ] **✎** sur une ligne : saisissez une date d'envoi dans 2 jours, cochez « Plaquette mise sur le Drive », écrivez un commentaire. Enregistrez.
  - La ligne affiche « prévu le … » et le commentaire.
  - La fiche de l'activité a la même date d'envoi programmé : c'est **le vrai mail**.
- [ ] Une date d'envoi **passée** est refusée, avec le conseil de remplir « **envoyée par un autre moyen le** ». Dans ce cas, l'outil n'envoie pas l'annonce.
- [ ] Deux plaquettes la même semaine : « ⚠️ même semaine » sur les deux lignes.
- [ ] Terminé se déduit de la fiche : Terminé, Annulé ou Complet (inscrits / places). Le motif va dans Commentaires.
- [ ] **📊 Excel** et **🖨️ PDF / imprimer** : le tableau avec son titre et la date de mise à jour, sans couleurs.

### Fiche d'inscription
- [ ] **🖨 Générer la fiche d'inscription** ne l'envoie plus : elle reste dans le dossier de l'activité et **remplace la précédente**. L'ancienne va à la corbeille du Drive.
- [ ] Nouveau bouton **✉️ Envoyer l'état à jour à l'organisateur** : la fiche du jour lui part par mail.
- [ ] À l'annonce (ouverture ou date programmée), l'organisateur reçoit un mail « **Annonce et fiche d'inscription** » avec la fiche **et la plaquette** en pièces jointes. La case de la fiche activité s'appelle maintenant « Envoyer la fiche d'inscription à l'organisateur (avec l'annonce) ».
- [ ] Sur la fiche :
  - colonnes **N°** et **Payé** étroites, **Observation** large ;
  - un nom composé « DUPONT/MARTIN » passe à la ligne après la barre ;
  - la ligne « Réponse souhaitée avant le » s'affiche si elle est remplie.

### L'annonce par mail
- [ ] Fiche activité, bloc de l'annonce : « **Image dans le corps du mail** », avec 🖼️ Choisir sur le PC (JPG ou PNG, 5 Mo au plus).
  - L'image s'affiche **sous le texte, dans le mail**, pour tous les adhérents et l'organisateur.
  - L'aperçu et « M'envoyer un test » la montrent aussi.
- [ ] Nouveau champ « **Réponse souhaitée avant le** » : une date, « immédiate » ou « sans ».
- [ ] La relance **ne part pas** quand toutes les places sont prises, même si le statut est resté « Ouvert aux inscriptions ». Le suivi affiche « Non envoyée : complet (30/30) ».

### Exports sur toutes les listes
- [ ] À côté de **📥 CSV** :
  - **📊 Excel** : un vrai fichier .xlsx, avec un titre, la date, les dates et montants reconnus par Excel et un filtre ;
  - **🖨️ PDF / imprimer** : la liste mise en page dans un nouvel onglet. Choisissez « Enregistrer au format PDF » pour un fichier.
- [ ] Ces boutons sont sur **toutes** les listes, adhérents compris.
- [ ] Si rien ne s'ouvre, autorisez les fenêtres pop-up pour l'outil.

### Budget & Compta
- [ ] Nouvelle carte « **Solde en cours** » = recettes − dépenses de l'année (verte ou rouge).
- [ ] Nouveau tableau « **Recettes prévues et réalisées — suivi** » : une ligne par catégorie de recettes. On y lit le prévu, le réalisé, l'écart, le % et le **second solde** (réalisé − prévu).
- [ ] Budgets prévisionnels : sous les dépenses, un second tableau « 💰 **Recettes prévues** » (toutes les catégories de recettes). « Reprendre les budgets » recopie aussi les recettes.
- [ ] Recettes : nouvelle sous-catégorie **8.4 Placements et intérêts**.
- [ ] Sous « Justificatif », l'aide explique comment récupérer le lien : clic droit sur le fichier → Partager → **Copier le lien**.

### Mobil-home
- [ ] La règle change : les 2 aides vont aux **2 premières semaines payées** (date de paiement, puis ordre de saisie), et non plus aux premières du calendrier.
- [ ] Nouvelle case « **… (titulaire) part aussi** », quand l'adhérent a un conjoint dans le fichier.
  - Chacun a son aide, prise sur ses propres aides de l'année : **2 × 60 €**.
  - L'encadré le calcule avant l'enregistrement.
- [ ] Liste des locations : colonne « Payée le », et « titulaire + conjoint » pour un couple.

### Adhérents : cotisation offerte
- [ ] Nouvelle fiche : sous « Cotisation réglée », une case « 🎁 **Cotisation offerte cette année** ». C'est l'une ou l'autre.
- [ ] Enregistrez :
  - aucune recette n'est créée ;
  - la fiche garde sa cotisation (15 €) ;
  - le renouvellement affiche « 🎁 Offerte » cette année (ni réglée, ni à régler, pas de rappel) ;
  - l'année suivante, la personne est « à régler » normalement.
- [ ] Cotisation de l'année suivante payée en décembre : notez-la en commentaire de la fiche, puis cochez la personne dans le renouvellement en janvier (CR du 09/12).

## 3. Bon à savoir
- Les budgets de recettes d'exemple (2026) n'arrivent qu'avec « Réinitialiser les données d'entraînement ». Sur votre classeur actuel, le tableau des recettes affiche « non saisi » jusqu'à la première saisie.
- La règle des aides mobil-home a été recalculée **une fois** au `setup` pour les locations déjà saisies. Une location saisie avant le lot 10 est classée par la date de sa dépense.
- Prochaine étape prévue au CR : passage en **mode réel** et nettoyage de la base, sur le feu vert du bureau.

## 4. Pour la mémoire technique
- **Données** :
  - `Activites` : `reponseAvant`, `imageMail`, et les champs tenus par l'outil (`serveur: true`) `diffEnvoiAutre`, `diffRelanceAutre`, `diffDrive`, `diffFacebook`, `diffCommentaire`, `diffMaj` ;
  - `Budgets` : `sens` (Dépenses / Recettes), unicité (année, catégorie, sens) ;
  - `MobilHome` : `datePaiement`, `conjointId`, `aideConjoint` ;
  - `Adherents` : `cotisationOfferte` (année, `serveur: true`) ;
  - catégorie 8.4 (départ et migration `completerCategoriesBureau_`) ;
  - `miseAJourLot10_` (sens des budgets, aides recalculées une fois : propriété `LOT10_MIGRE`).
- **Serveur** :
  - `ficheInscription_` sans verrou (anciens fichiers mis à la corbeille, largeurs de colonnes), `envoyerFicheOrganisateur_`, `genererFicheInscription(id, envoyer)` ;
  - `envoyerAnnonce_` : image `cid:plaquette` (`inlineImages`), fiche + plaquette à l'organisateur ;
  - `envoisProgrammes` : pas de relance si complet, ni d'envoi « par un autre moyen » ;
  - `majDiffusion(id, champs)` ; `enregistrerBudgets(annee, montants, montantsRecettes)` ;
  - `recalculerAides_` : ordre des paiements, quota par personne, conjoint ;
  - `enregistrerAdherentEtCotisation(obj, { offerte: true, annee })`.
- **Interface** :
  - `Js_Commun` : `exporterExcel`, `exporterPdf`, `Liste.tableauExport`, `CALC.budgetsRecettesAnnee`, `CALC.suiviRecettes` ;
  - `Js_Activites` : synthèse `diff*`, `mhSimulerAides` ;
  - `Js_Budget` : recettes prévues, solde en cours ;
  - `Js_Adherents` : case offerte.
- **Décisions** : DEC-111 à DEC-116 ; DEC-078 (ordre des aides) modifiée.
- **Tests** :
  - `test_serveur_lot10.js` : 69 vérifications ;
  - `test_interface_lot10.py` : 40 vérifications ;
  - tous les tests précédents ont été rejoués ; ceux qui supposaient l'ancienne règle des aides, l'envoi de la fiche à la génération ou 28 catégories ont été adaptés.
