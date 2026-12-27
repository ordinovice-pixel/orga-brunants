/**
 * test_serveur_lot11.js — Lot 11 (le Maillon, 21/12/2026) :
 * fiche adhérent « Par Mail / Par Papier / Rien envoyer », mise à jour d'un classeur du lot 10
 * (« Par Mail » pour tous, « Par Papier » gardé), dossier Drive Maillon sans doublon, envoi du Maillon
 * par mail (test, liste de diffusion, lots dans la limite du quota, reprise, programmation, arrêt),
 * sauvegardes d'avant le lot 11 toujours restaurables. Données : fictives.
 * Lancement : node outils/test_serveur_lot11.js
 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ICI = path.join(__dirname, '..', 'apps_script');
function contexte(dossier) {
  const c = vm.createContext({ console: { log() {}, warn() {}, error: console.error }, Buffer });
  vm.runInContext(fs.readFileSync(path.join(__dirname, 'faux_gas.js'), 'utf8'), c);
  vm.runInContext('FauxGAS.installer(globalThis)', c);
  charger(c, dossier);
  return c;
}
function charger(c, dossier) {
  ['Donnees.gs', 'Code.gs', 'DonneesFictives.gs', 'Automatisations.gs', 'Import.gs'].forEach(f =>
    vm.runInContext(fs.readFileSync(path.join(dossier, f), 'utf8'), c, { filename: f }));
}
let ok = 0, ko = 0;
const verif = (x, l) => { if (x) { ok++; console.info('  ✔ ' + l); } else { ko++; console.info('  ✘ ' + l); } };

const ctx = contexte(ICI);
const G = (e) => vm.runInContext(e, ctx);
const appel = (fn, ...args) => JSON.parse(JSON.stringify(ctx[fn](...JSON.parse(JSON.stringify(args)))));
const erreur = (fn, ...args) => { try { appel(fn, ...args); return ''; } catch (e) { return String(e.message || e); } };
const pad = (n) => String(n).padStart(2, '0');
const isoDans = (jours) => { const d = new Date(); d.setDate(d.getDate() + jours); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
const mails = () => JSON.parse(JSON.stringify(G('FauxGAS.mails')));
const entetes = (onglet) => Array.from(G("(function(){ var f = classeur_().getSheetByName('" + onglet + "'); return f.getRange(1, 1, 1, f.getLastColumn()).getValues()[0]; })()"));
const majAdh = (id, champs) => G("(function(){ var ss = classeur_(), c = contexte_(ss), a = lireEnregistrement_(ss, c, 'Adherents', '" + id + "'); Object.assign(a, " + JSON.stringify(champs) + "); delete a._ligne; ecrireEnregistrement_(ss, c, 'Adherents', a, 'test', 'Modification'); })()");
const maillon = (id) => appel('chargerTout').tables.Maillons.find(m => m.id === id);
const b64 = (t) => Buffer.from(t).toString('base64');

G('setup()');
let d = appel('chargerTout');
const auj = d.aujourdhui;

console.log('\n1. Installation');
verif(/Lot (11|12)/.test(d.version), 'version : ' + d.version);
const eA = entetes('Adherents');
verif(['Maillon par mail', 'Maillon par papier', 'Maillon : rien envoyer'].every(t => eA.includes(t)) && !eA.includes('Souhaite recevoir le Maillon papier'),
  'onglet Adherents : « Maillon par mail », « Maillon par papier » (ancien « Souhaite recevoir le Maillon papier »), « Maillon : rien envoyer »');
const onglets = Array.from(G('classeur_().getSheets().map(function (f) { return f.getName(); })'));
verif(onglets.indexOf('Maillons') === onglets.indexOf('MobilHome') + 1 && onglets.slice(-2).join() === 'Parametres,Journal', 'nouvel onglet « Maillons » après MobilHome');
verif(Number(d.parametres.MAILLON_MARGE_QUOTA) === 10, 'paramètre « Maillon : envois gardés chaque jour pour les autres mails » = 10');
const A = d.tables.Adherents;
verif(A.every(a => a.maillonMail === true && a.maillonRien === false) && A.filter(a => a.recoitMaillon).length > 10 && A.filter(a => a.recoitMaillon).length < A.length / 2,
  'jeu d\'entraînement : « Par Mail » pour tous, « Par Papier » pour ' + A.filter(a => a.recoitMaillon).length + ' sur ' + A.length);

console.log('\n2. Fiche adhérent : Par Mail / Par Papier / Rien envoyer');
let r = appel('enregistrer', 'Adherents', { civilite: 'Mme', sexe: 'F', nom: 'Maillon', prenom: 'Lucie', type: 'Titulaire', dateInscription: auj, email: 'lucie.maillon@example.com' });
let n = r.donnees.tables.Adherents.find(a => a.id === r.id);
verif(n.maillonMail === true && n.recoitMaillon === false && n.maillonRien === false, 'nouvelle fiche : « Par Mail » coché par défaut, « Par Papier » et « Rien envoyer » décochés');
r = appel('enregistrer', 'Adherents', Object.assign({}, n, { recoitMaillon: true }));
n = r.donnees.tables.Adherents.find(a => a.id === n.id);
verif(n.maillonMail === true && n.recoitMaillon === true, 'Mail et Papier peuvent être cochés ensemble');
r = appel('enregistrer', 'Adherents', Object.assign({}, n, { maillonRien: true }));
n = r.donnees.tables.Adherents.find(a => a.id === n.id);
verif(n.maillonRien === true && n.maillonMail === false && n.recoitMaillon === false, '« Rien envoyer » décoche « Par Mail » et « Par Papier »');
const idLucie = n.id;

console.log('\n3. Mise à jour d\'un classeur du lot 10');
{
  const c10 = contexte(path.join(__dirname, 'reference_lot10'));
  vm.runInContext('setup()', c10);
  // l'ancienne colonne « Souhaite recevoir le Maillon papier » : une fiche cochée, une décochée
  const av = JSON.parse(JSON.stringify(c10.chargerTout()));
  const papierAvant = av.tables.Adherents.filter(a => a.recoitMaillon).map(a => a.id).sort();
  charger(c10, ICI);
  const rap = vm.runInContext('setup()', c10);
  const ap = JSON.parse(JSON.stringify(c10.chargerTout()));
  verif(ap.avertissements.length === 0 && /Lot (11|12)/.test(ap.version), 'setup du lot 11 sur un classeur du lot 10 : aucun avertissement');
  verif(ap.tables.Adherents.every(a => a.maillonMail === true && a.maillonRien === false), '« Par Mail » coché pour tous les adhérents (' + ap.tables.Adherents.length + '), archives comprises');
  verif(JSON.stringify(ap.tables.Adherents.filter(a => a.recoitMaillon).map(a => a.id).sort()) === JSON.stringify(papierAvant), '« Par Papier » gardé pour les ' + papierAvant.length + ' fiches qui recevaient le Maillon papier');
  verif(new RegExp('Maillon « Par Mail » coché pour ' + ap.tables.Adherents.length + ' fiche').test(rap), 'journal de setup : « ' + (rap.match(/Adhérents : Maillon[^\n]*/) || [''])[0] + ' »');
  verif(ap.tables.Maillons && ap.tables.Maillons.length === 0 && Array.from(vm.runInContext("classeur_().getSheets().map(function (f) { return f.getName(); })", c10)).includes('Maillons'), 'onglet « Maillons » créé, vide');
  // Guy décoche « Par Mail » : un nouveau setup ne le recoche pas
  const x = ap.tables.Adherents[0];
  vm.runInContext("(function(){ var ss = classeur_(), c = contexte_(ss), a = lireEnregistrement_(ss, c, 'Adherents', '" + x.id + "'); a.maillonMail = false; delete a._ligne; ecrireEnregistrement_(ss, c, 'Adherents', a, 'test', 'Modification'); })()", c10);
  const rap2 = vm.runInContext('setup()', c10);
  verif(!/Maillon « Par Mail »/.test(rap2) && JSON.parse(JSON.stringify(c10.chargerTout())).tables.Adherents.find(a => a.id === x.id).maillonMail === false, 'setup relancé : rien n\'est recoché (choix de Guy conservés)');
  // sauvegarde d'avant le lot 11 (sans onglet Maillons) : toujours restaurable
  const sv = JSON.parse(JSON.stringify(vm.runInContext("effectuerSauvegarde_('Test lot 11')", c10)));
  const s = JSON.parse(JSON.stringify(c10.listerSauvegardes())).sauvegardes.find(x => x.nom === sv.nom);
  vm.runInContext("(function(){ var s = SpreadsheetApp.openById('" + s.id + "'); s.deleteSheet(s.getSheetByName('Maillons')); })()", c10);
  const ver = JSON.parse(JSON.stringify(c10.verifierSauvegarde(s.id)));
  verif(ver.manquants.length === 0 && /lisible/.test(ver.message), 'sauvegarde sans onglet Maillons (avant le lot 11) : jugée lisible');
  const rest = JSON.parse(JSON.stringify(c10.restaurerSauvegarde(s.id)));
  verif(/Maillons inchangé/.test(rest.message) && rest.donnees.avertissements.length === 0, 'et restaurable (Maillons laissé tel quel)');
}

