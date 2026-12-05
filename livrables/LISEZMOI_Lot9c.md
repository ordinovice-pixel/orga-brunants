# Outil de gestion « Les Brunants » — Lot 9c : demandes du 05/12/2026 (rubrique Activités)

Mise à jour à installer **par-dessus le lot 9 et son correctif 9b**. Vos données ne sont pas touchées, et aucune réinitialisation n'est nécessaire.

Vos choix du 05/12 :
- coût budgété = budget prévu global ÷ places max ;
- sommes globales affichées pour les inscrits actuels **et** pour toutes les places (prévu) ;
- calcul automatique et verrouillé quand le budget et les places sont remplis ; saisie à la main sinon.

## 1. Installer (10 minutes)

1. Dans l'outil, cliquez sur **💾 Sauvegarder maintenant**.
2. Ouvrez `Assistant_mise_a_jour_Lot9c.html` et recopiez les **5 fichiers** : `Code.gs`, `Donnees.gs`, `Index.html`, `Js_Activites.html`, `Styles.html`. Contrôlez chacun avec 🔎 Vérifier le collage.
3. 💾 **Enregistrez**, puis lancez **`setup`**. Le journal doit afficher :
   - « Contrôle des fichiers : 20 fichiers complets et à jour » ;
   - « colonne « Coût réel pour l'association, par personne (€) » renommée « Coût budgété pour l'association, par personne (€) » ».
4. **Déployer → Gérer les déploiements** → ✏️ → **Nouvelle version** → **Déployer**, puis `F5` dans l'outil. Le bas du menu de gauche affiche « **Lot 9c** — coût budgété automatique, paiements groupés, suivi des sommes ».

## 2. Ce qui change, et comment le vérifier

### Saisie d'une nouvelle activité
- [ ] Le champ s'appelle « **Coût pour l'adhérent (montant à saisir, €)** ».
- [ ] « Coût réel pour l'association… » devient « **Coût budgété pour l'association, par personne (automatique, €)** ».
- [ ] Remplissez 20 places et un budget prévu global de 1 200 €. Le coût budgété affiche **60** (champ grisé) avec l'aide « Calculé : 1 200 € ÷ 20 place(s) ».
- [ ] Saisissez un coût pour l'adhérent de 40 €. La participation affiche **20 € · 33 %** et, dessous, « Pour 20 place(s) : 800 € payés par les adhérents / 400 € pour l'association ».
- [ ] Effacez le budget global : le coût budgété redevient saisissable à la main (activités sans budget global).
- [ ] La règle vaut aussi pour les activités existantes : dès que le budget global et les places sont remplis, le coût budgété se calcule à l'ouverture.

### Activité créée
- [ ] **Inscrire des membres** : les champs « Adhérent (actif) » et « Montant dû par personne », et le bouton « Inscrire », sont sur la même ligne.
- [ ] Carte « Coût adhérent · part asso / pers. » : deux lignes de sommes globales « adhérents / association ».
  - « Inscrits (N) » : calculée sur le montant dû de chacun (tarifs réduits compris).
  - « Prévu (20 places) » : calculée sur toutes les places.
- [ ] Nouvelle carte « **Payé par les adhérents · dépenses** ». Elle donne les recettes et les dépenses de l'activité, toutes années confondues, puis le solde et le pourcentage du budget prévu déjà dépensé.
- [ ] Activité à cheval sur deux années (par exemple reportée à l'an prochain après un premier paiement) : nouvelle carte « **Déjà réglé en 2026** ». Elle donne ce qui a été encaissé et dépensé l'année précédente, puis ce qui l'a été depuis.
- [ ] **☑ Cocher les paiements de plusieurs inscrits** (au-dessus du suivi des paiements) :
  1. cochez les échéances de plusieurs personnes : elles sont surlignées en orange, rien n'est encore enregistré ;
  2. une barre récapitule le tout (« 3 échéance(s) cochée(s) pour 3 inscrit(s) · total 60 € »), avec la date et le mode (Virement par défaut) ;
  3. cliquez sur **Enregistrer les 3 paiement(s)** : une recette par échéance, en un seul enregistrement.

  « Annuler » quitte sans rien enregistrer. Hors de ce mode, cocher une case fonctionne comme avant (fenêtre de paiement d'une personne).

## 3. Pour la mémoire technique
- **Calcul côté serveur** : `calculerChamps_` calcule `coutReelParPersonne` = round(budgetPrevu ÷ maxParticipants, 2) quand les deux sont renseignés, à l'écriture comme à la lecture. La colonne est renommée (ancien titre reconnu) ; la clé technique ne change pas.
- **Interface** : `actMajParticipation`, `actCarteCouts`, `actCartesSommes`, `actSommes`, et pour la saisie groupée `actModeGroupe`, `actMajBarreGroupe`, `actEnregistrerGroupe`. La saisie groupée réutilise `payerEcheances` (lot 9).
- **Tests** :
  - `test_serveur_lot9c.js` : 7 vérifications ;
  - `test_interface_lot9c.py` : 28 vérifications ;
  - tous les tests précédents ont été rejoués.
