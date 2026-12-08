# Outil de gestion « Les Brunants » — Lot 9d : demandes du 08/12/2026 (cotisations)

Mise à jour à installer **par-dessus le lot 9c**. Vos données ne sont pas touchées, et aucune réinitialisation n'est nécessaire.

Vos demandes du 08/12 :
- saisir le **règlement de la cotisation en même temps que la nouvelle fiche**, pour qu'il soit enregistré tout seul dans les recettes ;
- un **mode de paiement en liste**, avec **Virement** sélectionné par défaut ;
- une solution pour **renouveler rapidement l'adhésion de plusieurs membres** pour la nouvelle année.

Vos choix :
- un panneau à cocher pour le renouvellement ;
- un indicateur « réglées / total » et un mail de rappel ;
- le budget d'une cotisation payée d'avance sera décidé avec Maryse. En attendant, la recette est datée du jour du paiement ; un paramètre permet de changer de règle sans nouvelle mise à jour.

> **Moment de l'installation** : la formation du 9/12 suit le cahier d'exercices tel qu'il est (exercice 5 : la cotisation de la fiche ne crée pas de recette). Installer le lot 9d **après** la séance évite tout décalage. Si l'installation a lieu avant, l'exercice 1 crée la recette des cotisations (case « Cotisation réglée » cochée) : il suffit de la décocher pendant l'exercice 1 pour garder l'exercice 5 tel quel.

## 1. Installer (10 minutes)

1. Dans l'outil, cliquez sur **💾 Sauvegarder maintenant**.
2. Ouvrez `Assistant_mise_a_jour_Lot9d.html` et recopiez les **7 fichiers** : `Code.gs`, `Donnees.gs`, `Automatisations.gs`, `Index.html`, `Js_Adherents.html`, `Js_TableauDeBord.html`, `Styles.html`. Contrôlez chacun avec 🔎 Vérifier le collage.
3. 💾 **Enregistrez**, puis lancez **`setup`**. Le journal doit afficher :
   - « Contrôle des fichiers : 20 fichiers complets et à jour » ;
   - « Onglet « Recettes » : colonne(s) ajoutée(s) : Année de cotisation » ;
   - « Paramètres : 2 paramètre(s) ajouté(s) ».
4. **Déployer → Gérer les déploiements** → ✏️ → **Nouvelle version** → **Déployer**, puis `F5` dans l'outil. Le bas du menu de gauche affiche « **Lot 9d** — règlement de la cotisation à l'inscription, renouvellement groupé des adhésions ».

## 2. Ce qui change, et comment le vérifier

### Nouvelle fiche adhérent : la cotisation réglée en même temps
- [ ] **+ Nouvel adhérent** : sous la cotisation, un bloc vert « 💶 **Cotisation réglée** : créer la recette en même temps que la fiche », case **cochée**.
- [ ] Le bloc propose la date du jour, le **mode de paiement en liste** (Chèque, Virement, Carte bancaire, Espèces, Prélèvement) avec **Virement** sélectionné, et l'année de cotisation.
- [ ] L'aide suit le montant : « une recette de 15 € (la cotisation ci-dessus) est créée en 8.2 Adhésion ». Mettez 20 € dans la cotisation : l'aide affiche 20 €.
- [ ] Enregistrez : le message donne les deux numéros, par exemple « Adhérent ADH-0400 créé. Cotisation 2026 réglée : recette REC-2026-0210 (20 €, Virement) créée en 8.2 Adhésion. »
- [ ] Budget & Compta → Recettes : la ligne « Cotisation 2026 — NOM Prénom » est là, en 8.2 Adhésion, rattachée à l'adhérent. Elle se modifie ou se supprime comme une recette saisie à la main.
- [ ] Case **décochée** : la fiche est créée sans recette (la personne paiera plus tard).
- [ ] En **modification** d'une fiche existante, le bloc n'apparaît pas : le règlement se saisit par le renouvellement.
- [ ] Erreur de saisie (nom manquant, doublon…) : ni fiche ni recette ne sont créées. C'est tout ou rien.

### Indicateur « Cotisations réglées »
- [ ] Rubrique Adhérents, nouvelle carte dans les indicateurs : « 1 / 233 » (réglées / attendues), avec dessous le montant encaissé, le nombre à régler et les exonérés.
- [ ] Une cotisation compte comme réglée quand une recette **8.2 Adhésion** est rattachée à la fiche pour l'année. Les recettes de cotisation saisies à la main **sans adhérent** (une remise de chèques groupée, par exemple) ne comptent pas.

