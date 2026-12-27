/**
 * test_serveur_lot8.js — Lot 8 (décisions de la réunion du 10/11/2026) :
 * annonce des activités (règle d'envoi, date et heure programmées, relance unique aux non-inscrits,
 * pièce jointe, mail réduit au descriptif, copie cachée), report d'une activité, catégories 7.5 / 7.8,
 * libellés renommés, lien vers les agendas Google, mise à jour d'un classeur du lot 6c.
 * Lancement : node outils/test_serveur_lot8.js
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
const verif = (c, l) => { if (c) { ok++; console.info('  ✔ ' + l); } else { ko++; console.info('  ✘ ' + l); } };

const ctx = contexte(ICI);
const G = (e) => vm.runInContext(e, ctx);
const appel = (fn, ...args) => JSON.parse(JSON.stringify(ctx[fn](...JSON.parse(JSON.stringify(args)))));
const pad = (n) => String(n).padStart(2, '0');
const isoDans = (jours) => { const d = new Date(); d.setDate(d.getDate() + jours); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
const mails = () => JSON.parse(JSON.stringify(G('FauxGAS.mails')));
const act = (d, id) => d.tables.Activites.find(a => a.id === id);

const rapport = G('setup()');
let d = appel('chargerTout');

console.log('\n1. Installation');
verif(/Lot (8|9|10|11|12)/.test(d.version), 'version : ' + d.version);
verif(G('FauxGAS.declencheurs').some(t => t.fn === 'envoisProgrammes') && /quarts d'heure/.test(rapport), 'déclencheur des envois programmés installé (tous les quarts d\'heure)');
const cats = d.tables.Categories.map(c => c.sousCategorie);
verif(cats.includes('7.5 Intendance') && !cats.includes('7.5 Local et logistique') && cats.includes('7.8 Équipement du club'), 'catégories : 7.5 Intendance, 7.8 Équipement du club');
verif(d.tables.Categories.find(c => c.sousCategorie === '7.8 Équipement du club').descriptif.length > 20, '7.8 a un descriptif « Ce qu\'elle recouvre »');
verif(/calendar\.google\.com/.test(d.parametres.LIEN_AGENDA) && /authuser=/.test(d.parametres.LIEN_AGENDA), 'paramètre LIEN_AGENDA : ' + d.parametres.LIEN_AGENDA);
verif(d.tables.Activites.length > 0 && d.tables.Activites.every(a => a.annonceEnvoyee && a.relanceEnvoyee), 'activités d\'entraînement marquées « déjà annoncées » (aucun envoi automatique)');
const entetes = Array.from(G("(function(){ var f = classeur_().getSheetByName('Activites'); return f.getRange(1, 1, 1, f.getLastColumn()).getValues()[0]; })()"));
verif(['Budget prévu global (€)', 'Coût pour l\'adhérent (€)', 'Coût budgété pour l\'association, par personne (€)', 'Participation de l\'association par personne (automatique, €)',
  'Envoi de l\'annonce programmé le', 'Relance programmée le', 'Pièce jointe du mail (lien Drive)'].every(t => entetes.includes(t)), 'onglet Activites : libellés renommés et nouvelles colonnes');
G('FauxGAS.mails = []');
G('envoisProgrammes()');
verif(mails().length === 0, 'premier passage du déclencheur : aucun mail pour les activités existantes');

console.log('\n2. Règle d\'envoi de l\'annonce');
const base = { categorie: '2. Sorties et spectacles', sousCategorie: '2.2 Visites et découvertes 1 journée', dateDebut: isoDans(60),
  maxParticipants: 30, coutReelParPersonne: 50, prixParPersonne: 20, nbEcheances: 2, notification: true,
  descriptif: 'Bonjour à tous,\nVisite du château de Fontainebleau.\nInscriptions auprès de l\'organisateur.', lieu: 'Fontainebleau' };
G('FauxGAS.mails = []');
let r = appel('enregistrerActivite', Object.assign({}, base, { nom: 'Sortie en préparation', statut: 'En préparation' }));
const idPrep = r.id;
verif(mails().length === 0 && /Aucun mail envoyé/.test(r.message), '« En préparation » : aucun mail (' + r.message.split('\n')[1] + ')');
const erreur = (fn, ...args) => { try { appel(fn, ...args); return ''; } catch (e) { return e.message; } };
verif(/En préparation/.test(erreur('notifierActivite', idPrep)) && mails().length === 0, 'bouton « Envoyer l\'annonce maintenant » refusé pour une activité en préparation');

// passage à « Ouvert aux inscriptions », sans date : envoi à l'enregistrement
d = appel('chargerTout');
r = appel('enregistrerActivite', Object.assign({}, act(d, idPrep), { statut: 'Ouvert aux inscriptions' }));
let m = mails();
verif(m.length === 1 && /Annonce/.test(r.message), 'ouverte aux inscriptions sans date : annonce envoyée à l\'enregistrement');
verif(m[0].subject === '[ENTRAÎNEMENT] Sortie en préparation' && m[0].to === d.parametres.EMAIL_TEST, 'sujet = nom de l\'activité, mode entraînement : adresse de test seulement');
const corps = m[0].htmlBody.split('</div>').slice(1).join('</div>');
verif(/Fontainebleau\.<br>Inscriptions/.test(corps) && !/Lieu|places|Prix|Coût|€|Dates/.test(corps), 'corps du mail = descriptif seul (retours à la ligne gardés, ni lieu, ni prix, ni places)');
verif(/copie cachée \(Cci\)/.test(m[0].htmlBody), 'bandeau d\'entraînement : explique la copie cachée et le champ « À »');
d = appel('chargerTout');
verif(/^\d\d\/\d\d\/\d{4} \d\d:\d\d — \d+ destinataire\(s\) \(mode entraînement\)$/.test(act(d, idPrep).annonceEnvoyee), 'fiche : « Annonce envoyée le » = ' + act(d, idPrep).annonceEnvoyee);
G('FauxGAS.mails = []');
// le formulaire ne renvoie pas les champs tenus par l'outil
const formulaire = Object.assign({}, act(d, idPrep), { lieu: 'Château de Fontainebleau' });
['annonceEnvoyee', 'relanceEnvoyee', 'dateInitiale'].forEach(k => delete formulaire[k]);
r = appel('enregistrerActivite', formulaire);
d = appel('chargerTout');
verif(mails().length === 0 && act(d, idPrep).annonceEnvoyee && act(d, idPrep).lieu === 'Château de Fontainebleau', 'modification depuis le formulaire : pas de second envoi, « Annonce envoyée le » conservée');

// envoi programmé dans le futur
G('FauxGAS.mails = []');
r = appel('enregistrerActivite', Object.assign({}, base, { nom: 'Programme 2027 : ski', statut: 'Ouvert aux inscriptions', dateEnvoi: isoDans(3), heureEnvoi: '8:30', dateRelance: isoDans(13) }));
const idProg = r.id;
d = appel('chargerTout');
verif(mails().length === 0 && /Annonce programmée le/.test(r.message) && act(d, idProg).heureEnvoi === '08:30', 'date d\'envoi future : rien ne part, message « Annonce programmée » (heure normalisée 08:30)');
G('envoisProgrammes()');
verif(mails().length === 0, 'déclencheur avant la date : rien ne part');
verif(/heure/i.test(erreur('enregistrerActivite', Object.assign({}, act(d, idProg), { heureEnvoi: '25:00' }))), 'heure d\'envoi invalide refusée (25:00)');

// la date arrive (on la ramène à hier)
G("majChampsActivite_(classeur_(), contexte_(classeur_()), '" + idProg + "', { dateEnvoi: '" + isoDans(-1) + "' })");
G('envoisProgrammes()');
m = mails();
verif(m.length === 1 && /ski/.test(m[0].subject), 'déclencheur après la date programmée : annonce envoyée');
G('envoisProgrammes()');
verif(mails().length === 1, 'déclencheur suivant : pas de second envoi');

console.log('\n3. Relance unique aux non-inscrits, mode réel (copie cachée)');
d = appel('chargerTout');
const actifsAvecMail = d.tables.Adherents.filter(a => !a.desinscrit && !a.deces && !a.neRienEnvoyer && a.email && (!a.dateFin || a.dateFin >= isoDans(0)));
const inscrits = actifsAvecMail.slice(0, 3);
inscrits.forEach(a => appel('inscrireActivite', idProg, a.id, 20));
appel('enregistrerParametres', { MODE_ENTRAINEMENT: false });
G('FauxGAS.quota = 5000');   // compte Google Workspace ou liste de diffusion : quota suffisant
G('FauxGAS.mails = []');
G('envoisProgrammes()');
verif(mails().length === 0, 'relance pas encore due : rien ne part');
G("majChampsActivite_(classeur_(), contexte_(classeur_()), '" + idProg + "', { dateRelance: '" + isoDans(-1) + "' })");
G('envoisProgrammes()');
m = mails();
const bcc = m.map(x => x.bcc || '').join(',').split(',').filter(Boolean);
verif(m.length >= 1 && m.every(x => /^Rappel : Programme 2027 : ski$/.test(x.subject)), 'relance envoyée, sujet « Rappel : … »');
verif(m.every(x => x.to === G('FauxGAS.utilisateur')) && bcc.length === actifsAvecMail.length - 3, 'mode réel : « À » = compte de l\'association, adhérents en Cci (' + bcc.length + ')');
verif(inscrits.every(a => !bcc.includes(a.email)), 'les 3 inscrits ne reçoivent pas la relance');
G('FauxGAS.mails = []');
G('envoisProgrammes()');
d = appel('chargerTout');
verif(mails().length === 0 && /destinataire/.test(act(d, idProg).relanceEnvoyee), 'une seule relance (' + act(d, idProg).relanceEnvoyee + ')');
appel('enregistrerParametres', { MODE_ENTRAINEMENT: true });

console.log('\n4. Pièce jointe');
const b64 = Buffer.from('%PDF-1.4 plaquette fictive').toString('base64');
const pj = appel('deposerPieceJointe', 'Plaquette ski.pdf', 'application/pdf', b64);
verif(/drive\.google\.com\/file\/d\//.test(pj.url) && /Pieces_jointes/.test(pj.message), 'fichier du PC rangé dans Outil_Brunants/Pieces_jointes : ' + pj.url);
G('FauxGAS.mails = []');
r = appel('enregistrerActivite', Object.assign({}, base, { nom: 'Sortie avec plaquette', statut: 'Ouvert aux inscriptions', pieceJointe: pj.url }));
m = mails();
verif(m.length === 1 && m[0].attachments && m[0].attachments.length === 1 && G('FauxGAS.mails[0].attachments[0].getName()') === 'Plaquette ski.pdf', 'la plaquette est jointe au mail');
G('FauxGAS.mails = []');
r = appel('enregistrerActivite', Object.assign({}, base, { nom: 'Lien cassé', statut: 'Ouvert aux inscriptions', dateEnvoi: isoDans(-1), heureEnvoi: '09:00', pieceJointe: 'https://drive.google.com/file/d/IDINEXISTANTXXXXXXXXXXXXXX/view' }));
d = appel('chargerTout');
const idCasse = r.id;
verif(mails().length === 0 && /Annonce non envoyée : pièce jointe introuvable/.test(r.message), 'lien introuvable : l\'enregistrement le signale, rien ne part');
G('envoisProgrammes()');
d = appel('chargerTout');
verif(/^Échec /.test(act(d, idCasse).annonceEnvoyee) && mails().length === 0, 'déclencheur : échec noté dans la fiche (« ' + act(d, idCasse).annonceEnvoyee.slice(0, 40) + '… »)');
G('envoisProgrammes()');
verif(mails().length === 0 && d.tables.Activites.length === appel('chargerTout').tables.Activites.length, 'pas de nouvel essai automatique après un échec');
verif(/vide/.test(erreur('notifierActivite', appel('enregistrerActivite', Object.assign({}, base, { nom: 'Sans texte', descriptif: '', statut: 'Complet' })).id)), 'descriptif vide : envoi refusé avec un message clair');

console.log('\n5. Report d\'une activité');
d = appel('chargerTout');
const ins = d.tables.Inscriptions.filter(i => i.activiteId === idProg);
const ech = d.tables.Echeances.filter(e => ins.some(i => i.id === e.inscriptionId));
appel('payerEcheance', ech[0].id, isoDans(0), 'Chèque');
d = appel('chargerTout');
const avantAct = act(d, idProg), avantEch = d.tables.Echeances.filter(e => ins.some(i => i.id === e.inscriptionId));
const nbRecettes = d.tables.Recettes.length;
const nouvelle = isoDans(60 + 365);
r = appel('reporterActivite', idProg, nouvelle, true);
d = appel('chargerTout');
const apres = act(d, idProg);
verif(/reportée/.test(r.message) && apres.dateDebut === nouvelle && apres.dateInitiale === avantAct.dateDebut && apres.id === idProg, 'nouvelle date, même ID, date initiale gardée');
const apresEch = d.tables.Echeances.filter(e => ins.some(i => i.id === e.inscriptionId));
const payee = apresEch.find(e => e.id === ech[0].id), autre = apresEch.find(e => !e.paye);
const avAutre = avantEch.find(e => e.id === autre.id);
verif(payee.datePrevue === avantEch.find(e => e.id === ech[0].id).datePrevue && autre.datePrevue > avAutre.datePrevue, 'échéance payée inchangée, échéances non payées décalées');
verif(d.tables.Recettes.length === nbRecettes && d.tables.Inscriptions.filter(i => i.activiteId === idProg).length === ins.length, 'recettes et inscriptions inchangées (le payé reste dans son année)');
appel('enregistrerActivite', Object.assign({}, base, { nom: 'Grand Rex', statut: 'Annulé', notification: false }));
d = appel('chargerTout');
const rex = d.tables.Activites.find(a => a.nom === 'Grand Rex');
r = appel('reporterActivite', rex.id, isoDans(90), true);
verif(act(r.donnees, rex.id).statut === 'En préparation', 'une activité annulée puis reportée repasse « En préparation »');

console.log('\n6. Import d\'activités déjà ouvertes : pas d\'annonce en masse');
G('FauxGAS.mails = []');
r = appel('importerDonnees', 'Activites', [{ nom: 'Importée ouverte', categorie: '2. Sorties et spectacles', dateDebut: '15/12/2026', statut: 'Ouvert aux inscriptions', notification: 'Oui', descriptif: 'Texte' },
  { nom: 'Importée en préparation', categorie: '2. Sorties et spectacles', dateDebut: '16/12/2026', statut: 'En préparation', notification: 'Oui', descriptif: 'Texte' }], 'ajouter', 1);
G('envoisProgrammes()');
d = appel('chargerTout');
verif(mails().length === 0 && /Importée/.test(d.tables.Activites.find(a => a.nom === 'Importée ouverte').annonceEnvoyee) && !d.tables.Activites.find(a => a.nom === 'Importée en préparation').annonceEnvoyee,
  'activité importée ouverte marquée « pas d\'annonce automatique » ; celle en préparation sera annoncée à son ouverture');

console.log('\n7. Fiche d\'inscription : libellés et téléphones lisibles');
verif(G("telLisible_('0632455489')") === '06 32 45 54 89' && G("telLisible_('+33632455489')") === '+33 6 32 45 54 89' && G("telLisible_('06.32.45.54.89')") === '06 32 45 54 89' && G("telLisible_('inconnu')") === 'inconnu', 'telLisible_ : 06 32 45 54 89');

console.log('\n8. Mise à jour d\'un classeur du lot 6c');
{
  const c6 = contexte(path.join(__dirname, 'reference_lot6c'));
  vm.runInContext('setup()', c6);
  // une dépense en « 7.5 Local et logistique » et une activité déjà annoncée sous le lot 6c
  const a6 = JSON.parse(JSON.stringify(c6.chargerTout()));
  const nb75 = a6.tables.Depenses.filter(x => x.sousCategorie === '7.5 Local et logistique').length;
  charger(c6, ICI);
  c6.FauxGAS.mails = [];
  const rap = vm.runInContext('setup()', c6);
  const ap = JSON.parse(JSON.stringify(c6.chargerTout()));
  verif(ap.avertissements.length === 0 && /Lot (8|9|10|11|12)/.test(ap.version), 'setup du lot 8 sur un classeur du lot 6c : aucun avertissement');
  verif(nb75 > 0 && ap.tables.Depenses.filter(x => x.sousCategorie === '7.5 Intendance').length === nb75 && !ap.tables.Depenses.some(x => x.sousCategorie === '7.5 Local et logistique'),
    nb75 + ' dépense(s) passée(s) de « 7.5 Local et logistique » à « 7.5 Intendance »');
  verif(ap.tables.Categories.some(c => c.sousCategorie === '7.8 Équipement du club') && new Set(ap.tables.Categories.map(c => c.id)).size === ap.tables.Categories.length, '7.8 ajoutée, identifiants uniques');
  verif(ap.tables.Activites.every(x => x.annonceEnvoyee) && /marquée\(s\) « déjà annoncée\(s\) »/.test(rap), 'activités existantes marquées déjà annoncées');
  vm.runInContext('envoisProgrammes()', c6);
  verif(c6.FauxGAS.mails.length === 0, 'aucun mail envoyé par le déclencheur après la mise à jour');
  verif(['Budgets', 'Recettes', 'Echeances', 'Inscriptions', 'Adherents'].every(t => ap.tables[t].length === a6.tables[t].length), 'données conservées');
  const ent = Array.from(vm.runInContext("(function(){ var f = classeur_().getSheetByName('Activites'); return f.getRange(1, 1, 1, f.getLastColumn()).getValues()[0]; })()", c6));
  verif(ent.includes('Coût pour l\'adhérent (€)') && !ent.includes('Prix par personne (€)'), 'colonnes de l\'onglet renommées (« Prix par personne » → « Coût pour l\'adhérent »)');
  vm.runInContext('setup()', c6);
  verif(c6.FauxGAS.declencheurs.filter(t => t.fn === 'envoisProgrammes').length === 1, 'setup relancé : toujours un seul déclencheur des envois');
}

console.log('\n' + ok + ' vérification(s) réussie(s), ' + ko + ' échec(s).');
process.exit(ko ? 1 : 0);
