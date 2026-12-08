/**
 * test_serveur_lot9d.js — demandes du 08/12/2026 : règlement de la cotisation à la création d'une fiche,
 * renouvellement groupé des adhésions, rappel par mail.
 * Lancement : node outils/test_serveur_lot9d.js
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
const erreur = (fn, ...args) => { try { appel(fn, ...args); return ''; } catch (e) { return String(e.message || e); } };
vm.runInContext('setup()', c);
const auj = vm.runInContext('aujourdhuiIso_(contexte_(classeur_()))', c);
const an = Number(auj.slice(0, 4));
const rec = (d, id) => d.tables.Recettes.find(r => r.id === id);
const recettesDe = (d, adh) => d.tables.Recettes.filter(r => r.adherentId === adh);

console.log('\n1. Structure');
const entetes = Array.from(vm.runInContext("(function(){ var f = classeur_().getSheetByName('Recettes'); return f.getRange(1, 1, 1, f.getLastColumn()).getValues()[0]; })()", c));
verif(entetes.includes('Année de cotisation'), 'colonne « Année de cotisation » ajoutée à l\'onglet Recettes par setup');
let d = appel('chargerTout');
verif(d.parametres.COTISATION_ANNEE_COTISEE === false && d.parametres.COTISATION_DATE_LIMITE === '31/03', 'paramètres créés : budget de l\'année du paiement (Non), date limite 31/03');

console.log('\n2. Nouvelle fiche avec règlement');
const fiche = { civilite: 'Mme', sexe: 'F', nom: 'Cotisante', prenom: 'Claire', type: 'Titulaire', dateInscription: auj, cotisation: 20, codePostal: '91160', ville: 'Saulx' };
let r = appel('enregistrerAdherentEtCotisation', fiche, { annee: an, date: auj, mode: 'Virement' });
const idClaire = r.id;
let rs = recettesDe(r.donnees, idClaire);
verif(/^ADH-\d{4}$/.test(idClaire) && rs.length === 1, 'fiche créée et une recette rattachée à l\'adhérente');
const r1 = rs[0];
verif(r1.montant === 20 && /^8\./.test(r1.categorie) && /^8\.2/.test(r1.sousCategorie) && r1.anneeCotisation === an && r1.modePaiement === 'Virement' && r1.date === auj,
  'recette : 20 € (la cotisation de la fiche), 8.2 Adhésion, année ' + an + ', Virement, datée du jour');
verif(r1.libelle === 'Cotisation ' + an + ' — COTISANTE Claire' && r1.origine === 'Saisie manuelle' && r1.budgete === 'Budgété', 'libellé « Cotisation ' + an + ' — COTISANTE Claire », saisie manuelle (modifiable dans Budget & Compta), budgétée');
verif(/créé/.test(r.message) && r.message.indexOf(r1.id) >= 0, 'message : fiche créée + numéro de la recette');
verif(/futur/.test(erreur('enregistrerAdherentEtCotisation', Object.assign({}, fiche, { prenom: 'Futur' }), { annee: an, date: (an + 1) + '-06-01', mode: 'Chèque' })), 'date de règlement dans le futur refusée');
verif(/0 €/.test(erreur('enregistrerAdherentEtCotisation', Object.assign({}, fiche, { prenom: 'Zéro', cotisation: 0 }), { annee: an, date: auj })), 'cotisation à 0 € : refus avec conseil de décocher');
d = appel('chargerTout');
verif(!d.tables.Adherents.some(a => a.prenom === 'Zéro' || a.prenom === 'Futur'), 'refus = aucune fiche créée (tout ou rien)');
verif(/fiche existante/.test(erreur('enregistrerAdherentEtCotisation', Object.assign({}, fiche, { id: idClaire }), { annee: an, date: auj })), 'fiche existante : renvoi vers le renouvellement');
const nbAvant = d.tables.Adherents.length;
r = appel('enregistrer', 'Adherents', Object.assign({}, fiche, { prenom: 'Sans', cotisation: 15 }));
verif(appel('chargerTout').tables.Adherents.length === nbAvant + 1 && !recettesDe(appel('chargerTout'), r.id).length, 'case décochée (enregistrement simple) : fiche sans recette');
const idSans = r.id;
// la recette garde son année quand Maryse la modifie dans Budget & Compta
let mod = Object.assign({}, rec(appel('chargerTout'), r1.id), { libelle: 'Cotisation Claire (modifiée)' });
delete mod.anneeCotisation;
r = appel('enregistrer', 'Recettes', mod);
verif(rec(r.donnees, r1.id).anneeCotisation === an && rec(r.donnees, r1.id).libelle === 'Cotisation Claire (modifiée)', 'modifiée dans Budget & Compta : l\'année de cotisation est conservée');

console.log('\n3. Renouvellement groupé');
d = appel('chargerTout');
const actifs = d.tables.Adherents.filter(a => !a.desinscrit && !a.deces && Number(a.cotisation) > 0 && a.id !== idClaire);
const choix = actifs.slice(0, 40).map(a => a.id);
const total = actifs.slice(0, 40).reduce((s, a) => s + Number(a.cotisation), 0);
const nbRec = d.tables.Recettes.length;
r = appel('renouvelerAdhesions', choix.concat([idClaire]), an + 1, auj, 'Chèque');
d = r.donnees;
const nouvelles = d.tables.Recettes.filter(x => x.anneeCotisation === an + 1);
verif(nouvelles.length === 41 && d.tables.Recettes.length === nbRec + 41, '41 adhésions ' + (an + 1) + ' renouvelées en une fois (40 + Claire)');
verif(new Set(nouvelles.map(x => x.id)).size === 41 && nouvelles.every(x => x.id.startsWith('REC-' + an + '-')), 'numéros REC-' + an + '-… tous différents (date du paiement)');
verif(nouvelles.every(x => x.modePaiement === 'Chèque' && x.date === auj && /^8\.2/.test(x.sousCategorie)), 'toutes en 8.2, Chèque, datées du jour (budget de l\'année du paiement)');
verif(Math.round((nouvelles.reduce((s, x) => s + x.montant, 0) - 20 - total) * 100) === 0, 'montants = cotisations des fiches (total ' + (total + 20) + ' €)');
verif(/41 adhésion\(s\)/.test(r.message), 'message : « 41 adhésion(s) … renouvelée(s) »');
r = appel('renouvelerAdhesions', [choix[0], idSans], an + 1, auj, 'Virement');
verif(/déjà réglée/.test(r.message) && r.donnees.tables.Recettes.filter(x => x.adherentId === idSans && x.anneeCotisation === an + 1).length === 1, 'déjà à jour : ignoré et signalé, les autres sont enregistrés');
verif(/Aucune adhésion/.test(erreur('renouvelerAdhesions', [choix[0]], an + 1, auj, 'Virement')), 'que des personnes déjà à jour : refus, aucune recette');
const zero = d.tables.Adherents.find(a => Number(a.cotisation) === 0 && !a.desinscrit && !a.deces);
if (zero) verif(/0 €/.test(erreur('renouvelerAdhesions', [zero.id], an + 1, auj, 'Virement')), 'cotisation à 0 € (exonéré) : ignorée');
const archive = d.tables.Adherents.find(a => a.desinscrit || a.deces);
verif(/archives/.test(erreur('renouvelerAdhesions', [archive.id], an + 1, auj, 'Virement')), 'fiche aux archives : ignorée');
verif(/futur/.test(erreur('renouvelerAdhesions', [idSans], an, (an + 1) + '-02-01', 'Virement')), 'date dans le futur refusée');
verif(/invalide/.test(erreur('renouvelerAdhesions', [idSans], 'abc', auj, 'Virement')), 'année invalide refusée');

console.log('\n4. Paramètre « budget de l\'année cotisée »');
appel('enregistrerParametres', { COTISATION_ANNEE_COTISEE: true });
r = appel('enregistrerAdherentEtCotisation', Object.assign({}, fiche, { prenom: 'Avance' }), { annee: an + 1, date: auj, mode: 'Virement' });
let ra = recettesDe(r.donnees, r.id)[0];
verif(ra.date === (an + 1) + '-01-01' && ra.anneeCotisation === an + 1 && /payée d'avance/.test(ra.commentaire), 'Oui : recette datée du 01/01/' + (an + 1) + ', date réelle en commentaire');
r = appel('enregistrerAdherentEtCotisation', Object.assign({}, fiche, { prenom: 'Courante' }), { annee: an, date: auj, mode: 'Virement' });
verif(recettesDe(r.donnees, r.id)[0].date === auj, 'cotisation de l\'année en cours : date réelle gardée');
appel('enregistrerParametres', { COTISATION_ANNEE_COTISEE: false });
verif(/JJ\/MM/.test(erreur('enregistrerParametres', { COTISATION_DATE_LIMITE: '31-03' })), 'date limite mal écrite refusée');
appel('enregistrerParametres', { COTISATION_DATE_LIMITE: '1/4' });
verif(appel('chargerTout').parametres.COTISATION_DATE_LIMITE === '01/04', 'date limite normalisée (1/4 → 01/04)');

console.log('\n5. Rappel par mail');
vm.runInContext("FauxGAS.mails.length = 0", c);
appel('enregistrerParametres', { EMAIL_TEST: 'test@exemple.fr' });
r = appel('envoyerRappelCotisations', an + 1, 'Cotisation ' + (an + 1), 'Bonjour,\nVotre cotisation n\'est pas réglée.');
const mails = JSON.parse(JSON.stringify(vm.runInContext('FauxGAS.mails', c)));
verif(mails.length === 1 && mails[0].to === 'test@exemple.fr' && /\[ENTRAÎNEMENT\] Cotisation/.test(mails[0].subject), 'mode entraînement : un seul message, vers l\'adresse de test');
d = appel('chargerTout');
const reglees = new Set(d.tables.Recettes.filter(x => x.anneeCotisation === an + 1).map(x => x.adherentId));
const attendus = d.tables.Adherents.filter(a => !a.desinscrit && !a.deces && Number(a.cotisation) > 0 && !reglees.has(a.id) && a.email && !a.neRienEnvoyer).map(a => a.email);
const nbMail = (r.message.match(/au lieu de (\d+)/) || [])[1];
verif(Number(nbMail) === new Set(attendus).size, 'destinataires : actifs avec e-mail, cotisation ' + (an + 1) + ' non réglée (' + nbMail + ')');
verif(!attendus.includes(d.tables.Adherents.find(a => a.id === choix[0]).email) || !d.tables.Adherents.find(a => a.id === choix[0]).email, 'une personne à jour ne reçoit pas le rappel');
verif(/Votre cotisation/.test(mails[0].htmlBody) && /<br>/.test(mails[0].htmlBody), 'corps : le texte saisi, retours à la ligne gardés');
verif(/vide/.test(erreur('envoyerRappelCotisations', an + 1, 'x', '  ')), 'texte vide refusé');

console.log(`\n${ok} vérification(s) réussie(s), ${ko} échec(s).`);
process.exit(ko ? 1 : 0);
