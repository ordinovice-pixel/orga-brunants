/**
 * test_serveur_lot9.js — Lot 9 (réunion du 24/11/2026) :
 * notes internes, règle d'envoi et relance (contrôle), dossier de l'activité sur le Drive, plaquette jointe,
 * fiche d'inscription (portrait, sans téléphone ni e-mail, Observation, 30 lignes, liste d'attente) et envoi à l'organisateur,
 * paiement de plusieurs échéances en une fois, inscription par liste, report, clôture, verrou sur l'échéancier,
 * test du mail, point des paiements, historique, « tout par mail », vrais prestataires (import, protection),
 * et circuit complet d'une activité (création → annulation).
 * Données : fictives (le fichier réel des prestataires n'est jamais dans le dépôt).
 * Lancement : node outils/test_serveur_lot9.js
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
const erreur = (fn, ...args) => { try { appel(fn, ...args); return ''; } catch (e) { return e.message; } };
const pad = (n) => String(n).padStart(2, '0');
const isoDans = (jours) => { const d = new Date(); d.setDate(d.getDate() + jours); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
const mails = () => JSON.parse(JSON.stringify(G('FauxGAS.mails')));
const act = (d, id) => d.tables.Activites.find(a => a.id === id);
const maj = (id, champs) => G("majChampsActivite_(classeur_(), contexte_(classeur_()), '" + id + "', " + JSON.stringify(champs) + ')');
const journal = () => appel('chargerTout').journal;

const rapport = G('setup()');
let d = appel('chargerTout');
const EMAIL_TEST = d.parametres.EMAIL_TEST;

console.log('\n1. Installation du lot 9');
verif(/Lot (9|10|11|12)/.test(d.version), 'version : ' + d.version);
const entetes = (t) => Array.from(G("(function(){ var f = classeur_().getSheetByName('" + t + "'); return f.getRange(1, 1, 1, f.getLastColumn()).getValues()[0]; })()"));
verif(['Notes internes du bureau (jamais envoyées)', 'Envoyer la fiche d\'inscription à l\'organisateur', 'Dossier de l\'activité (Drive)', 'Point des paiements envoyé à l\'organisateur le']
  .every(t => entetes('Activites').includes(t)), 'onglet Activites : 4 nouvelles colonnes');
verif(['Objet / identifiant', 'Portable'].every(t => entetes('Prestataires').includes(t)), 'onglet Prestataires : colonnes « Objet / identifiant » et « Portable »');
verif(Number(d.parametres.JOURS_POINT_PAIEMENTS) === 10, 'paramètre JOURS_POINT_PAIEMENTS = 10 jours');
const avecMail = d.tables.Adherents.filter(a => a.email);
verif(avecMail.length > 50 && avecMail.every(a => a.toutParMail), 'données d\'entraînement : « tout par mail » coché pour les ' + avecMail.length + ' fiches avec une adresse e-mail');
verif(d.tables.Adherents.filter(a => !a.email).every(a => !a.toutParMail), 'fiches sans adresse e-mail : case non cochée');
{
  // mise à jour d'un classeur du lot 8 (vrais adhérents : la case n'était pas cochée)
  const c8 = contexte(path.join(__dirname, 'reference_lot8'));
  vm.runInContext('setup()', c8);
  const av = JSON.parse(JSON.stringify(c8.chargerTout()));
  const aCocher = av.tables.Adherents.filter(a => a.email && !a.toutParMail).length;
  charger(c8, ICI);
  const rap = vm.runInContext('setup()', c8);
  const ap = JSON.parse(JSON.stringify(c8.chargerTout()));
  verif(aCocher > 20 && ap.tables.Adherents.filter(a => a.email).every(a => a.toutParMail) && new RegExp('coché pour ' + aCocher + ' fiche').test(rap), 'classeur du lot 8 : case cochée pour les ' + aCocher + ' fiches avec e-mail qui ne l\'avaient pas');
  verif(ap.journal.some(j => /lot 9/.test(j.resume) && /sauvegarde préalable/.test(j.resume)) && JSON.parse(JSON.stringify(c8.listerSauvegardes())).sauvegardes.length === 1, 'sauvegarde faite juste avant la mise à jour des fiches');
  verif(ap.avertissements.length === 0 && ap.tables.Activites.every(a => a.envoyerOrganisateur === true || a.envoyerOrganisateur === false), 'aucun avertissement après la mise à jour');
}
G('FauxGAS.mails = []');
G('envoisProgrammes()');
verif(mails().length === 0, 'premier passage du déclencheur : ni annonce, ni point des paiements surprise');
const rapport2 = G('setup()');
verif(!/communications par mail/.test(rapport2), 'setup relancé : la mise à jour des fiches ne se refait pas');

console.log('\n2. Activité : notes internes, règle d\'envoi (contrôle), dossier Drive');
const actifs = d.tables.Adherents.filter(a => !a.desinscrit && !a.deces && a.email && !a.neRienEnvoyer);
const org = actifs[0];
const base = { categorie: '2. Sorties et spectacles', sousCategorie: '2.2 Visites et découvertes 1 journée', dateDebut: isoDans(40), lieu: 'Chartres',
  maxParticipants: 30, coutReelParPersonne: 60, prixParPersonne: 40, nbEcheances: 2, notification: true, organisateur: org.id, envoyerOrganisateur: true,
  descriptif: 'Bonjour à tous,\nVisite de la cathédrale de Chartres.', notesInternes: 'NOTE SECRÈTE : négocier le car avec Julien.' };
G('FauxGAS.mails = []');
let r = appel('enregistrerActivite', Object.assign({}, base, { nom: 'Chartres en préparation', statut: 'En préparation' }));
const idA = r.id;
d = r.donnees;
verif(mails().length === 0 && /Aucun mail envoyé/.test(r.message), 'en préparation : aucun mail');
verif(/drive\.google\.com\/drive\/folders\//.test(act(d, idA).dossierDrive) && /Dossier de l'activité créé/.test(r.message), 'création : dossier de l\'activité créé sur le Drive (' + r.message.split('\n').pop() + ')');
const idDossier = act(d, idA).dossierDrive.split('/folders/')[1];
verif(G("DriveApp.getFolderById('" + idDossier + "').getName()") === idA + ' — Chartres en préparation' &&
  G("DriveApp.getFolderById('" + idDossier + "').getParents().next().getName()") === 'Activites', 'dossier « ' + idA + ' — Chartres en préparation » dans Outil_Brunants/Activites');
r = appel('enregistrerActivite', Object.assign({}, act(d, idA), { nom: 'Chartres', statut: 'Ouvert aux inscriptions' }));
d = r.donnees;
// lot 10 : la fiche d'inscription part aussi à l'organisateur avec l'annonce (mail à part)
const annonces = () => mails().filter(x => !/[Ff]iche d'inscription/.test(x.subject));
let m = annonces();
verif(m.length === 1 && m[0].subject === '[ENTRAÎNEMENT] Chartres', 'ouvert sans date : annonce envoyée à l\'enregistrement');
verif(!/SECRÈTE|négocier/.test(m[0].htmlBody), 'les notes internes ne sont pas dans le mail aux adhérents');
verif(act(d, idA).notesInternes === base.notesInternes, 'notes internes enregistrées dans la fiche');
verif(G("DriveApp.getFolderById('" + idDossier + "').getName()") === idA + ' — Chartres', 'intitulé modifié : le dossier est renommé (même dossier)');
const j1 = journal().find(x => x.refId === idA && /Changements/.test(x.resume));
verif(j1 && /Nom : « Chartres en préparation » → « Chartres »/.test(j1.resume) && /Statut : « En préparation » → « Ouvert aux inscriptions »/.test(j1.resume), 'historique : le journal détaille les changements (« ' + (j1 ? j1.resume.split('Changements : ')[1] : '') + ' »)');
G('FauxGAS.mails = []');
r = appel('enregistrerActivite', Object.assign({}, base, { nom: 'Chartres programmée', statut: 'Ouvert aux inscriptions', dateEnvoi: isoDans(3), heureEnvoi: '10:00', dateRelance: isoDans(13) }));
const idP = r.id;
verif(mails().length === 0 && /Annonce programmée/.test(r.message), 'ouvert avec date : rien ne part tout de suite (' + r.message.split('\n')[1] + ')');
maj(idP, { dateEnvoi: isoDans(-1) });
G('envoisProgrammes()');
verif(annonces().length === 1 && /Chartres programmée/.test(annonces()[0].subject), 'à la date et à l\'heure programmées : annonce envoyée par le déclencheur');
G('FauxGAS.mails = []');
d = appel('chargerTout');
const inscritsP = actifs.slice(1, 4);
appel('inscrireActivites', idP, inscritsP.map(a => a.id), '');
appel('enregistrerParametres', { MODE_ENTRAINEMENT: false });
G('FauxGAS.quota = 5000');
maj(idP, { dateRelance: isoDans(-1) });
G('envoisProgrammes()');
m = mails();
const bcc = m.map(x => x.bcc || '').join(',').split(',').filter(Boolean);
verif(m.length >= 1 && m.every(x => /^Rappel : /.test(x.subject)) && inscritsP.every(a => !bcc.includes(a.email)) && bcc.length > 50, 'relance unique : seulement les non-inscrits (' + bcc.length + ' en Cci, les 3 inscrits exclus)');
G('FauxGAS.mails = []');
G('envoisProgrammes()');
verif(mails().length === 0, 'pas de seconde relance');
appel('enregistrerParametres', { MODE_ENTRAINEMENT: true });
// relance proposée 10 jours après l'envoi réel si la date prévue est dépassée
r = appel('enregistrerActivite', Object.assign({}, base, { nom: 'Ouverte tard', statut: 'En préparation', dateRelance: isoDans(-2) }));
r = appel('enregistrerActivite', Object.assign({}, act(r.donnees, r.id), { statut: 'Ouvert aux inscriptions' }));
verif(act(r.donnees, r.id).dateRelance === isoDans(10), 'annonce partie après la date de relance prévue : relance replacée 10 jours après l\'envoi');

console.log('\n3. Plaquette (pièce jointe) et dossier de l\'activité');
const b64 = Buffer.from('%PDF-1.4 plaquette de Patrice (fictive)').toString('base64');
const pjAvant = appel('deposerPieceJointe', 'Plaquette Patrice.pdf', 'application/pdf', b64, '');
verif(/Pieces_jointes/.test(pjAvant.message), 'plaquette choisie avant la création de l\'activité : rangée provisoirement dans Pieces_jointes');
G('FauxGAS.mails = []');
r = appel('enregistrerActivite', Object.assign({}, base, { nom: 'Avec plaquette', statut: 'Ouvert aux inscriptions', pieceJointe: pjAvant.url }));
const idPj = r.id;
const dosPj = act(r.donnees, idPj).dossierDrive.split('/folders/')[1];
const idFichierPj = pjAvant.url.split('/d/')[1].split('/')[0];
verif(G("DriveApp.getFileById('" + idFichierPj + "').getParents().next().getId()") === dosPj, 'à la création : la plaquette rejoint le dossier de l\'activité');
m = annonces();
verif(m.length === 1 && m[0].attachments && G('FauxGAS.mails[0].attachments[0].getName()') === 'Plaquette Patrice.pdf', 'la plaquette est jointe au mail d\'annonce');
const pjApres = appel('deposerPieceJointe', 'Programme.pdf', 'application/pdf', b64, idPj);
verif(/Activites\//.test(pjApres.message) && G("DriveApp.getFileById('" + pjApres.url.split('/d/')[1].split('/')[0] + "').getParents().next().getId()") === dosPj,
  'activité déjà enregistrée : le fichier va directement dans son dossier (' + pjApres.message + ')');

console.log('\n4. Fiche d\'inscription de l\'organisateur');
d = appel('chargerTout');
const insA = actifs.slice(5, 9);
r = appel('inscrireActivites', idA, insA.map(a => a.id), '');
verif(/4 personne\(s\) inscrite\(s\)/.test(r.message) && r.donnees.tables.Inscriptions.filter(i => i.activiteId === idA).length === 4, 'inscription par liste : 4 personnes en un seul enregistrement');
const echA = r.donnees.tables.Echeances.filter(e => r.donnees.tables.Inscriptions.some(i => i.activiteId === idA && i.id === e.inscriptionId));
verif(echA.length === 8, '2 échéances créées pour chacun des 4 inscrits');
G('FauxGAS.mails = []');
G('FauxGAS.documents = {}');
r = appel('genererFicheInscription', idA, true);   // lot 10 : bouton « Envoyer l'état à jour à l'organisateur »
const doc = Object.values(G('FauxGAS.documents'))[0];
const liste = doc.tableaux[1], infos = doc.tableaux[0].map(l => l[0]), attente = doc.tableaux[2];
verif(!doc.paysage, 'format portrait');
verif(/^N°\|Nom\|Prénom\|Payé 1[^|]*\|Payé 2[^|]*\|Observation$/.test(liste[0].join('|')) && !liste[0].some(x => /mail|Téléphone|Date de paiement/i.test(x)),
  'colonnes : N°, Nom, Prénom, Payé 1, Payé 2, Observation (ni téléphone, ni e-mail, ni date de paiement)');
verif(liste.length - 1 === 30 && liste.slice(1, 5).every(l => l[1] && l[2]) && liste[5][1] === '', 'une ligne par personne (nom, prénom), 30 lignes (25 à 30 inscrits)');
verif(['Date(s)', 'Lieu', 'Organisateur', 'Nombre de places', 'Budget prévu global', 'Coût pour l\'adhérent', 'Participation de l\'association par personne', 'Date limite de paiement'].every(x => infos.includes(x)),
  'conservés : dates, lieu, organisateur, places, budget global, coût adhérent, participation, date limite de paiement');
const descr = doc.tableaux[0].find(l => l[0] === 'Descriptif')[1];
verif(/cathédrale/.test(descr) && !/SECRÈTE/.test(JSON.stringify(doc)), 'descriptif seul : aucune note interne sur la fiche');
verif(attente && attente[0].join('|') === 'N°|Nom|Prénom|Observation' && attente.length === 6 && doc.paragraphes.some(p => p.texte === 'Liste d\'attente'), 'liste d\'attente : 5 lignes en bas de la fiche');
m = mails();
verif(m.length === 1 && /Fiche d'inscription à jour : Chartres/.test(m[0].subject) && m[0].attachments && m[0].attachments.length === 1 && m[0].htmlBody.includes(org.email),
  'case cochée : fiche envoyée par mail à l\'organisateur avec le PDF (mode entraînement : à l\'adresse de test, l\'adresse réelle est rappelée)');
verif(m[0].to === EMAIL_TEST && !m[0].bcc, 'mode entraînement : seule l\'adresse de test reçoit la fiche');
const fichiersDossier = Object.values(G('FauxGAS.fichiers')).filter(f => f.parents[0] === idDossier);
verif(fichiersDossier.some(f => /\.pdf$/.test(f.getName())) && fichiersDossier.some(f => f.mime === 'application/vnd.google-apps.document'), 'Google Doc et PDF rangés dans le dossier de l\'activité');
appel('enregistrerActivite', Object.assign({}, appel('chargerTout').tables.Activites.find(a => a.id === idA), { envoyerOrganisateur: false }));
G('FauxGAS.mails = []');
r = appel('genererFicheInscription', idA, true);
verif(mails().length === 0 && /non cochée/.test(r.message), 'case décochée : la fiche n\'est pas envoyée');
appel('enregistrerActivite', Object.assign({}, appel('chargerTout').tables.Activites.find(a => a.id === idA), { envoyerOrganisateur: true }));
const sansMail = d.tables.Adherents.find(a => !a.desinscrit && !a.deces && !a.email);
if (sansMail) {
  const rs = appel('enregistrerActivite', Object.assign({}, base, { nom: 'Organisateur sans mail', statut: 'En préparation', organisateur: sansMail.id }));
  G('FauxGAS.mails = []');
  r = appel('genererFicheInscription', rs.id, true);
  verif(mails().length === 0 && /NON envoyée.*pas d'adresse e-mail/.test(r.message), 'organisateur sans adresse e-mail : message clair, fiche générée quand même');
}

console.log('\n5. Paiements : plusieurs échéances en une fois, mode par défaut');
d = appel('chargerTout');
const insA0 = d.tables.Inscriptions.find(i => i.activiteId === idA && i.adherentId === insA[0].id);
const casesA0 = d.tables.Echeances.filter(e => e.inscriptionId === insA0.id);
const nbRec = d.tables.Recettes.length;
r = appel('payerEcheances', casesA0.map(e => e.id), isoDans(0), 'Virement');
d = r.donnees;
verif(/2 échéance\(s\) payée\(s\) en une fois \(40 €\)/.test(r.message) && d.tables.Recettes.length === nbRec + 2, 'deux échéances cochées, un seul enregistrement : 2 recettes automatiques (' + r.message + ')');
verif(d.tables.Echeances.filter(e => e.inscriptionId === insA0.id).every(e => e.paye) && d.tables.Recettes.filter(x => casesA0.some(e => e.id === x.echeanceId)).every(x => x.modePaiement === 'Virement'), 'échéances cochées, mode « Virement » sur les recettes');
verif(/déjà payée/.test(erreur('payerEcheances', casesA0.map(e => e.id), isoDans(0), 'Virement')), 'double saisie refusée');

console.log('\n6. Verrou sur l\'échéancier : recalcul des inscrits sans paiement');
d = appel('chargerTout');
r = appel('enregistrerActivite', Object.assign({}, act(d, idA), { prixParPersonne: 45, nbEcheances: 3, recalculerInscrits: true }));
d = r.donnees;
const sansPaie = d.tables.Inscriptions.filter(i => i.activiteId === idA && i.id !== insA0.id);
verif(/3 inscrit\(s\) sans paiement : montant dû et échéances recalculés/.test(r.message) && /1 inscrit\(s\) ayant déjà payé gardent leur échéancier/.test(r.message), 'message : ' + r.message.split('\n').find(x => /recalcul/.test(x)));
verif(sansPaie.every(i => i.montantDu === 45 && d.tables.Echeances.filter(e => e.inscriptionId === i.id).length === 3), 'inscrits sans paiement : 45 € en 3 échéances');
verif(d.tables.Echeances.filter(e => e.inscriptionId === insA0.id).length === 2, 'inscrit ayant payé : son échéancier (2 × 20 €) est gardé');
r = appel('enregistrerActivite', Object.assign({}, act(d, idA), { prixParPersonne: 50 }));
verif(r.donnees.tables.Inscriptions.filter(i => i.activiteId === idA).every(i => i.montantDu !== 50), 'sans « recalculer » : les inscrits actuels ne changent pas');
appel('enregistrerActivite', Object.assign({}, act(r.donnees, idA), { prixParPersonne: 45 }));

console.log('\n7. Test du mail et point des paiements');
G('FauxGAS.mails = []');
r = appel('envoyerTestAnnonce', { nom: 'Chartres', descriptif: 'Texte en cours de saisie', pieceJointe: pjAvant.url });
m = mails();
verif(m.length === 1 && m[0].to === G('FauxGAS.utilisateur') && m[0].subject === '[TEST] Chartres' && !m[0].bcc && m[0].attachments.length === 1, '« M\'envoyer un test » : uniquement l\'adresse du compte des Brunants, avec la pièce jointe');
verif(/vide/.test(erreur('envoyerTestAnnonce', { nom: 'x', descriptif: '' })), 'test refusé si le descriptif est vide');
G('FauxGAS.mails = []');
r = appel('envoyerPointPaiements', idA);
m = mails();
verif(m.length === 1 && /Point des paiements : Chartres/.test(m[0].subject) && /4 inscrit\(s\)/.test(m[0].htmlBody) && /3 avec un reste dû/.test(m[0].htmlBody), 'bouton : point des paiements envoyé (4 inscrits, 1 à jour, 3 avec un reste dû)');
verif(/\(mode entraînement\)/.test(act(r.donnees, idA).pointPaiementsEnvoye), 'fiche : « Point des paiements envoyé le » renseigné');
G('FauxGAS.mails = []');
r = appel('enregistrerActivite', Object.assign({}, base, { nom: 'Bientôt', statut: 'Ouvert aux inscriptions', dateDebut: isoDans(8), notification: false }));
const idB = r.id;
appel('inscrireActivite', idB, actifs[10].id, '');
G('envoisProgrammes()');
m = mails();
verif(m.length === 1 && /Point des paiements : Bientôt/.test(m[0].subject), 'automatique : envoyé quand l\'activité est à moins de 10 jours');
G('FauxGAS.mails = []');
G('envoisProgrammes()');
verif(mails().length === 0, 'automatique : une seule fois');
r = appel('enregistrerActivite', Object.assign({}, base, { nom: 'Bientôt sans envoi', statut: 'Ouvert aux inscriptions', dateDebut: isoDans(8), notification: false, envoyerOrganisateur: false }));
appel('inscrireActivite', r.id, actifs[11].id, '');
G('FauxGAS.mails = []');
G('envoisProgrammes()');
verif(mails().length === 0, 'case « envoyer à l\'organisateur » décochée : pas de point automatique');

console.log('\n8. Clôture de l\'activité');
d = appel('chargerTout');
verif(/ne peut pas passer à « Terminé ».*reste/.test(erreur('cloturerActivite', idA)), 'clôture refusée tant qu\'il reste une somme due');
verif(/ne peut pas passer à « Terminé »/.test(erreur('enregistrerActivite', Object.assign({}, act(d, idA), { statut: 'Terminé' }))), 'statut « Terminé » refusé dans la fiche tant qu\'il reste une somme due');
d.tables.Inscriptions.filter(i => i.activiteId === idA).forEach(i => {
  const ids = appel('chargerTout').tables.Echeances.filter(e => e.inscriptionId === i.id && !e.paye).map(e => e.id);
  if (ids.length) appel('payerEcheances', ids, isoDans(0), 'Virement');
});
r = appel('cloturerActivite', idA);
verif(act(r.donnees, idA).statut === 'Terminé' && r.recap && r.recap.inscrits === 4 && r.recap.encaisse === 40 + 3 * 45, 'tout payé : statut « Terminé », récapitulatif (4 inscrits, ' + r.recap.encaisse + ' € encaissés, solde ' + r.recap.solde + ' €)');
verif(/Clôture/.test(journal().find(x => x.refId === idA && x.action === 'Clôture').action), 'clôture notée au journal');

console.log('\n9. Report : échéances, budget par année');
r = appel('enregistrerActivite', Object.assign({}, base, { nom: 'Sortie reportée', statut: 'Ouvert aux inscriptions', notification: false, dateDebut: isoDans(20) }));
const idR = r.id;
appel('inscrireActivites', idR, actifs.slice(20, 23).map(a => a.id), '');
d = appel('chargerTout');
const insR = d.tables.Inscriptions.filter(i => i.activiteId === idR);
const e1 = d.tables.Echeances.find(e => e.inscriptionId === insR[0].id && e.numero === 1);
appel('payerEcheance', e1.id, isoDans(0), 'Virement');
appel('enregistrer', 'Depenses', { date: isoDans(0), libelle: 'Acompte car', montant: 300, categorie: '2. Sorties et spectacles', sousCategorie: '2.2 Visites et découvertes 1 journée', activiteId: idR });
r = appel('reporterActivite', idR, isoDans(20 + 365), true);
d = r.donnees;
const echR = d.tables.Echeances.filter(e => insR.some(i => i.id === e.inscriptionId));
verif(echR.length === 6 && echR.filter(e => e.paye).length === 1, 'après le report : les 6 cases d\'échéance des 3 inscrits sont toujours là (1 payée)');
verif(d.tables.Inscriptions.filter(i => i.activiteId === idR && i.statut === 'Inscrit').length === 3 && act(d, idR).nom === 'Sortie reportée', 'même activité (même nom, même ID), mêmes inscrits');
const recapR = G("JSON.stringify(recapitulatifActivite_(classeur_(), contexte_(classeur_()), lireEnregistrement_(classeur_(), contexte_(classeur_()), 'Activites', '" + idR + "')))");
const rr = JSON.parse(recapR);
const anCre = isoDans(0).slice(0, 4);
verif(rr.parAnnee[anCre] && rr.parAnnee[anCre].recettes === 20 && rr.parAnnee[anCre].depenses === 300, 'budget de l\'année de création conservé (recette 20 €, dépense 300 €)');
r = appel('inscrireActivite', idR, actifs[24].id, '');
verif(r.donnees.tables.Echeances.filter(e => e.inscriptionId === r.id).length === 2, 'nouvel inscrit après le report : ses cases d\'échéance sont créées');

console.log('\n10. Circuit complet d\'une activité (contrôle du 9 décembre)');
G('FauxGAS.mails = []');
r = appel('enregistrerActivite', Object.assign({}, base, { nom: 'Circuit complet', statut: 'En préparation', nbEcheances: 3, prixParPersonne: 90 }));
const idC = r.id;
r = appel('enregistrerActivite', Object.assign({}, act(r.donnees, idC), { statut: 'Ouvert aux inscriptions' }));
verif(annonces().length === 1 && mails().length === 2, 'création puis ouverture : annonce envoyée (lot 10 : et fiche à l\'organisateur)');
r = appel('genererFicheInscription', idC, true);
verif(/mise à jour|générée/.test(r.message) && /envoyée à l'organisateur/.test(r.message), 'fiche d\'inscription générée et envoyée à l\'organisateur');
r = appel('inscrireActivites', idC, actifs.slice(30, 35).map(a => a.id), '');
d = r.donnees;
const insC = d.tables.Inscriptions.filter(i => i.activiteId === idC);
const echC = (i) => d.tables.Echeances.filter(e => e.inscriptionId === i.id).sort((a, b) => a.numero - b.numero);
appel('payerEcheances', echC(insC[0]).map(e => e.id), isoDans(0), 'Virement');            // paiement en une fois
appel('payerEcheance', echC(insC[1])[0].id, isoDans(0), 'Chèque');                       // paiement échelonné
r = appel('desinscrireActivite', insC[4].id);
d = r.donnees;
verif(d.tables.Echeances.filter(e => e.inscriptionId === insC[4].id).length === 0, 'désinscription : échéances non payées supprimées');
r = appel('reporterActivite', idC, isoDans(70), true);
verif(/reportée/.test(r.message), 'report');
d = appel('chargerTout');
r = appel('enregistrerActivite', Object.assign({}, act(d, idC), { statut: 'Annulé' }));
verif(act(r.donnees, idC).statut === 'Annulé' && /annulée/.test(erreur('inscrireActivite', idC, actifs[40].id, '')), 'annulation : plus d\'inscription possible');
const recC = r.donnees.tables.Recettes.filter(x => x.activiteId === idC);
verif(recC.length === 4 && recC.reduce((s, x) => s + x.montant, 0) === 120, 'recettes du circuit : 3 + 1 échéances payées = 120 €');

console.log('\n11. Vrais prestataires (fichier « Coordonnées Prestataires » — exemple fictif au même format)');
d = appel('chargerTout');
const depAvant = d.tables.Depenses.filter(x => x.prestataireId && x.prestataireId !== 'PRE-000').length;
const lignes = [
  { raisonSociale: 'AUTOCARS EXEMPLE ', objet: 'Sorties dans Paris et Province', adresse: '1 route de l\'Exemple ', ville: 'VILLE-A', codePostal: '91000', contact: 'Paul', telephone: '01 00 00 00 01', portable: '', email: 'contact@autocars-exemple.example' },
  { raisonSociale: 'ENCRES EXEMPLE', objet: 'Cartouche imprimantes (SAS Exemple)', adresse: '2 avenue Fictive', ville: 'VILLE-B', codePostal: '44000', contact: '', telephone: 'sans', portable: '', email: 'https://www.encres-exemple.example' },
  { raisonSociale: 'CAMPINGS EXEMPLE', objet: 'Location Mobil Home', adresse: '3 rue Imaginaire', ville: 'Paris', codePostal: '75010', contact: 'Anne', telephone: '06 00 00 00 03', portable: '', email: 'anne@campings.example' },
  { raisonSociale: 'BANQUE EXEMPLE', objet: 'Gestion bancaire - \nConseiller Jean Exemple ', adresse: '4 rue de Paris ', ville: 'Ville-C', codePostal: '91120', contact: 'Jean Exemple', telephone: '01 00 00 00 04', portable: '', email: '' },
  { raisonSociale: 'TRAITEUR EXEMPLE', objet: 'Repas et Buffet au club', adresse: '5 chemin Fictif', ville: 'Ville-D', codePostal: '91410', contact: 'Lucie', telephone: '01 00 00 00 05', portable: '', email: '' },
  { raisonSociale: 'ASSURANCE EXEMPLE', objet: ' Assurance Locative Club\nN° Societaire : 0000000x ', adresse: 'CS0000', ville: 'Niort', codePostal: '79038 cedex9', contact: '', telephone: '', portable: '', email: '' },
  { raisonSociale: 'MOBIL EXEMPLE ', objet: 'Location Mobil Home', adresse: '6 rue Exemple', ville: 'Ville-E', codePostal: '47700', contact: 'Sam', telephone: '05 00 00 00 06', portable: '06 00 00 00 06', email: 'sam@mobil.example' },
  { raisonSociale: 'IMPRIMERIE EXEMPLE', objet: 'Le Maillon', adresse: '7 rue Exemple', ville: 'PARIS', codePostal: '75014', contact: 'Carole', telephone: '01 00 00 00 07', portable: '', email: 'compta@imprimerie.example' },
  { raisonSociale: 'INFORMATIQUE EXEMPLE', objet: 'Maintenance Informatique', adresse: '8 résidence Exemple', ville: 'Ville-F', codePostal: '91120', contact: 'Flo', telephone: '', portable: '06 00 00 00 08', email: 'informatique-exemple.example' }
];
const v = appel('verifierImport', 'Prestataires', lignes, 'remplacer', 3);
verif(v.stats.rejetees === 0 && v.stats.lues === 9, 'contrôle : 9 lignes lues, aucune rejetée');
G('FauxGAS.mails = []');
r = appel('importerDonnees', 'Prestataires', lignes, 'remplacer', 3);
d = r.donnees;
const P = (n) => d.tables.Prestataires.find(p => p.raisonSociale === n);
verif(d.tables.Prestataires.length === 10 && P('Autre'), '9 vrais prestataires + « Autre » (les 13 fictifs sont remplacés)');
verif(P('ENCRES EXEMPLE').siteWeb === 'https://www.encres-exemple.example' && P('ENCRES EXEMPLE').email === '' && P('ENCRES EXEMPLE').telephone === '', 'site web rangé dans « Site web », « sans » → téléphone vide');
verif(P('INFORMATIQUE EXEMPLE').siteWeb === 'informatique-exemple.example' && P('INFORMATIQUE EXEMPLE').portable === '06 00 00 00 08', 'portable importé ; « …exemple.example » sans @ → site web');
verif(P('ASSURANCE EXEMPLE').codePostal === '79038' && P('ASSURANCE EXEMPLE').ville === 'Niort Cedex 9' && P('ASSURANCE EXEMPLE').objet === 'Assurance Locative Club N° Societaire : 0000000x', '« 79038 cedex9 » → 79038, Niort Cedex 9 ; retours à la ligne retirés');
verif(P('BANQUE EXEMPLE').objet === 'Gestion bancaire - Conseiller Jean Exemple' && P('AUTOCARS EXEMPLE').raisonSociale === 'AUTOCARS EXEMPLE', 'espaces en trop retirés');
const dom = (n) => P(n).activite;
verif(dom('AUTOCARS EXEMPLE') === 'Transport' && dom('ENCRES EXEMPLE') === 'Fournitures / matériel' && dom('CAMPINGS EXEMPLE') === 'Hébergement / mobil-home' && dom('MOBIL EXEMPLE') === 'Hébergement / mobil-home' &&
  dom('TRAITEUR EXEMPLE') === 'Restauration / traiteur' && dom('ASSURANCE EXEMPLE') === 'Assurance' && dom('IMPRIMERIE EXEMPLE') === 'Impression / communication' && dom('BANQUE EXEMPLE') === 'Autre',
  'activité (domaine) déduite de l\'objet : Transport, Fournitures, Hébergement, Restauration, Assurance, Impression, Autre');
const ids = d.tables.Prestataires.map(p => p.id);
const depApres = d.tables.Depenses.filter(x => x.prestataireId && x.prestataireId !== 'PRE-000');
verif(d.tables.Depenses.every(x => !x.prestataireId || ids.includes(x.prestataireId)) && depApres.length >= depAvant * 0.8, 'dépenses d\'entraînement rattachées aux nouveaux prestataires (' + depApres.length + ' / ' + depAvant + '), aucun lien cassé');
verif(d.tables.Depenses.filter(x => x.prestataireId === P('AUTOCARS EXEMPLE').id).length > 0, 'les dépenses de car fictives vont au vrai transporteur');
verif(d.prestatairesReels && d.prestatairesReels.nb === 9 && d.avertissements.length === 0, 'outil marqué « prestataires réels » (9), aucun avertissement');
r = appel('reinitialiserDonnees');
d = r.donnees;
verif(/9 prestataires réels ont été conservés/.test(r.message) && d.tables.Prestataires.length === 10 && !d.tables.Prestataires.some(p => /Hurepoix|Pins Bleus/.test(p.raisonSociale)), 'réinitialisation : les vrais prestataires sont conservés, les fictifs ne reviennent pas');
verif(d.tables.Depenses.every(x => !x.prestataireId || ids.includes(x.prestataireId)) && d.tables.Depenses.some(x => x.prestataireId === P('AUTOCARS EXEMPLE').id), 'dépenses d\'entraînement rechargées et rattachées aux vrais prestataires');
verif(d.tables.MobilHome.every(m => !m.campingId || ids.includes(m.campingId)), 'locations de mobil-home : camping = un vrai camping');
G('setup()');
d = appel('chargerTout');
verif(d.tables.Prestataires.length === 10 && d.avertissements.length === 0, 'setup relancé : vrais prestataires intacts');

console.log('\n' + ok + ' vérification(s) réussie(s), ' + ko + ' échec(s).');
process.exit(ko ? 1 : 0);
