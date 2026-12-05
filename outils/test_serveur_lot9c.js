/**
 * test_serveur_lot9c.js — demandes du 05/12/2026 : coût budgété pour l'association par personne,
 * calculé (budget prévu global ÷ places max) et participation qui en découle.
 * Lancement : node outils/test_serveur_lot9c.js
 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ICI = path.join(__dirname, '..', 'apps_script');
const c = vm.createContext({ console: { log() {}, warn() {}, error: console.error }, Buffer });
vm.runInContext(fs.readFileSync(path.join(__dirname, 'faux_gas.js'), 'utf8'), c);
vm.runInContext('FauxGAS.installer(globalThis)', c);
['Donnees.gs', 'Code.gs', 'DonneesFictives.gs', 'Automatisations.gs', 'Import.gs'].forEach(f => vm.runInContext(fs.readFileSync(path.join(ICI, f), 'utf8'), c, { filename: f }));
let ok = 0, ko = 0;
const verif = (x, l) => { if (x) { ok++; console.info('  ✔ ' + l); } else { ko++; console.info('  ✘ ' + l); } };
const appel = (fn, ...args) => JSON.parse(JSON.stringify(c[fn](...JSON.parse(JSON.stringify(args)))));
vm.runInContext('setup()', c);
const act = (d, id) => d.tables.Activites.find(a => a.id === id);
const base = { categorie: '2. Sorties et spectacles', sousCategorie: '2.2 Visites et découvertes 1 journée', dateDebut: '2027-03-20', statut: 'En préparation', notification: false };

console.log('\n1. Coût budgété pour l\'association par personne');
const entetes = Array.from(vm.runInContext("(function(){ var f = classeur_().getSheetByName('Activites'); return f.getRange(1, 1, 1, f.getLastColumn()).getValues()[0]; })()", c));
verif(entetes.includes('Coût budgété pour l\'association, par personne (€)') && !entetes.some(t => /Coût réel pour l'association/.test(t)), 'colonne renommée « Coût budgété pour l\'association, par personne (€) » (ancien titre reconnu)');
let r = appel('enregistrerActivite', Object.assign({}, base, { nom: 'Exemple 05/12', budgetPrevu: 1200, maxParticipants: 20, prixParPersonne: 40 }));
let a = act(r.donnees, r.id);
verif(a.coutReelParPersonne === 60 && a.participationEuro === 20 && a.participationPct === 33, 'budget 1 200 € ÷ 20 places = 60 €/pers. ; coût adhérent 40 € → participation 20 € (33 %)');
r = appel('enregistrerActivite', Object.assign({}, a, { maxParticipants: 30, coutReelParPersonne: 999 }));
a = act(r.donnees, r.id);
verif(a.coutReelParPersonne === 40 && a.participationEuro === 0, 'places passées à 30 : recalculé (40 €/pers.), la valeur tapée à la main est ignorée');
r = appel('enregistrerActivite', Object.assign({}, base, { nom: 'Sans budget global', budgetPrevu: '', maxParticipants: 25, prixParPersonne: 30, coutReelParPersonne: 55 }));
a = act(r.donnees, r.id);
verif(a.coutReelParPersonne === 55 && a.participationEuro === 25, 'sans budget global : le coût saisi à la main est gardé (55 €), participation 25 €');
r = appel('enregistrerActivite', Object.assign({}, base, { nom: 'Sans places', budgetPrevu: 900, maxParticipants: '', prixParPersonne: 30, coutReelParPersonne: 45 }));
a = act(r.donnees, r.id);
verif(a.coutReelParPersonne === 45, 'sans nombre de places : pas de calcul, valeur saisie gardée');
r = appel('enregistrerActivite', Object.assign({}, base, { nom: 'Arrondi', budgetPrevu: 1000, maxParticipants: 3, prixParPersonne: 100 }));
verif(act(r.donnees, r.id).coutReelParPersonne === 333.33, 'arrondi au centime (1 000 ÷ 3 = 333,33 €)');
// modification à la main dans le classeur : la règle s'applique aussi à la lecture
vm.runInContext("(function(){ var f = classeur_().getSheetByName('Activites'); var v = f.getDataRange().getValues(); var cc = carteColonnes_(v[0], SCHEMA.Activites);" +
  " for (var i = 1; i < v.length; i++) if (v[i][cc.nom] === 'Exemple 05/12') f.getRange(i + 1, cc.budgetPrevu + 1).setValue(1500); })()", c);
const d = appel('chargerTout');
a = d.tables.Activites.find(x => x.nom === 'Exemple 05/12');
verif(a.coutReelParPersonne === 50 && a.participationEuro === 10 && d.avertissements.length === 0, 'budget modifié dans le classeur (1 500 €) : 50 €/pers. et participation 10 € recalculés à la lecture');

console.log('\n' + ok + ' vérification(s) réussie(s), ' + ko + ' échec(s).');
process.exit(ko ? 1 : 0);