console.log('\n4. Dossier Maillon du Drive : pas de doublon');
const pdf = appel('deposerFichierMaillon', 'Maillon 112.pdf', 'application/pdf', b64('%PDF Maillon 112'));
const dossierMai = G("PropertiesService.getScriptProperties().getProperty('ID_MAILLON')");
const fichiersMai = () => Object.values(G('FauxGAS.fichiers')).filter(f => f.parents[0] === dossierMai && !f.corbeille);
verif(!pdf.existait && /Outil_Brunants\/Maillon/.test(pdf.message) && fichiersMai().length === 1 && G("DriveApp.getFolderById('" + dossierMai + "').getName()") === 'Maillon',
  'premier dépôt : rangé dans Outil_Brunants/Maillon');
const pdfBis = appel('deposerFichierMaillon', 'Maillon 112.pdf', 'application/pdf', b64('%PDF Maillon 112'));
verif(pdfBis.existait && pdfBis.url === pdf.url && fichiersMai().length === 1, 'même fichier redéposé : le fichier existant est réutilisé (pas de doublon)');
const pdfCorr = appel('deposerFichierMaillon', 'Maillon 112.pdf', 'application/pdf', b64('%PDF Maillon 112 corrigé'));
verif(!pdfCorr.existait && /version du/.test(pdfCorr.nom) && fichiersMai().length === 2, 'même nom mais contenu corrigé : nouvelle version « ' + pdfCorr.nom + ' », l\'ancienne est gardée');
const img = appel('deposerFichierMaillon', 'Couverture 112.png', 'image/png', b64('png-couverture-fictive'));