### Renouvellement des adhésions (rubrique Adhérents, sous les archives)
- [ ] Choisissez **2027** dans « Cotisation de l'année » : tous les adhérents sont « ⏳ À régler ».
- [ ] Cochez 3 personnes : elles passent en orange, et une barre affiche « 3 adhérent(s) coché(s) · cotisation 2027 · total 45 € », la date du jour et **Virement**.
- [ ] Sur une personne en couple : le bouton **+ conjoint** coche aussi le conjoint.
- [ ] Filtre « Sympathisants », puis **☑ Cocher les personnes affichées** : toute la sélection est cochée d'un clic.
- [ ] **Enregistrer les N renouvellement(s)** : une recette 8.2 par personne, en une fois. Les personnes passent en « ✅ Réglée », avec la date, le mode et le n° de recette.
- [ ] Recommencez avec une personne déjà à jour : elle est signalée (« déjà réglée ») et ignorée. Pas de double saisie.
- [ ] Une date dans le futur est refusée.

### Rappel par mail
- [ ] **✉️ Rappel par mail aux non réglés** : la fenêtre indique combien de personnes recevront le message (copie cachée) et combien n'ont pas d'e-mail. L'objet et le texte sont modifiables.
- [ ] Envoyez : en mode entraînement, un seul message part, à l'adresse de test.

### Tableau de bord
- [ ] Passé la date limite (31/03 par défaut), une alerte « ⏳ N cotisation(s) 2027 non réglée(s) après le 31/03/2027 » apparaît. **Voir** ouvre le renouvellement, filtré sur « À régler ».

### Administration → Paramètres (2 nouveaux)
- **Cotisation payée d'avance : recette dans le budget de l'année cotisée** (Non par défaut).
  - Non : la recette est datée du jour du paiement (une cotisation 2027 payée en décembre 2026 compte en 2026).
  - Oui : elle est datée du 1er janvier de l'année cotisée, et la date réelle est notée en commentaire.
  - **À décider avec Maryse.**
- **Date limite des cotisations (JJ/MM)** : 31/03 par défaut, utilisée par l'alerte du tableau de bord.

## 3. Bon à savoir
- Le montant enregistré est celui de la cotisation de la fiche. Pour une personne qui paie un autre montant, corrigez d'abord sa fiche (ou la recette ensuite, dans Budget & Compta).
- Une fiche à 0 € (lettre S à l'import) est « Exonérée » : elle n'est jamais à régler.
- Aujourd'hui, aucune cotisation 2026 n'est rattachée aux adhérents (les comptes sont encore ceux de l'entraînement) : l'indicateur affiche donc 0 réglée tant que les vraies cotisations ne sont pas saisies.

## 4. Pour la mémoire technique
- **Données** :
  - nouvelle colonne `anneeCotisation` (« Année de cotisation ») dans `Recettes`, tenue par l'outil (`serveur: true` : un formulaire ne l'efface pas) ;
  - paramètres `COTISATION_ANNEE_COTISEE` et `COTISATION_DATE_LIMITE`.
- **Serveur** (`Automatisations.gs`) :
  - `enregistrerAdherentEtCotisation(obj, reglement)` : fiche et recette sous un même verrou, tout ou rien ;
  - `renouvelerAdhesions(ids, annee, date, mode)` : écriture groupée par `ecrireImport_`, rapide même pour 200 personnes ;
  - `envoyerRappelCotisations(annee, sujet, texte)` ;
  - aides `categorieCotisation_`, `cotisationsReglees_`, `objetRecetteCotisation_`.
- **Règle « réglée »** : une recette de montant positif, rattachée à l'adhérent, avec `anneeCotisation` = l'année. À défaut de cette colonne : une recette en sous-catégorie 8.2, datée de l'année.
- **Interface** :
  - `Js_Adherents` : `cotisationsAnnee`, `adhInitReglement`, `adhReglementSaisi`, `adhRendreRenouvellement`, `adhRenEnregistrer`, `adhRenRappel` ;
  - `Js_TableauDeBord` : alerte 4 bis.
- **Tests** :
  - `test_serveur_lot9d.js` : 31 vérifications ;
  - `test_interface_lot9d.py` : 34 vérifications ;
  - tous les tests précédents ont été rejoués.
