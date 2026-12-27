/**
 * test_serveur_lot12.js — Lot 12 (mise en service, 27/12/2026) :
 * simulation sans modification, refus sans vrais adhérents, retrait des données de test
 * en gardant à l'identique adhérents, prestataires, catégories et paramètres (mode entraînement inchangé),
 * journal remis à zéro, deux sauvegardes permanentes (jamais purgées), une seule mise en service,
 * plus aucune donnée d'entraînement rechargée (setup, réinitialisation), fonctions toujours opérationnelles,
 * restauration de l'état de départ. Données : fictives.
 * Lancement : node outils/test_serveur_lot12.js
 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ICI = path.join(__dirname, '..', 'apps_script');
const c = vm.createContext({ console: { log() {}, warn() {}, error: console.error }, Buffer });
vm.runInContext(fs.readFileSync(path.join(__dirname, 'faux_gas.js'), 'utf8'), c);
vm.runInContext('FauxGAS.installer(globalThis)', c);
['Donnees.gs', 'Code.gs', 'DonneesFictives.gs', 'Automatisations.gs', 'Import.gs'].forEach(f =>
  vm.runInContext(fs.readFileSync(path.join(ICI, f), 'utf8'), c, { filename: f }));
let ok = 0, ko = 0;
const verif = (x, l) => { if (x) { ok++; console.info('  ✔ ' + l); } else { ko++; console.info('  ✘ ' + l); } };
const G = (e) => vm.runInContext(e, c);
const appel = (fn, ...args) => JSON.parse(JSON.stringify(c[fn](...JSON.parse(JSON.stringify(args)))));
const erreur = (fn, ...args) => { try { appel(fn, ...args); return ''; } catch (e) { return String(e.message || e); } };
const onglet = (n) => JSON.stringify(G("classeur_().getSheetByName('" + n + "').getDataRange().getValues()"));
const nbLignes = (n) => G("(function(){ var l = lignesOnglet_(classeur_(), '" + n + "'); return l ? l.lignes.length : 0; })()");
const VIDEES = ['Activites', 'Inscriptions', 'Echeances', 'Recettes', 'Depenses', 'Budgets', 'MobilHome', 'Maillons'];
const etat = () => VIDEES.map(t => t + '=' + nbLignes(t)).join(',');

G('setup()');
let d = appel('chargerTout');
const auj = d.aujourdhui;

console.log('\n1. Version et refus sans vrais adhérents');
verif(/^Lot 12 — version opérationnelle/.test(d.version), 'version : ' + d.version);
const avant0 = etat();
verif(VIDEES.filter(t => t !== 'Maillons').every(t => nbLignes(t) > 0), 'jeu d\'entraînement chargé : ' + avant0);
let sim = G('verifierMiseEnService()');
verif(/SIMULATION/.test(sim) && /ne sont pas les vrais adhérents/.test(sim) && etat() === avant0, 'simulation : bloquée sans vrais adhérents, rien modifié');
verif(/rien n'a été modifié/.test(erreur('miseEnService')) && etat() === avant0 && !G("PropertiesService.getScriptProperties().getProperty('MISE_EN_SERVICE')"),
  'mise en service refusée sans vrais adhérents, rien modifié');

console.log('\n2. Vrais adhérents et vrais prestataires (simulés)');
G(`(function(){
  var ss = classeur_(), f = ss.getSheetByName('Adherents'), v = f.getDataRange().getValues();
  var carte = carteColonnes_(v[0], SCHEMA.Adherents);
  for (var i = 2; i < v.length; i++) { if (v[i][carte.email]) v[i][carte.email] = String(v[i][carte.email]).replace(/@example\\.(com|net|org)$/, '@brunants-essai.fr'); v[i][carte.email2] = ''; }
  f.getRange(1, 1, v.length, v[0].length).setValues(v);
  PropertiesService.getScriptProperties().setProperty('ADHERENTS_REELS', JSON.stringify({ date: '2026-10-22' }));
  var p = ss.getSheetByName('Prestataires'), w = p.getDataRange().getValues(), cp = carteColonnes_(w[0], SCHEMA.Prestataires);
  for (var j = 1; j < w.length; j++) if (w[j][cp.id] !== ID_PRESTATAIRE_AUTRE) w[j][cp.raisonSociale] = 'Vrai prestataire ' + j;
  p.getRange(1, 1, w.length, w[0].length).setValues(w);
  PropertiesService.getScriptProperties().setProperty('PRESTATAIRES_REELS', JSON.stringify({ date: '2026-12-05' }));
})()`);
// un Maillon d'essai, pour vérifier qu'il part aussi
appel('enregistrerMaillon', { titre: 'Maillon d\'essai', objet: 'Essai', texte: 'Bonjour' });
d = appel('chargerTout');
const nbAdh = d.tables.Adherents.length, nbPres = d.tables.Prestataires.length;
const avant = { Adherents: onglet('Adherents'), Prestataires: onglet('Prestataires'), Categories: onglet('Categories'), Parametres: onglet('Parametres') };
const avant1 = etat();
verif(nbLignes('Maillons') === 1 && G("classeur_().getSheetByName('Journal').getLastRow()") > 3, 'données de test présentes : ' + avant1);

console.log('\n3. Simulation');
sim = G('verifierMiseEnService()');
verif(/SIMULATION/.test(sim) && /Tout est prêt/.test(sim) && /Adherents \(\d+ ligne/.test(sim) && /Activites \(\d+\)/.test(sim), 'compte rendu : conservé / à retirer / tout est prêt');
verif(/1 adhérent\(s\) n'ont qu'une adresse fictive/.test(sim), 'signale l\'adhérent resté en adresse example.com (sans le supprimer)');
verif(etat() === avant1 && onglet('Adherents') === avant.Adherents && onglet('Parametres') === avant.Parametres, 'la simulation ne modifie rien');

console.log('\n4. Mise en service');
const msg = G('miseEnService()');
verif(/Mise en service terminée/.test(msg) && /toujours Oui/.test(msg), 'message de fin ; mode entraînement signalé « toujours Oui »');
verif(VIDEES.every(t => nbLignes(t) === 0), 'données de test retirées : ' + etat());
verif(onglet('Adherents') === avant.Adherents, 'fichier des adhérents strictement identique (' + nbAdh + ' fiches, toutes colonnes)');
verif(onglet('Prestataires') === avant.Prestataires, 'liste des prestataires strictement identique (' + nbPres + ', « Autre » compris)');
verif(onglet('Categories') === avant.Categories, 'catégories du bureau identiques');
verif(onglet('Parametres') === avant.Parametres && appel('chargerTout').parametres.MODE_ENTRAINEMENT === true, 'paramètres identiques, mode entraînement inchangé (Oui)');
const journal = JSON.parse(onglet('Journal')).slice(1).filter(l => l.some(x => x !== ''));
verif(journal.length === 2 && journal[0][2] === 'Mise en service' && /Version opérationnelle/.test(journal[0][5]) && journal[1][2] === 'Sauvegarde', 'journal remis à zéro : « Mise en service » puis la sauvegarde de départ');
const info = JSON.parse(G("PropertiesService.getScriptProperties().getProperty('MISE_EN_SERVICE')"));
let sv = appel('listerSauvegardes').sauvegardes.map(s => s.nom);
verif(/_FIN_DES_TESTS$/.test(info.sauvegardeTest) && /_MISE_EN_SERVICE$/.test(info.sauvegardeDepart) && sv.includes(info.sauvegardeTest) && sv.includes(info.sauvegardeDepart),
  'deux sauvegardes : ' + info.sauvegardeTest + ' et ' + info.sauvegardeDepart);
d = appel('chargerTout');
verif(d.avertissements.length === 0, 'aucun avertissement après la mise en service');
verif(/déjà été faite/.test(erreur('miseEnService')) && /déjà été faite/.test(G('verifierMiseEnService()')), 'une seule mise en service');

console.log('\n5. Plus jamais de données d\'entraînement');
const rap = G('setup(); Logger.log.dernier || ""') || '';
verif(VIDEES.every(t => nbLignes(t) === 0) && onglet('Adherents') === avant.Adherents, 'setup relancé : onglets vides restés vides, adhérents identiques');
const re = erreur('reinitialiserDonnees');
verif(/en service depuis le/.test(re) && /MISE_EN_SERVICE/.test(re) && VIDEES.every(t => nbLignes(t) === 0) && onglet('Adherents') === avant.Adherents,
  'réinitialisation refusée (même en mode entraînement), rien effacé');

console.log('\n6. Sauvegardes permanentes jamais purgées');
appel('enregistrerParametres', { NB_SAUVEGARDES: 2 });
for (let i = 0; i < 4; i++) appel('sauvegarderMaintenant');
sv = appel('listerSauvegardes').sauvegardes.map(s => s.nom);
verif(sv.includes(info.sauvegardeTest) && sv.includes(info.sauvegardeDepart) && sv.length === 4, 'rotation à 2 : les 2 sauvegardes permanentes restent (' + sv.length + ' au total)');
appel('enregistrerParametres', { NB_SAUVEGARDES: 24 });

console.log('\n7. Fonctions opérationnelles sur une base vierge');
d = appel('chargerTout');
const adh = d.tables.Adherents.find(a => a.type === 'Titulaire' && !a.desinscrit && !a.deces && a.email);
const cat = (type, re) => d.tables.Categories.find(x => re.test(x.sousCategorie) && (type ? x.type === type : true));
G('FauxGAS.mails = []');
let r = appel('enregistrerActivite', { nom: 'Galette 2027', categorie: '2. Sorties et spectacles', sousCategorie: '2.2 Visites et découvertes 1 journée', dateDebut: '2027-01-17',
  maxParticipants: 40, coutReelParPersonne: 20, prixParPersonne: 12, nbEcheances: 1, notification: true, statut: 'Ouvert aux inscriptions', organisateur: adh.id, descriptif: 'Galette des rois.' });
verif(/^ACT-2027-001$/.test(r.id), 'nouvelle activité : ' + r.id + ' (numérotation repartie de 1)');
const mm = G('FauxGAS.mails');
verif(mm.length === 2 && mm.every(m => m.to === r.donnees.parametres.EMAIL_TEST && /ENTRAÎNEMENT/.test(m.subject)), 'annonce et fiche à l\'organisateur : mode entraînement, e-mails uniquement vers l\'adresse de test');
const idAct = r.id;
r = appel('inscrireActivite', idAct, adh.id, '');
verif(/inscrit/i.test(r.message) && appel('chargerTout').tables.Echeances.length === 1, 'inscription d\'un vrai adhérent avec son échéance');
const c82 = d.tables.Categories.find(x => /^8\.2/.test(x.sousCategorie));
r = appel('enregistrer', 'Recettes', { date: '2027-01-05', libelle: 'Cotisation 2027', montant: 15, categorie: c82.categorie, sousCategorie: c82.sousCategorie, adherentId: adh.id, modePaiement: 'Chèque' });
verif(/^REC-2027-0001$/.test(r.id), 'recette : ' + r.id);
const cDep = d.tables.Categories.find(x => x.type !== 'Recette' && !/^8\./.test(x.sousCategorie));
r = appel('enregistrer', 'Depenses', { date: '2027-01-06', libelle: 'Achat', montant: 30, categorie: cDep.categorie, sousCategorie: cDep.sousCategorie, prestataireId: G('ID_PRESTATAIRE_AUTRE'), modePaiement: 'Virement' });
verif(/^DEP-2027-0001$/.test(r.id), 'dépense : ' + r.id);
d = appel('chargerTout');
verif(d.avertissements.length === 0 && d.tables.Activites.length === 1 && d.tables.Inscriptions.length === 1, 'aucun avertissement après les saisies');

console.log('\n8. Retour à l\'état de départ');
const sDep = appel('listerSauvegardes').sauvegardes.find(s => s.nom === info.sauvegardeDepart);
r = appel('restaurerSauvegarde', sDep.id);
verif(/Restauration terminée/.test(r.message) && VIDEES.every(t => nbLignes(t) === 0) && onglet('Adherents') === avant.Adherents, 'restauration de « ' + info.sauvegardeDepart + ' » : base vierge, adhérents identiques');
const sTest = appel('listerSauvegardes').sauvegardes.find(s => s.nom === info.sauvegardeTest);
verif(appel('verifierSauvegarde', sTest.id).tables.find(t => t.table === 'Activites').sauvegarde > 0, 'la sauvegarde « fin des tests » contient bien les données de test');

console.log('\n' + ok + ' réussi(s), ' + ko + ' échec(s)');
process.exit(ko ? 1 : 0);
