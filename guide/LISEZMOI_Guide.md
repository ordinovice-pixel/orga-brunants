# Guide d'utilisation de l'outil « Les Brunants » — version opérationnelle (lot 12)

`Guide_utilisation_Brunants.html` est un fichier **autonome** (images, styles et script intégrés, environ 3 Mo). Il s'ouvre dans n'importe quel navigateur, même sans connexion internet, sur ordinateur comme sur téléphone, et s'imprime proprement (une rubrique par page).

## Contenu

- **Accueil** : recherche libre, « Je veux… » (tâches courantes), index par rubrique construit automatiquement.
- **Les bases** : écran, année, zones, listes, formulaires, messages, numéros, Actualiser, Sauvegarder, version opérationnelle (données réelles, mode entraînement).
- **Une partie par rubrique** : Tableau de bord, Adhérents, Budget & Compta, Activités, Prestataires, Calendrier, rubriques à venir, Administration (partie bureau seulement).
  - Chaque partie reprend les zones de l'outil : **Indicateurs** (bleu), **Saisie** (vert), **Listes** (jaune), puis **Tutos** (orange).
- **21 tutos illustrés**, dont les 10 exercices de la Prise en main (lot 8 : programmer une annonce, reporter une activité ; lot 9 : vérifier le mail avant l'envoi, clôturer une activité ; tutos « inscrire » et « payer » refaits pour l'inscription par liste et le paiement de plusieurs échéances).
- **Lot 9** : notes internes, dossier de l'activité, fiche d'inscription portrait et envoi à l'organisateur, point des paiements, clôture, historique, verrou sur l'échéancier, report visible dans les deux années, messages et sablier, formulaire adhérent (xxxxxx, tout par mail), vrais prestataires (import du fichier « Coordonnées Prestataires »).
- **Lot 9c (05/12)** : coût budgété calculé tout seul (budget ÷ places), totaux adhérents / association, carte « Payé par les adhérents · dépenses », carte « Déjà réglé l'année précédente », cases de paiement de plusieurs inscrits à cocher avant d'enregistrer.
- **Lot 9d (08/12)** : bloc « Cotisation réglée » de la fiche adhérent, panneau et tuto « Renouvellement des adhésions », indicateur « Cotisations réglées », alerte des cotisations non réglées.
- **Lot 10 (réunion du 09/12)** : fiche « Diffusion des plaquettes d'activité » (synthèse de Patrice), fiche d'inscription envoyée avec l'annonce et remplacée à chaque génération, image de la plaquette dans le mail, relance arrêtée quand c'est complet, exports Excel et PDF sur toutes les listes, « Solde en cours », recettes prévues et second solde, 8.4 Placements et intérêts, mobil-home (premières semaines payées, couple de titulaires), cotisation offerte, aide « Copier le lien » du justificatif.
- **Lot 11 (21/12, le Maillon)** : bloc « Comment souhaite recevoir le Maillon » de la fiche, fiches « Envoyer le Maillon par mail » et « Maillon papier — listing pour le publipostage », tutos « Envoyer le Maillon par mail » et « Sortir la liste du Maillon papier », 3 captures ; fiche explicative « Le Maillon : comment ça marche » (qui reçoit quoi, ce qui se passe quand Patrice l'envoie, copie dans le dossier Maillon du Drive, envoi par groupe Google ou par lots, questions fréquentes) et 3 termes du glossaire (envoi par lots, dossier Maillon, liste de diffusion complétée).
- **Lot 12 (27/12, mise en service)** : accueil et pied de page « Version opérationnelle » ; fiche des bases « Version opérationnelle : des données réelles » (remplace « Le mode entraînement ») ; fiche Administration « La mise en service et le retour en arrière » (ce qui a été retiré et gardé, journal remis à zéro, deux sauvegardes permanentes, comment revenir en arrière) ; terme « Mise en service » ; 89 captures reprises (version « Lot 12 »).
- **Correctif du 28/12** : depuis le lot 11, une balise `</div>` en trop dans `rub_2_adh.html` faisait sortir toutes les rubriques suivantes (Budget & Compta, Activités, Prestataires, Calendrier, Administration, Glossaire) de la zone d'affichage. Activités s'ouvrait sur une page vide. C'est corrigé. `construire_guide.py` refuse désormais de construire si les balises d'un fichier source ne sont pas équilibrées. `verifier_guide.py` ouvre chaque rubrique du menu et vérifie qu'elle s'affiche (11/11).
- **Relecture du 28/12** (lots 11 et 12) :
  - nouvelle fiche « Prévenir les adhérents qu'il faut renouveler » : rien n'est automatique, Maillon pour l'annonce à tous, rappel pour les retardataires, limite de Gmail ;
  - liens « Je veux… » ajoutés ;
  - mises en garde dans les tutos qui créent des lignes (dépense, activité d'essai) : c'est la vraie base ;
  - « Par Papier » coché par Guy selon les demandes ;
  - dates de la mise en service écrites « fin décembre 2026 ».
- **Glossaire** de 52 termes.
- **89 captures**, toutes prises avec les **données fictives** de l'aperçu local (DEC-062).

## Lien direct vers un endroit du guide (futur bouton « ? »)

Chaque élément a une ancre stable, par exemple :

- `Guide_utilisation_Brunants.html#adh-liste` (liste des adhérents) ;
- `#act-suivi` (suivi des paiements) ;
- `#bud-solde` (solde budget) ;
- `#tuto-rembourser` (rembourser une échéance).

La page expose aussi `window.GuideBrunants.aller(id)` et `window.GuideBrunants.chercher(texte)`.

## Régénérer le guide après un nouveau lot

Depuis le dossier `guide/` :

```bash
# 1. Bibliothèques des graphiques (une seule fois)
npm pack chart.js@4.4.1 chartjs-plugin-datalabels@2.2.0 xlsx@0.18.5
mkdir -p npm/cj npm/dl npm/xl
tar xzf chart.js-4.4.1.tgz -C npm/cj
tar xzf chartjs-plugin-datalabels-2.2.0.tgz -C npm/dl
tar xzf xlsx-0.18.5.tgz -C npm/xl   # lot 9 : capture de l'import des prestataires

# 2. Captures (aperçu local du nouveau lot, données fictives)
python3 outils/captures_guide.py ../Apercu_local_Brunants.html npm captures

# 3. Assemblage en un seul fichier, avec contrôle des liens et des ancres
python3 outils/construire_guide.py . ../apps_script/Logo.html Guide_utilisation_Brunants.html

# 4. Vérification : erreurs, 18 recherches types, ancres, affichage téléphone
python3 outils/verifier_guide.py Guide_utilisation_Brunants.html verif
```

Les textes sont dans `source/` : `guide_source.html` (accueil, bases, styles), un fichier `rub_*.html` par rubrique, `guide.js` (navigation, index, recherche et synonymes). Une nouvelle fiche (`class="fiche"` avec un `id`) est automatiquement ajoutée à l'index et à la recherche.