console.log('\n5. Brouillon, test, contrôles');
r = appel('enregistrerMaillon', { titre: 'Le Maillon n° 112', texte: 'Bonjour à tous,\nvoici le Maillon.', pieceJointe: pdf.url, imageMail: img.url, statut: 'Terminé', nbEnvoyes: 99 });
const idM = r.id;
let m = maillon(idM);
verif(/^MAI-\d{4}-001$/.test(idM) && m.statut === 'Brouillon' && !m.nbEnvoyes && m.dateCreation === auj, 'brouillon ' + idM + ' (le statut et les compteurs ne viennent jamais du formulaire)');
r = appel('enregistrerMaillon', Object.assign({}, m, { objet: 'Le Maillon de janvier' }));
verif(maillon(idM).objet === 'Le Maillon de janvier' && appel('chargerTout').tables.Maillons.length === 1, 'brouillon modifié');
G('FauxGAS.mails = []');
r = appel('envoyerTestMaillon', maillon(idM));
let mm = mails();
verif(mm.length === 1 && mm[0].to === 'tresoriere.test@exemple.fr' && mm[0].subject === '[TEST] Le Maillon de janvier' && /cid:maillon/.test(mm[0].htmlBody) && mm[0].attachments.length === 1 &&
  G('FauxGAS.mails[0].inlineImages.maillon.getName()') === 'Couverture 112.png', 'test : à l\'adresse du compte seulement, image dans le corps (cid:maillon), PDF joint');
