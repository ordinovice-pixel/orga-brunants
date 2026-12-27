/**
 * test_serveur_lot10.js — Lot 10 (réunion du 09/12/2026, CR corrigé) :
 * fiche d'inscription envoyée avec l'annonce (et la plaquette), remplacée à chaque génération, colonnes resserrées ;
 * image de la plaquette dans le corps du mail ; pas de relance quand l'activité est complète ;
 * synthèse de la diffusion des plaquettes liée aux envois programmés ; recettes prévues (budget des recettes)
 * et sous-catégorie 8.4 ; mobil-home : aides aux premières semaines PAYÉES, couple de titulaires (2 × 60 €) ;
 * cotisation « offerte cette année » ; mise à jour d'un classeur du lot 9d.
 * Données : fictives.
 * Lancement : node outils/test_serveur_lot10.js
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
const fr = (iso) => iso.split('-').reverse().join('/');
const mails = () => JSON.parse(JSON.stringify(G('FauxGAS.mails')));
const act = (d, id) => d.tables.Activites.find(a => a.id === id);
const maj = (id, champs) => G("majChampsActivite_(classeur_(), contexte_(classeur_()), '" + id + "', " + JSON.stringify(champs) + ')');
const entetes = (onglet) => Array.from(G("(function(){ var f = classeur_().getSheetByName('" + onglet + "'); return f.getRange(1, 1, 1, f.getLastColumn()).getValues()[0]; })()"));

G('setup()');
let d = appel('chargerTout');
const auj = d.aujourdhui;
const an = Number(auj.slice(0, 4));

console.log('\n1. Installation du lot 10');
verif(/Lot (10|11|12)/.test(d.version), 'version : ' + d.version);
verif(['Réponse souhaitée avant le (date, « immédiate » ou « sans »)', 'Image dans le corps du mail (lien Drive)', 'Plaquette envoyée par un autre moyen le',
  'Relance faite par un autre moyen le', 'Plaquette mise sur le Drive', 'Plaquette publiée sur Facebook', 'Commentaire de diffusion', 'Diffusion mise à jour le']
  .every(t => entetes('Activites').includes(t)), 'onglet Activites : colonnes de la synthèse de diffusion, réponse souhaitée, image du mail');
verif(entetes('Budgets').includes('Dépenses ou recettes'), 'onglet Budgets : colonne « Dépenses ou recettes »');
verif(['Date du paiement', 'Conjoint qui part aussi (ID adhérent)', 'Dont aide pour le conjoint (€)'].every(t => entetes('MobilHome').includes(t)), 'onglet MobilHome : date du paiement, conjoint, aide du conjoint');
verif(entetes('Adherents').includes('Cotisation offerte pour l\'année (inscription en fin d\'année)'), 'onglet Adherents : colonne « Cotisation offerte pour l\'année »');
verif(d.tables.Categories.some(c => c.sousCategorie === '8.4 Placements et intérêts' && c.type === 'Recette'), 'sous-catégorie de recettes « 8.4 Placements et intérêts »');
const budR = d.tables.Budgets.filter(b => b.sens === 'Recettes');
verif(budR.length === 4 && budR.every(b => b.annee === 2026 && b.montant > 0) && d.tables.Budgets.filter(b => b.sens === 'Dépenses').length === 14,
  'données d\'entraînement : 4 budgets de recettes 2026 + les 14 budgets de dépenses');

console.log('\n2. Fiche d\'inscription : générée sans mail, remplacée, colonnes resserrées');
const actifs = d.tables.Adherents.filter(a => !a.desinscrit && !a.deces && a.email && !a.neRienEnvoyer && !a.dateFin);
const org = actifs[0];
const base = { categorie: '2. Sorties et spectacles', sousCategorie: '2.2 Visites et découvertes 1 journée', dateDebut: isoDans(45), lieu: 'Provins',
  maxParticipants: 30, prixParPersonne: 40, coutReelParPersonne: 55, nbEcheances: 1, notification: true, organisateur: org.id, envoyerOrganisateur: true,
  descriptif: 'Bonjour à tous,\nVisite de Provins.', reponseAvant: fr(isoDans(20)) };
G('FauxGAS.mails = []');
let r = appel('enregistrerActivite', Object.assign({}, base, { nom: 'Provins', statut: 'En préparation' }));
const idF = r.id;
verif(act(r.donnees, idF).reponseAvant === isoDans(20) || act(r.donnees, idF).reponseAvant === fr(isoDans(20)), 'champ « Réponse souhaitée avant le » enregistré (' + act(r.donnees, idF).reponseAvant + ')');
// nom composé : peut passer à la ligne après « / »
const compose = actifs[1];
G("(function(){ var ss = classeur_(), ctx = contexte_(ss), a = lireEnregistrement_(ss, ctx, 'Adherents', '" + compose.id + "'); a.nom = 'DUPONT/MARTIN'; delete a._ligne; ecrireEnregistrement_(ss, ctx, 'Adherents', a, 'test', 'Modification'); })()");
appel('inscrireActivites', idF, [compose.id, actifs[2].id], '');
G('FauxGAS.mails = []');
G('FauxGAS.documents = {}');
r = appel('genererFicheInscription', idF);
verif(mails().length === 0 && /partira à l'organisateur avec l'annonce/.test(r.message), 'bouton « Générer » : aucun mail (la fiche partira avec l\'annonce)');
let doc = Object.values(G('FauxGAS.documents')).pop();
const liste = doc.tableaux[1], larg = doc.largeurs[1];
verif(liste[0].join('|') === 'N°|Nom|Prénom|Payé|Observation', 'colonnes : N°, Nom, Prénom, Payé, Observation');
verif(larg[0] <= 26 && larg[3] <= 40 && larg[4] >= 200 && larg[4] === Math.max(...larg), 'largeurs : N° ' + larg[0] + ' pt, Payé ' + larg[3] + ' pt, Observation ' + larg[4] + ' pt (la plus large)');
verif(larg.reduce((a, b) => a + b, 0) <= 516, 'le tableau tient dans la largeur utile de la page A4 (515 pt)');
verif(liste.some(l => l[1] === 'DUPONT/​MARTIN'), 'nom composé « DUPONT/MARTIN » : coupure possible après la barre');
verif(doc.tableaux[0].some(l => l[0] === 'Réponse souhaitée avant le' && l[1] === fr(isoDans(20))), '« Réponse souhaitée avant le » sur la fiche');
const dossierF = act(r.donnees, idF).dossierDrive.split('/folders/')[1];
const fichesActives = () => Object.values(G('FauxGAS.fichiers')).filter(f => f.parents[0] === dossierF && !f.corbeille && /^Fiche_inscription_/.test(f.nom));
verif(fichesActives().length === 2, 'première génération : un Google Doc + un PDF dans le dossier de l\'activité');
r = appel('genererFicheInscription', idF);
verif(fichesActives().length === 2 && /remplacée/.test(r.message), 'nouvelle génération : la précédente est remplacée (toujours 1 Doc + 1 PDF) — ' + r.message.split('\n')[0].slice(0, 70) + '…');
verif(Object.values(G('FauxGAS.fichiers')).filter(f => f.parents[0] === dossierF && f.corbeille && /^Fiche_inscription_/.test(f.nom)).length === 2, 'l\'ancienne fiche (Doc + PDF) est à la corbeille');
G('FauxGAS.mails = []');
r = appel('genererFicheInscription', idF, true);
let m = mails();
verif(m.length === 1 && /Fiche d'inscription à jour : Provins/.test(m[0].subject) && m[0].attachments.length === 1, 'bouton « Envoyer l\'état à jour à l\'organisateur » : fiche PDF envoyée');

console.log('\n3. Annonce : image dans le corps du mail, fiche + plaquette à l\'organisateur');
const png = Buffer.from('89504e470d0a1a0a-image-fictive').toString('base64');
const img = appel('deposerPieceJointe', 'Plaquette Provins.png', 'image/png', png, idF);
const pdf = appel('deposerPieceJointe', 'Plaquette Provins.pdf', 'application/pdf', Buffer.from('%PDF plaquette').toString('base64'), idF);
G('FauxGAS.mails = []');
r = appel('enregistrerActivite', Object.assign({}, act(appel('chargerTout'), idF), { statut: 'Ouvert aux inscriptions', imageMail: img.url, pieceJointe: pdf.url }));
m = mails();
const annonce = m.find(x => /Provins$/.test(x.subject)), auOrg = m.find(x => /Annonce et fiche d'inscription : Provins/.test(x.subject));
verif(annonce && /cid:plaquette/.test(annonce.htmlBody) && G('FauxGAS.mails.find(function (x) { return /Provins$/.test(x.subject); }).inlineImages.plaquette.getName()') === 'Plaquette Provins.png',
  'annonce : l\'image de la plaquette s\'affiche dans le corps du mail (cid:plaquette)');
verif(annonce && annonce.attachments && annonce.attachments.length === 1, 'annonce : la plaquette PDF reste jointe');
verif(auOrg && auOrg.attachments.length === 2 && /Annonce et fiche d'inscription/.test(auOrg.subject), 'organisateur : fiche d\'inscription + plaquette jointes, avec l\'annonce');
verif(/Fiche et plaquette envoyées à l'organisateur/.test(r.message), 'message : ' + r.message.split('\n').find(x => /organisateur/.test(x)));
verif(/image JPG ou PNG/.test(erreur('envoyerTestAnnonce', { nom: 'x', descriptif: 'texte', imageMail: pdf.url })), 'image du mail qui n\'est pas une image : refus clair');
const actSansOrg = appel('enregistrerActivite', Object.assign({}, base, { nom: 'Sans fiche', statut: 'En préparation', envoyerOrganisateur: false }));
G('FauxGAS.mails = []');
appel('enregistrerActivite', Object.assign({}, act(actSansOrg.donnees, actSansOrg.id), { statut: 'Ouvert aux inscriptions' }));
verif(mails().length === 1, 'case « Envoyer la fiche à l\'organisateur » décochée : seule l\'annonce part');

console.log('\n4. Pas de relance quand toutes les places sont prises');
r = appel('enregistrerActivite', Object.assign({}, base, { nom: 'Petit groupe', statut: 'Ouvert aux inscriptions', maxParticipants: 3, envoyerOrganisateur: false, dateEnvoi: isoDans(1), dateRelance: isoDans(5) }));
const idP = r.id;
maj(idP, { dateEnvoi: isoDans(-6) });
G('envoisProgrammes()');
appel('inscrireActivites', idP, actifs.slice(3, 6).map(a => a.id), '');
maj(idP, { dateRelance: isoDans(-1) });
G('FauxGAS.mails = []');
const bilan = G('envoisProgrammes()');
d = appel('chargerTout');
verif(!mails().some(x => /Rappel : Petit groupe/.test(x.subject)) && /^Non envoyée : complet \(3\/3\)/.test(act(d, idP).relanceEnvoyee), 'activité complète (3/3) mais statut « Ouvert » : relance non envoyée, notée « ' + act(d, idP).relanceEnvoyee.slice(0, 30) + '… »');
verif(Array.from(bilan).some(x => /non envoyée : complet/.test(x)), 'bilan du déclencheur : « non envoyée : complet »');
G('FauxGAS.mails = []');
G('envoisProgrammes()');
verif(mails().length === 0, 'et elle ne repart pas au passage suivant');

console.log('\n5. Synthèse de la diffusion : liée aux envois programmés');
r = appel('enregistrerActivite', Object.assign({}, base, { nom: 'Fontainebleau', statut: 'En préparation', notification: false, dateRelance: '' }));
const idD = r.id;
r = appel('majDiffusion', idD, { dateEnvoi: isoDans(3), dateRelance: isoDans(12), diffDrive: true, diffFacebook: false, diffCommentaire: 'Option car 50 places', reponseAvant: 'immédiate' });
let a = act(r.donnees, idD);
verif(a.dateEnvoi === isoDans(3) && a.dateRelance === isoDans(12) && a.notification === true, 'date d\'envoi saisie dans la synthèse = annonce programmée (notification activée)');
verif(a.diffDrive === true && a.diffFacebook === false && a.diffCommentaire === 'Option car 50 places' && a.reponseAvant === 'immédiate', 'Drive coché, Facebook non, commentaire et réponse « immédiate » enregistrés');
verif(a.diffMaj === fr(auj) && /« Ouvert aux inscriptions »/.test(r.message), 'date de mise à jour = aujourd\'hui ; message : partira à l\'ouverture');
verif(/passée/.test(erreur('majDiffusion', idD, { dateEnvoi: isoDans(-2) })), 'date d\'envoi passée refusée (conseil : « par un autre moyen »)');
verif(/après l'envoi/.test(erreur('majDiffusion', idD, { dateRelance: isoDans(2) })), 'relance avant l\'envoi refusée');
verif(/avant l'activité/.test(erreur('majDiffusion', idD, { dateRelance: isoDans(60) })), 'relance après l\'activité refusée');
verif(/futur/.test(erreur('majDiffusion', idD, { diffEnvoiAutre: isoDans(2) })), '« envoyée par un autre moyen » dans le futur refusée');
r = appel('majDiffusion', idD, { diffEnvoiAutre: auj });
verif(/n'enverra pas l'annonce/.test(r.message), 'envoyée par un autre moyen : l\'outil n\'enverra pas l\'annonce');
appel('enregistrerActivite', Object.assign({}, act(appel('chargerTout'), idD), { statut: 'Ouvert aux inscriptions' }));
maj(idD, { dateEnvoi: isoDans(-1) });
G('FauxGAS.mails = []');
G('envoisProgrammes()');
verif(!mails().some(x => /Fontainebleau/.test(x.subject)), 'ni à l\'ouverture ni à la date prévue : aucune annonce envoyée par l\'outil');
maj(idD, { dateRelance: isoDans(-1) });
G('FauxGAS.mails = []');
G('envoisProgrammes()');
verif(mails().some(x => /Rappel : Fontainebleau/.test(x.subject)), 'la relance programmée part quand même (annonce faite par un autre moyen)');
r = appel('majDiffusion', idD, { diffCommentaire: 'Complet le 8 septembre' });
verif(act(r.donnees, idD).diffCommentaire === 'Complet le 8 septembre' && /mise à jour/.test(r.message), 'commentaire modifié seul');
verif(/aucun changement/.test(appel('majDiffusion', idD, { diffCommentaire: 'Complet le 8 septembre' }).message), 'rien de changé : « aucun changement »');
verif(/déjà partie/.test(erreur('majDiffusion', idD, { dateRelance: isoDans(4) })), 'relance déjà partie : sa date ne peut plus changer');
verif(appel('chargerTout').journal.some(j => j.refId === idD && /Synthèse de la diffusion/.test(j.resume)), 'chaque mise à jour est au journal');
// une annonce envoyée par l'outil ne peut plus changer de date
verif(/déjà partie/.test(erreur('majDiffusion', idF, { dateEnvoi: isoDans(4) })), 'annonce déjà partie : sa date ne peut plus changer');
// l'enregistrement de la fiche activité ne vide pas les cases de diffusion
d = appel('chargerTout');
appel('enregistrerActivite', Object.assign({}, act(d, idD), { lieu: 'Fontainebleau (château)' }));
a = act(appel('chargerTout'), idD);
verif(a.diffDrive === true && a.diffEnvoiAutre === auj && a.diffCommentaire === 'Complet le 8 septembre', 'modifier la fiche de l\'activité garde la synthèse (Drive, autre moyen, commentaire)');

console.log('\n6. Recettes prévues (budget des recettes)');
r = appel('enregistrerBudgets', 2027, { '1. Séjours et villégiatures': 18000 }, { '1. Séjours et villégiatures': 12000, '8. Subvention et Adhésions': '4 500' });
let b27 = r.donnees.tables.Budgets.filter(b => b.annee === 2027);
verif(b27.length === 3 && b27.filter(b => b.sens === 'Recettes').length === 2 && b27.find(b => b.sens === 'Dépenses').montant === 18000, 'une même catégorie a un budget de dépenses ET un budget de recettes (3 lignes)');
verif(b27.find(b => b.sens === 'Recettes' && b.categorie === '8. Subvention et Adhésions').montant === 4500, 'montant « 4 500 » lu correctement');
r = appel('enregistrerBudgets', 2027, { '1. Séjours et villégiatures': 18000 }, { '1. Séjours et villégiatures': 12500 });
b27 = r.donnees.tables.Budgets.filter(b => b.annee === 2027);
verif(b27.length === 3 && b27.find(b => b.sens === 'Recettes' && /^1\./.test(b.categorie)).montant === 12500 && /1 catégorie/.test(r.message), 'mise à jour sans doublon : ' + r.message);
verif(/recettes\) : montant positif/.test(erreur('enregistrerBudgets', 2027, {}, { '1. Séjours et villégiatures': -5 })), 'montant négatif refusé (recettes)');
// ancienne ligne sans « sens » (classeur d'avant le lot 10) : setup la marque « Dépenses »
G("(function(){ var f = classeur_().getSheetByName('Budgets'); var v = f.getDataRange().getValues(); var c = v[0].indexOf('Dépenses ou recettes'); f.getRange(2, c + 1).setValue(''); })()");
const rapSetup = G('setup()');
verif(/1 budget\(s\) existant\(s\) marqué\(s\) « Dépenses »/.test(rapSetup) && appel('chargerTout').tables.Budgets.every(b => b.sens === 'Dépenses' || b.sens === 'Recettes'), 'setup : ancien budget sans sens marqué « Dépenses »');

console.log('\n7. Mobil-home : premières semaines PAYÉES, couple de titulaires');
d = appel('chargerTout');
const loue = new Set(d.tables.MobilHome.filter(x => Number(x.annee) === an).map(x => x.adherentId));
const couple = d.tables.Adherents.find(x => x.rattacheA && x.type === 'Titulaire' && !x.desinscrit && !x.deces && !x.dateFin && !loue.has(x.id) && x.dateInscription < an + '-01-01' &&
  d.tables.Adherents.some(y => y.id === x.rattacheA && y.type === 'Titulaire' && !y.desinscrit && !y.deces && !y.dateFin && !loue.has(y.id) && y.dateInscription < an + '-01-01'));
const A = couple, B = d.tables.Adherents.find(y => y.id === couple.rattacheA);
const camping = d.tables.Prestataires.find(p => p.id !== 'PRE-000').id;
const loc = (adh, semaine, datePaiement, extra) => appel('enregistrerLocation', Object.assign({ adherentId: adh.id, campingId: camping, semaine: semaine, coutLocation: 350, dateLignes: datePaiement }, extra || {}));
const sem = (mmjj) => an + '-' + mmjj;
const L1 = loc(A, sem('08-01'), sem('01-10')).id;
const L2 = loc(A, sem('07-04'), sem('01-20')).id;
r = loc(A, sem('06-06'), sem('01-30'));
const L3 = r.id;
const mhA = () => Object.fromEntries(appel('chargerTout').tables.MobilHome.filter(x => [L1, L2, L3].includes(x.id)).map(x => [x.id, Number(x.aideAsso)]));
let aides = mhA();
verif(aides[L1] === 60 && aides[L2] === 60 && aides[L3] === 0 && /plafond/.test(r.message), 'les 2 semaines payées en premier (août, juillet) ont l\'aide ; juin, payée après, non (60/60/0)');
r = loc(A, sem('09-05'), sem('01-05'));
const L0 = r.id;
aides = Object.fromEntries(appel('chargerTout').tables.MobilHome.filter(x => [L0, L1, L2, L3].includes(x.id)).map(x => [x.id, Number(x.aideAsso)]));
verif(aides[L0] === 60 && aides[L1] === 60 && aides[L2] === 0 && aides[L3] === 0, 'une semaine payée encore plus tôt prend l\'aide : celle payée en dernier la perd (60/60/0/0)');
d = appel('chargerTout');
const recL2 = d.tables.Recettes.find(x => x.id === d.tables.MobilHome.find(y => y.id === L2).recetteId);
verif(recL2 && recL2.montant === 350, 'recette « part adhérent » ajustée (350 € sans aide)');
verif(d.tables.MobilHome.find(x => x.id === L0).datePaiement === sem('01-05'), 'date du paiement enregistrée dans la location');
// couple : A n'a plus d'aide, B (titulaire) a la sienne sur son propre quota
r = loc(A, sem('10-03'), sem('02-01'), { conjointId: B.id });
let lc = appel('chargerTout').tables.MobilHome.find(x => x.id === r.id);
verif(Number(lc.aideAsso) === 60 && Number(lc.aideConjoint) === 60 && lc.montantPayeAdherent === 290 && new RegExp('dont 60 € pour').test(r.message),
  'couple, quota de A épuisé : 60 € pour le conjoint seulement (« ' + r.message.split('(')[1].split(')')[0] + ' »)');
r = loc(B, sem('05-02'), sem('02-02'), { conjointId: A.id });
lc = appel('chargerTout').tables.MobilHome.find(x => x.id === r.id);
verif(Number(lc.aideAsso) === 60 && Number(lc.aideConjoint) === 0, 'location de B avec A : 60 € pour B (sa 2e aide), rien pour A (plafond)');
r = loc(B, sem('11-07'), sem('02-03'), { conjointId: A.id });
lc = appel('chargerTout').tables.MobilHome.find(x => x.id === r.id);
verif(Number(lc.aideAsso) === 0, 'B a utilisé ses 2 aides : plus d\'aide');
// nouveau couple sans aide préalable : 2 × 60 €
d = appel('chargerTout');
const loue2 = new Set(d.tables.MobilHome.filter(x => Number(x.annee) === an).map(x => x.adherentId).concat(d.tables.MobilHome.filter(x => Number(x.annee) === an).map(x => x.conjointId)));
const C = d.tables.Adherents.find(x => x.rattacheA && x.type === 'Titulaire' && !x.desinscrit && !x.deces && !x.dateFin && !loue2.has(x.id) && x.dateInscription < an + '-01-01' &&
  d.tables.Adherents.some(y => y.id === x.rattacheA && y.type === 'Titulaire' && !y.desinscrit && !y.deces && !y.dateFin && !loue2.has(y.id) && y.dateInscription < an + '-01-01'));
if (C) {
  r = loc(C, sem('07-11'), sem('03-01'), { conjointId: C.rattacheA });
  lc = appel('chargerTout').tables.MobilHome.find(x => x.id === r.id);
  verif(Number(lc.aideAsso) === 120 && Number(lc.aideConjoint) === 60 && lc.montantPayeAdherent === 230, 'couple de titulaires : 2 × 60 € = 120 €, part payée 230 €');
} else verif(false, 'jeu fictif : un second couple de titulaires sans location');
verif(/autre personne/.test(erreur('enregistrerLocation', { adherentId: A.id, campingId: camping, semaine: sem('07-25'), coutLocation: 300, conjointId: A.id })), 'conjoint = la même personne : refus');
// suppression : l'aide revient à la location payée ensuite
appel('supprimerLocation', L0);
aides = mhA();
verif(aides[L1] === 60 && aides[L2] === 60 && aides[L3] === 0, 'suppression de la semaine payée en premier : l\'aide revient à juillet (60/60/0)');

console.log('\n8. Cotisation « offerte cette année »');
const fiche = { civilite: 'M.', sexe: 'H', nom: 'Decembre', prenom: 'Paul', type: 'Titulaire', dateInscription: auj, cotisation: 15, codePostal: '91160', ville: 'Saulx' };
const nbRec = appel('chargerTout').tables.Recettes.length;
r = appel('enregistrerAdherentEtCotisation', fiche, { offerte: true, annee: an });
const idPaul = r.id;
d = r.donnees;
const paul = d.tables.Adherents.find(x => x.id === idPaul);
verif(paul && paul.cotisationOfferte === an && paul.cotisation === 15 && d.tables.Recettes.length === nbRec, 'fiche créée, cotisation ' + an + ' offerte, aucune recette, la fiche garde 15 €');
verif(new RegExp('à régler en ' + (an + 1)).test(r.message), 'message : ' + r.message.split('. ').pop());
r = appel('renouvelerAdhesions', [idPaul, actifs[7].id], an, auj, 'Virement');
verif(/offerte/.test(r.message) && !r.donnees.tables.Recettes.some(x => x.adherentId === idPaul && x.anneeCotisation === an), 'renouvellement ' + an + ' : Paul ignoré (offerte)');
r = appel('renouvelerAdhesions', [idPaul], an + 1, auj, 'Chèque');
verif(r.donnees.tables.Recettes.some(x => x.adherentId === idPaul && x.anneeCotisation === an + 1 && x.montant === 15), 'en ' + (an + 1) + ' : cotisation normale (15 €) encaissée');
appel('enregistrerParametres', { MODE_ENTRAINEMENT: false });
G('FauxGAS.quota = 5000');
G('FauxGAS.mails = []');
G("(function(){ var ss = classeur_(), ctx = contexte_(ss), a = lireEnregistrement_(ss, ctx, 'Adherents', '" + idPaul + "'); a.email = 'paul.decembre@example.com'; delete a._ligne; ecrireEnregistrement_(ss, ctx, 'Adherents', a, 'test', 'Modification'); })()");
appel('envoyerRappelCotisations', an, 'Cotisation', 'Bonjour, pensez à votre cotisation.');
const dest = mails().map(x => (x.bcc || '') + ',' + (x.to || '')).join(',');
verif(!/paul\.decembre@example\.com/.test(dest), 'rappel de cotisation ' + an + ' : pas envoyé à Paul (offerte)');
appel('enregistrerParametres', { MODE_ENTRAINEMENT: true });

console.log('\n9. Mise à jour d\'un classeur du lot 9d');
{
  const c9 = contexte(path.join(__dirname, 'reference_lot9d'));
  vm.runInContext('setup()', c9);
  const av = JSON.parse(JSON.stringify(c9.chargerTout()));
  // une location ancienne : semaine tôt mais payée tard (la règle change son aide)
  charger(c9, ICI);
  const rap = vm.runInContext('setup()', c9);
  const ap = JSON.parse(JSON.stringify(c9.chargerTout()));
  verif(ap.avertissements.length === 0 && /Lot (10|11|12)/.test(ap.version), 'setup du lot 10 sur un classeur du lot 9d : aucun avertissement');
  verif(ap.tables.Categories.length === av.tables.Categories.length + 1 && /8\.4 Placements et intérêts/.test(rap), 'catégorie 8.4 ajoutée sans réinitialisation');
  verif(ap.tables.Budgets.length === av.tables.Budgets.length && ap.tables.Budgets.every(b => b.sens === 'Dépenses'), 'budgets existants conservés et marqués « Dépenses »');
  verif(['Adherents', 'Recettes', 'Depenses', 'Activites', 'Inscriptions'].every(t => ap.tables[t].length === av.tables[t].length), 'données conservées');
  const somme = (t) => t.MobilHome.reduce((s, x) => s + Number(x.aideAsso || 0), 0);
  verif(ap.tables.MobilHome.length === av.tables.MobilHome.length && ap.tables.MobilHome.every(x => Number(x.aideAsso) <= 120), 'locations conservées, aides recalculées une fois (' + somme(av.tables) + ' € → ' + somme(ap.tables) + ' €)');
  const rap2 = vm.runInContext('setup()', c9);
  verif(!/Mobil-home : aides recalculées/.test(rap2) && !/marqué\(s\) « Dépenses »/.test(rap2), 'setup relancé : rien à refaire');
}

console.log('\n' + ok + ' vérification(s) réussie(s), ' + ko + ' échec(s).');
process.exitCode = ko ? 1 : 0;
