/**
 * test_serveur_controle.js — contrôle automatique des fichiers recopiés (lot 9).
 * setup() doit s'arrêter, avec un message clair, si un fichier est absent, incomplet,
 * collé à la place d'un autre ou resté dans une ancienne version ; et passer sinon.
 * Lancement : node outils/test_serveur_controle.js
 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const GAS = path.join(__dirname, '..', 'apps_script');
const GS = ['Donnees.gs', 'Code.gs', 'DonneesFictives.gs', 'Automatisations.gs', 'Import.gs'];
let ok = 0, ko = 0;
const verif = (c, l) => { if (c) { ok++; console.info('  ✔ ' + l); } else { ko++; console.info('  ✘ ' + l); } };

/** Projet simulé : sources .gs (modifiables) et sources HTML (modifiables) chargées dans le simulateur. */
function projet(modifGs, modifHtml, sansHtml) {
  const c = vm.createContext({ console: { log() {}, warn() {}, error() {} }, Buffer });
  vm.runInContext(fs.readFileSync(path.join(__dirname, 'faux_gas.js'), 'utf8'), c);
  vm.runInContext('FauxGAS.installer(globalThis)', c);
  if (!sansHtml) {
    const html = {};
    fs.readdirSync(GAS).filter(f => f.endsWith('.html')).forEach(f => {
      let t = fs.readFileSync(path.join(GAS, f), 'utf8');
      if (modifHtml && modifHtml[f] !== undefined) t = modifHtml[f](t);
      if (t !== null) html[f.replace(/\.html$/, '')] = t;
    });
    c.FauxGAS.fichiersHtml = html;
    // Apps Script lève une erreur pour un fichier HTML absent du projet
    const orig = c.HtmlService.createHtmlOutputFromFile;
    c.HtmlService.createHtmlOutputFromFile = (nom) => { if (!(nom in html)) throw new Error('No HTML file named ' + nom); return orig(nom); };
  }
  GS.forEach(f => {
    let t = fs.readFileSync(path.join(GAS, f), 'utf8');
    if (modifGs && modifGs[f] !== undefined) t = modifGs[f](t);
    if (t !== null) vm.runInContext(t, c, { filename: f });
  });
  return c;
}
function setupMessage(c) {
  try { vm.runInContext('setup()', c); return ''; } catch (e) { return e.message; }
}
const lire = (f) => fs.readFileSync(path.join(GAS, f), 'utf8');

console.log('\n1. Fichiers conformes');
let c = projet();
let m = setupMessage(c);
verif(m === '' && /complets et à jour/.test(vm.runInContext('verifierFichiers()', c)), 'setup passe ; verifierFichiers : « ' + vm.runInContext('verifierFichiers()', c) + ' »');
verif(/21 fichiers|20 fichiers/.test(vm.runInContext('verifierFichiers()', c)), 'tous les fichiers .gs et .html contrôlés');
verif(vm.runInContext("include('Logo')", c).startsWith('data:image/png;base64,') && !/Fin du fichier/.test(vm.runInContext("include('Logo')", c)), 'include() retire la marque de fin (logo utilisable)');

console.log('\n2. Le cas du 14/11 : Import.gs contient un autre fichier');
c = projet({ 'Import.gs': () => lire('Automatisations.gs') });
m = setupMessage(c);
verif(/Import\.gs : marque de fin absente/.test(m) && !/ReferenceError/.test(m), 'setup s\'arrête sur « Import.gs : marque de fin absente… » au lieu de « ReferenceError »');
verif(/Recopiez ces fichiers/.test(m) && /1 problème/.test(m), 'message : un seul problème, consigne pour corriger');

console.log('\n3. Collage incomplet, ancienne version, fichier vide');
// collage arrêté en cours de fichier, à la fin d'une fonction (sinon Apps Script refuse déjà d'enregistrer : erreur de syntaxe)
c = projet({ 'Donnees.gs': (t) => t.slice(0, t.lastIndexOf('\n}\n', Math.floor(t.length * 0.6)) + 3) });
verif(/Donnees\.gs : marque de fin absente/.test(setupMessage(c)), 'Donnees.gs tronqué : marque de fin absente');
c = projet({ 'Automatisations.gs': (t) => t.replace(/var EMPREINTE_AUTOMATISATIONS_GS = '[0-9a-f]+'/, "var EMPREINTE_AUTOMATISATIONS_GS = '00000000'") });
verif(/Automatisations\.gs : ce n'est pas la version attendue/.test(setupMessage(c)), 'Automatisations.gs d\'une autre version : « pas la version attendue »');