verif(/texte du mail est vide/.test(erreur('envoyerTestMaillon', { titre: 'x', texte: '' })), 'texte vide refusé');
verif(/image JPG ou PNG/.test(erreur('envoyerTestMaillon', { titre: 'x', texte: 'y', imageMail: pdf.url })), 'image qui n\'est pas une image : refusée');

console.log('\n6. Envoi par lots, dans la limite du quota (mode réel)');
appel('enregistrerParametres', { MODE_ENTRAINEMENT: false });
d = appel('chargerTout');
const actifs = d.tables.Adherents.filter(a => !a.desinscrit && !a.deces && !a.dateFin);
// cas particuliers : couple avec la même adresse e-mail, une personne « Papier » seulement, une « Ne plus rien envoyer »
const avecMail = actifs.filter(a => a.email && !a.neRienEnvoyer && a.id !== idLucie);
const [p1, p2, p3, p4] = avecMail;
majAdh(p2.id, { email: p1.email });
majAdh(p3.id, { maillonMail: false, recoitMaillon: true });
majAdh(p4.id, { neRienEnvoyer: true });
d = appel('chargerTout');
const attendus = d.tables.Adherents.filter(a => !a.desinscrit && !a.deces && !a.dateFin && a.maillonMail && !a.maillonRien && !a.neRienEnvoyer && a.email);
const adressesAttendues = [...new Set(attendus.map(a => a.email.toLowerCase()))].sort();
G('FauxGAS.quota = 100; FauxGAS.mails = []');
r = appel('lancerEnvoiMaillon', maillon(idM), {});
m = maillon(idM);
mm = mails();
const bcc = () => mails().flatMap(x => String(x.bcc || '').split(',').filter(Boolean)).map(x => x.toLowerCase());
verif(m.statut === 'En cours' && m.mode === 'Par lots' && m.nbPrevus === attendus.length && bcc().length === 90, 'premier lot : 90 adresses (quota 100 − marge 10), ' + m.nbPrevus + ' destinataires prévus');
verif(mm.every(x => x.to === 'tresoriere.test@exemple.fr' && x.subject === 'Le Maillon de janvier' && x.attachments.length === 1 && /cid:maillon/.test(x.htmlBody)), '« À » = compte de l\'association, adhérents en copie cachée, PDF joint, image dans le corps');
verif(/lot 1 : 90 envoyé\(s\)/.test(r.message) && /reprise automatique/.test(m.suivi), 'suivi : « ' + m.suivi + ' »');
G('FauxGAS.quota = 5');
G('envoisProgrammes()');
verif(/en attente du quota/.test(maillon(idM).suivi) && bcc().length === 90, 'quota du jour épuisé : rien n\'est envoyé, « en attente du quota », reprise automatique');
// entre deux lots, une personne décoche « Par Mail »
const restant1 = maillon(idM).aEnvoyer.split(' ');
const retire = d.tables.Adherents.find(a => a.id === restant1[restant1.length - 1]);
majAdh(retire.id, { maillonMail: false });
G('FauxGAS.quota = 100');
G('envoisProgrammes()');
G('FauxGAS.quota = 100');
G('envoisProgrammes()');
G('FauxGAS.quota = 100');
G('envoisProgrammes()');
m = maillon(idM);
const recus = bcc();
verif(m.statut === 'Terminé' && /terminé/.test(m.suivi) && !m.aEnvoyer, 'les lots suivants partent tout seuls, puis « Terminé » (' + m.suivi + ')');
verif(recus.length === new Set(recus).size, 'personne ne reçoit le Maillon deux fois (couple avec la même adresse : un seul mail)');
verif(JSON.stringify([...new Set(recus)].sort()) === JSON.stringify(adressesAttendues.filter(x => x !== retire.email.toLowerCase() || attendus.some(a => a.id !== retire.id && a.email.toLowerCase() === x)).sort()),
  'tous les « Par Mail » avec e-mail l\'ont reçu, sauf la personne qui a décoché entre deux lots');