console.log('\n4. Fichiers HTML (relus et recalculés)');
c = projet(null, { 'Js_Activites.html': (t) => t.replace('function actNouvelle()', 'function actNouvelle( )') });
m = setupMessage(c);
verif(/Js_Activites\.html : contenu différent/.test(m), 'une ligne modifiée dans Js_Activites.html : détectée');
c = projet(null, { 'Js_Adherents.html': (t) => t.split('\n').slice(0, 200).join('\n') });
verif(/Js_Adherents\.html : marque de fin absente/.test(setupMessage(c)), 'Js_Adherents.html tronqué : marque de fin absente');
c = projet(null, { 'Styles.html': () => lire('Js_Calendrier.html') });
verif(/Styles\.html : contient le fichier Js_Calendrier\.html/.test(setupMessage(c)), 'Styles.html rempli avec Js_Calendrier.html : mauvais fichier signalé');
c = projet(null, { 'Js_NAS.html': () => null });
verif(/Js_NAS\.html : fichier absent/.test(setupMessage(c)), 'Js_NAS.html absent du projet : signalé');
c = projet(null, { 'Js_Budget.html': (t) => t.replace(/\n/g, '\r\n') + '\r\n\r\n   ' });
verif(setupMessage(c) === '', 'fins de ligne Windows et lignes vides finales : tolérées');

console.log('\n5. Plusieurs problèmes, et rien n\'est modifié dans le classeur');
c = projet({ 'Import.gs': () => '' }, { 'Js_Import.html': (t) => t.slice(0, 1000) });
m = setupMessage(c);
verif(/2 problème\(s\)/.test(m) && /Import\.gs/.test(m) && /Js_Import\.html/.test(m), 'deux fichiers signalés en une fois');
verif(!vm.runInContext("SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Adherents')", c), 'aucun onglet créé : le contrôle passe avant toute écriture');

console.log('\n6. Le cas du 05/12 : Google retire les commentaires HTML de getContent()');
{
  // l'ancien Code.gs (lot 9 livré le 03/12) lisait les .html avec getContent() : les 15 marques de fin disparaissaient
  const ancien = projet({ 'Code.gs': () => fs.readFileSync(path.join(__dirname, 'reference_lot9', 'Code.gs'), 'utf8') });
  const mAncien = setupMessage(ancien);
  verif((mAncien.match(/\.html : marque de fin absente/g) || []).length === 15 && /Logo\.html : marque de fin absente/.test(mAncien), 'ancien Code.gs + simulateur fidèle : le message du 05/12 est reproduit (15 fichiers HTML « marque de fin absente »)');
  verif(setupMessage(projet()) === '', 'Code.gs corrigé (texte brut, getRawContent) : setup passe avec les mêmes fichiers');
  // filet de sécurité : si un compte ne laissait lire aucune marque HTML, on ne bloque plus (avertissement)
  const sansBrut = projet();
  sansBrut.HtmlService.createTemplateFromFile = (nom) => ({ getRawContent: () => sansBrut.HtmlService.createHtmlOutputFromFile(nom).getContent() });
  const ms = setupMessage(sansBrut);
  verif(ms === '' && /illisibles/.test(vm.runInContext('verifierFichiers()', sansBrut)), 'aucune marque HTML lisible sur le compte : setup ne bloque pas, avertissement « seuls les .gs contrôlés »');
  const unSeul = projet(null, { 'Js_Budget.html': (t) => t.split('\n').slice(0, 50).join('\n') });
  verif(/Js_Budget\.html : marque de fin absente/.test(setupMessage(unSeul)), 'un seul fichier HTML mal collé : toujours bloqué et signalé');
}

console.log('\n7. Empreintes du dépôt à jour');
const r = require('child_process').spawnSync('python3', [path.join(__dirname, 'empreintes.py'), '--verifier'], { encoding: 'utf8' });
verif(r.status === 0, 'outils/empreintes.py --verifier : ' + (r.stdout || r.stderr).trim());

console.log('\n' + ok + ' vérification(s) réussie(s), ' + ko + ' échec(s).');
process.exit(ko ? 1 : 0);