verif(!recus.includes(p4.email.toLowerCase()) && !recus.includes(String(p3.email).toLowerCase()), '« Ne plus rien envoyer » et « Papier » seul : pas de mail');
verif(/déjà parti/.test(erreur('supprimerMaillon', idM)) && /plus être modifié/.test(erreur('enregistrerMaillon', Object.assign({}, maillon(idM), { texte: 'autre' }))), 'Maillon envoyé : ni supprimé ni modifié (historique)');
verif(appel('chargerTout').journal.filter(j => j.refId === idM && /lot \d/.test(j.resume)).length === 2 && /lot 2 :/.test(m.suivi) && m.nbLots === 2, 'chaque lot est numéroté et noté au journal (2 lots)');

console.log('\n7. Programmation, arrêt, reprise');
G('FauxGAS.mails = []; FauxGAS.quota = 100');
r = appel('lancerEnvoiMaillon', { titre: 'Le Maillon n° 113', texte: 'Bonjour', pieceJointe: pdfCorr.url }, { date: isoDans(3), heure: '08:30' });
const id113 = r.id;
verif(maillon(id113).statut === 'Programmé' && mails().length === 0 && /08:30/.test(r.message), 'envoi programmé le ' + isoDans(3) + ' à 08:30 : rien ne part avant');
verif(/déjà passées/.test(erreur('lancerEnvoiMaillon', { titre: 'Le Maillon n° 114', texte: 'Bonjour' }, { date: isoDans(-1), heure: '08:00' })), 'date passée refusée');
G('envoisProgrammes()');
verif(mails().length === 0, 'avant la date : le déclencheur n\'envoie rien');
G("majChamps_(classeur_(), contexte_(classeur_()), 'Maillons', '" + id113 + "', { dateProgrammee: '" + isoDans(-1) + "' })");
G('envoisProgrammes()');
verif(maillon(id113).statut === 'En cours' && bcc().length === 90, 'date atteinte : le premier lot part');
r = appel('arreterEnvoiMaillon', id113);
G('FauxGAS.quota = 100');
G('envoisProgrammes()');
verif(maillon(id113).statut === 'Arrêté' && bcc().length === 90 && /arrêté/.test(r.message), '« Arrêter » : plus aucun lot ne part');
r = appel('reprendreEnvoiMaillon', id113);
verif(bcc().length > 90 && /lot/.test(r.message), '« Reprendre » : l\'envoi repart');
const id114 = appel('lancerEnvoiMaillon', { titre: 'Le Maillon n° 114', texte: 'Bonjour' }, { date: isoDans(5), heure: '09:00' }).id;
appel('arreterEnvoiMaillon', id114);
verif(maillon(id114).statut === 'Brouillon', 'programmation annulée : redevient un brouillon');
r = appel('supprimerMaillon', id114);
verif(!maillon(id114) && /supprimé/.test(r.message), 'un brouillon se supprime');

console.log('\n8. Liste de diffusion et mode entraînement');
appel('enregistrerParametres', { EMAIL_LISTE: 'adherents-brunants@googlegroups.com' });
G('FauxGAS.mails = []; FauxGAS.quota = 100');
r = appel('lancerEnvoiMaillon', { titre: 'Le Maillon n° 115', texte: 'Bonjour' }, {});
m = maillon(r.id);
verif(mails().length === 1 && /adherents-brunants@googlegroups\.com/.test(mails()[0].bcc + mails()[0].to) && m.statut === 'Terminé' && m.mode === 'Liste de diffusion',
  'liste de diffusion renseignée : un seul mail, vers elle ; « Terminé » aussitôt');
appel('enregistrerParametres', { EMAIL_LISTE: '', MODE_ENTRAINEMENT: true });
G('FauxGAS.mails = []; FauxGAS.quota = 100');
r = appel('lancerEnvoiMaillon', { titre: 'Le Maillon n° 116', texte: 'Bonjour', pieceJointe: pdf.url }, {});
mm = mails();
verif(mm.length === 1 && mm[0].to === appel('chargerTout').parametres.EMAIL_TEST && /ENTRAÎNEMENT/.test(mm[0].subject) && !mm[0].bcc, 'mode entraînement : le lot part uniquement à l\'adresse de test');

console.log('\n' + ok + ' vérification(s) réussie(s), ' + ko + ' échec(s).');
process.exitCode = ko ? 1 : 0;
