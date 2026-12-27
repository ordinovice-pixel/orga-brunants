/**
 * =====================================================================
 *  Code.gs — Point d'entrée de l'outil de gestion « Les Brunants »
 * =====================================================================
 *  - doGet()   : affiche l'application web (une seule page à onglets)
 *  - include() : assemble les fichiers HTML (styles, logo, scripts par rubrique)
 *  - setup()   : installe OU répare le classeur. Peut être relancé sans risque :
 *                il ne duplique jamais les données et ne supprime rien.
 *  - onOpen()  : ajoute le menu « Brunants » dans le classeur Google Sheets
 * =====================================================================
 */

var NOM_CLASSEUR = 'Brunants_Donnees';
var NOM_DOSSIER = 'Outil_Brunants';
var NOM_DOSSIER_SAUVEGARDES = 'Sauvegardes';
var NOM_DOSSIER_FICHES = 'Fiches_inscription';
var NOM_DOSSIER_PIECES = 'Pieces_jointes';   // lot 8 : fiches et plaquettes jointes aux annonces
var NOM_DOSSIER_ACTIVITES = 'Activites';   // lot 9 : un dossier par activité (fiche d'inscription, plaquette…)
var NOM_DOSSIER_MAILLON = 'Maillon';   // lot 11 : numéros du Maillon (PDF) et images des mails
var NB_LIGNES_PREPAREES = 1000;   // lignes formatées à l'avance dans chaque onglet

/* =====================================================================
 *  APPLICATION WEB
 * ===================================================================== */

function doGet(e) {
  try {
    classeur_();   // vérifie que la personne connectée a bien accès au classeur
  } catch (err) {
    return HtmlService.createHtmlOutput(
      '<div style="font-family:Calibri,Arial,sans-serif;font-size:16px;max-width:560px;margin:60px auto;' +
      'padding:24px;border-left:4px solid #C0392B;background:#FDEDEC;color:#1C2833">' +
      '<h2 style="color:#1A5276;margin-top:0">Les Brunants — Outil de gestion</h2>' +
      '<p>' + echapperHtml_(err.message) + '</p></div>')
      .setTitle('Les Brunants — accès refusé');
  }
  return HtmlService.createTemplateFromFile('Index').evaluate()
    .setTitle('Les Brunants — Outil de gestion')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/* =====================================================================
 *  CONTRÔLE DES FICHIERS RECOPIÉS (depuis le lot 9)
 *  Chaque fichier se termine par une « marque de fin » qui porte son nom et son empreinte.
 *  setup() commence par vérifier que chaque fichier est présent, complet (marque de fin
 *  trouvée), à sa place (sa propre marque, pas celle d'un autre) et dans la version attendue.
 *  Les fichiers .html sont relus et leur empreinte recalculée ; les fichiers .gs ne peuvent
 *  pas être relus par le script : on vérifie leur marque de fin.
 * ===================================================================== */
// <empreintes> — tenu à jour par outils/empreintes.py : ne pas modifier à la main
var EMPREINTES_FICHIERS_ = {
  'Automatisations.gs': 'dc433a15',
  'Donnees.gs': 'b4e5736c',
  'DonneesFictives.gs': '9169b3c6',
  'Import.gs': 'fd7d0595',
  'Index.html': '28ad03c9',
  'Js_AG.html': '39c6980a',
  'Js_Activites.html': '9082f05c',
  'Js_Adherents.html': 'ae39c8b9',
  'Js_Administration.html': 'bc583ea9',
  'Js_Budget.html': 'baeeb924',
  'Js_Calendrier.html': 'df1d12b7',
  'Js_Commun.html': 'e3bdd506',
  'Js_Import.html': '636a166e',
  'Js_NAS.html': 'c037944a',
  'Js_Prestataires.html': '42cd18f3',
  'Js_Procedures.html': 'fdff93f8',
  'Js_TableauDeBord.html': 'dd072aa2',
  'Logo.html': '2cc2bba9',
  'Styles.html': '1a3eb6a4'
};
// </empreintes>

/** À lancer seul depuis l'éditeur (fonction « verifierFichiers ») : compte rendu sans rien modifier. */
function verifierFichiers() {
  var r = controleInstallation_(false);
  Logger.log(r.message);
  return r.message;
}

/** Normalisation commune avec outils/empreintes.py (fins de ligne, espaces de fin, lignes vides finales). */
function normaliserPourEmpreinte_(t) {
  return String(t).replace(/\r\n?/g, '\n').split('\n').map(function (l) { return l.replace(/\s+$/, ''); }).join('\n').replace(/\n+$/, '');
}
function empreinte_(t) {
  var octets = Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, t, Utilities.Charset.UTF_8);
  return octets.map(function (o) { return ('0' + ((o + 256) % 256).toString(16)).slice(-2); }).join('').slice(0, 8);
}

/**
 * Vérifie les fichiers du projet. bloquer = true (setup) : s'arrête avec la liste des fichiers à recopier.
 * Renvoie { ok, problemes, message }.
 */
function controleInstallation_(bloquer) {
  // issue de secours : propriété du script CONTROLE_FICHIERS = desactive (Paramètres du projet → Propriétés du script)
  if (PropertiesService.getScriptProperties().getProperty('CONTROLE_FICHIERS') === 'desactive') {
    return { ok: true, problemes: [], message: 'Contrôle des fichiers désactivé (propriété CONTROLE_FICHIERS).' };
  }
  var problemes = [], htmlVerifies = 0, htmlDifferents = [], htmlSansMarque = [];
  var attendus = Object.keys(EMPREINTES_FICHIERS_).concat(['Code.gs']);
  attendus.forEach(function (fichier) {
    var attendue = EMPREINTES_FICHIERS_[fichier];
    if (/\.gs$/.test(fichier)) {
      // la marque d'un fichier .gs est une variable globale « EMPREINTE_… » : absente = fin du fichier absente
      var v, nomVar = 'EMPREINTE_' + fichier.toUpperCase().replace(/[^A-Z0-9]/g, '_');
      try { v = eval(nomVar); } catch (e) { v = undefined; }   // nom fabriqué ici (lettres, chiffres, _) : jamais de texte extérieur
      if (v === undefined) problemes.push(fichier + ' : marque de fin absente — fichier incomplet, absent, ou rempli avec le contenu d\'un autre fichier.');
      else if (attendue && v !== attendue) problemes.push(fichier + ' : ce n\'est pas la version attendue (ancienne version, ou fichier modifié).');
      return;
    }
    var nom = fichier.replace(/\.html$/, ''), contenu;
    // texte BRUT du fichier : getContent() renvoie le HTML sans ses commentaires, donc sans la marque de fin (05/12)
    try { contenu = HtmlService.createTemplateFromFile(nom).getRawContent(); }
    catch (e) { problemes.push(fichier + ' : fichier absent du projet.'); return; }
    if (typeof FauxGAS !== 'undefined' && !(FauxGAS.fichiersHtml || {})[nom]) return;   // simulateur sans les sources HTML
    var lignes = normaliserPourEmpreinte_(contenu).split('\n');
    var derniere = lignes.pop();
    var m = /^<!-- Fin du fichier (.+) · empreinte ([0-9a-f]*) -->$/.exec(derniere || '');
    if (!m) { htmlSansMarque.push(fichier); problemes.push(fichier + ' : marque de fin absente — fichier incomplet, ou rempli avec un autre contenu.'); return; }
    if (m[1] !== fichier) { problemes.push(fichier + ' : contient le fichier ' + m[1] + ' (mauvais fichier collé).'); return; }
    htmlVerifies++;
    if (empreinte_(normaliserPourEmpreinte_(lignes.join('\n'))) !== attendue) htmlDifferents.push(fichier);
  });
  // si AUCUN fichier HTML ne montre sa marque alors que les .gs sont bons, c'est la relecture des .html qui n'est pas
  // possible sur ce compte (pas 15 collages ratés à la fois) : on ne bloque pas, on le signale
  var avertissement = '';
  var nbHtml = attendus.filter(function (f) { return /\.html$/.test(f); }).length;
  if (htmlSansMarque.length === nbHtml && nbHtml > 3 && problemes.length === nbHtml) {
    problemes = [];
    avertissement = 'Marques de fin des fichiers HTML illisibles sur ce compte : seuls les fichiers .gs ont été contrôlés.';
  }
  if (htmlDifferents.length && htmlDifferents.length === htmlVerifies && htmlVerifies > 3) {
    avertissement = 'Empreintes HTML non vérifiables sur ce compte (marques de fin correctes).';
  } else {
    htmlDifferents.forEach(function (f) { problemes.push(f + ' : contenu différent de l\'original (ancienne version, collage partiel ou ligne modifiée).'); });
  }
  var total = attendus.length;
  var message = problemes.length ?
    'Contrôle des fichiers : ' + problemes.length + ' problème(s) sur ' + total + ' fichiers.\n- ' + problemes.join('\n- ') +
      '\nRecopiez ces fichiers depuis l\'assistant (bouton « 🔎 Vérifier le collage »), enregistrez, puis relancez setup.' :
    'Contrôle des fichiers : ' + total + ' fichiers complets et à jour.' + (avertissement ? ' ' + avertissement : '');
  if (bloquer && problemes.length) throw new Error(message);
  if (bloquer) Logger.log(message);
  return { ok: !problemes.length, problemes: problemes, message: message };
}

/** Insère le contenu d'un fichier HTML du projet (utilisé dans Index.html). */
function include(nom) {
  return retirerMarqueFin_(HtmlService.createHtmlOutputFromFile(nom).getContent());
}
/** Retire la marque de fin « <!-- Fin du fichier … --> » (indispensable pour Logo, qui est une adresse data:). */
function retirerMarqueFin_(t) {
  return String(t).replace(/\s*<!-- Fin du fichier [^>]* -->\s*$/, '');
}

function echapperHtml_(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/* =====================================================================
 *  MENU DANS LE CLASSEUR
 * ===================================================================== */

function onOpen() {
  if (estCopieTest_(SpreadsheetApp.getActiveSpreadsheet())) {
    // copie fabriquée par le test d'import : l'outil ne doit pas y travailler
    SpreadsheetApp.getUi().createMenu('Brunants (copie de test)')
      .addItem('À propos de cette copie', 'menuInfoCopieTest')
      .addToUi();
    return;
  }
  SpreadsheetApp.getUi().createMenu('Brunants')
    .addItem("Ouvrir l'outil de gestion", 'menuOuvrirOutil')
    .addItem('Sauvegarder maintenant', 'menuSauvegarder')
    .addSeparator()
    .addItem('Installer / réparer (setup)', 'menuSetup')
    .addToUi();
}

function menuInfoCopieTest() {
  SpreadsheetApp.getUi().alert('Copie de test d\'import',
    'Ce classeur est une copie fabriquée par « Tester l\'import des adhérents ». Il sert seulement à vérifier le résultat de l\'import ' +
    '(onglet Rapport_import et onglet Adherents). Vous pouvez le supprimer quand vous voulez : l\'outil ne l\'utilise pas.',
    SpreadsheetApp.getUi().ButtonSet.OK);
}

function menuOuvrirOutil() {
  var ui = SpreadsheetApp.getUi();
  var url = ScriptApp.getService().getUrl();
  if (!url) {
    ui.alert("L'application web n'est pas encore déployée.\nDans l'éditeur Apps Script : Déployer > Nouveau déploiement > Application Web.");
    return;
  }
  var html = HtmlService.createHtmlOutput(
    '<p style="font-family:Calibri,Arial;font-size:15px"><a href="' + url + '" target="_blank">' +
    'Ouvrir l\'outil de gestion Les Brunants</a></p>').setWidth(360).setHeight(90);
  ui.showModalDialog(html, 'Outil de gestion');
}

/** Menu du classeur : ici la personne regarde le classeur, l'alerte est donc visible. */
function menuSetup() {
  SpreadsheetApp.getUi().alert(setup());
}

function menuSauvegarder() {
  var res = avecVerrou_(function () { return effectuerSauvegarde_('Manuelle (menu du classeur)'); });
  SpreadsheetApp.getUi().alert(res.message);
}

/* =====================================================================
 *  INSTALLATION / RÉPARATION
 * ===================================================================== */

/**
 * À lancer depuis l'éditeur Apps Script (bouton ▶ Exécuter, fonction « setup »).
 *  1. renomme le classeur en Brunants_Donnees et le range dans Outil_Brunants/
 *  2. crée les sous-dossiers Sauvegardes/ et Fiches_inscription/
 *  3. crée les onglets manquants, les en-têtes, les listes déroulantes et les formats
 *  4. charge les données de départ dans les onglets encore vides (jamais de doublon)
 *  5. installe la sauvegarde automatique du 1er de chaque mois
 */
function setup() {
  controleInstallation_(true);   // avant tout : les fichiers recopiés sont-ils complets et à jour ?
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) {
    var idConnu = PropertiesService.getScriptProperties().getProperty('ID_CLASSEUR');
    if (idConnu) ss = SpreadsheetApp.openById(idConnu);
  }
  if (!ss) throw new Error('Ouvrez l\'éditeur depuis le classeur (Extensions > Apps Script) puis relancez setup().');
  if (estCopieTest_(ss)) throw new Error('Ce classeur est une copie de test d\'import : setup() ne doit pas y être lancé.');
  var rapport = [];

  // 1. Classeur : nom, fuseau horaire, paramètres régionaux français
  if (ss.getName() !== NOM_CLASSEUR) { ss.rename(NOM_CLASSEUR); rapport.push('Classeur renommé « ' + NOM_CLASSEUR + ' ».'); }
  ss.setSpreadsheetTimeZone('Europe/Paris');
  try { ss.setSpreadsheetLocale('fr_FR'); } catch (e) { /* sans gravité */ }

  // 2. Dossiers sur le Drive
  var props = PropertiesService.getScriptProperties();
  var fichier = DriveApp.getFileById(ss.getId());
  // Outil_Brunants est créé LÀ OÙ SE TROUVE LE CLASSEUR (ex. dans le dossier « Brunants »),
  // pas à la racine du Drive. Si le classeur est déjà dans Outil_Brunants, on garde ce dossier.
  var parentActuel = premierParent_(fichier);
  var racine = dossierMemorise_(props, 'ID_DOSSIER') ||
    (parentActuel && parentActuel.getName() === NOM_DOSSIER ? parentActuel
      : sousDossier_(parentActuel || DriveApp.getRootFolder(), NOM_DOSSIER));
  var sauvegardes = dossierMemorise_(props, 'ID_SAUVEGARDES') || sousDossier_(racine, NOM_DOSSIER_SAUVEGARDES);
  var fiches = dossierMemorise_(props, 'ID_FICHES') || sousDossier_(racine, NOM_DOSSIER_FICHES);
  if (!estDansDossier_(fichier, racine)) {
    fichier.moveTo(racine);
    rapport.push('Classeur rangé dans le dossier « ' + NOM_DOSSIER + ' ».');
  }
  rapport.push('Emplacement sur le Drive : ' + cheminDossier_(racine) + ' (compte ' + Session.getEffectiveUser().getEmail() + ').');
  props.setProperties({
    ID_CLASSEUR: ss.getId(), ID_DOSSIER: racine.getId(),
    ID_SAUVEGARDES: sauvegardes.getId(), ID_FICHES: fiches.getId()
  });

  // 3. Onglets : d'abord tous les en-têtes, ensuite la mise en forme
  //    (les listes déroulantes de catégories pointent vers l'onglet Categories)
  var position = 0;
  TABLES_DONNEES.forEach(function (nom) {
    var res = preparerEntetes_(ss, nom, SCHEMA[nom].champs.map(function (c) { return c.titre; }), position++);
    if (res) rapport.push(res);
  });
  var resP = preparerEntetes_(ss, 'Parametres', TITRES_PARAMETRES, position++);
  if (resP) rapport.push(resP);
  var resJ = preparerEntetes_(ss, 'Journal', TITRES_JOURNAL, position++);
  if (resJ) rapport.push(resJ);
  TABLES_DONNEES.forEach(function (nom) { mettreEnFormeTable_(ss, nom); });
  preparerParametres_(ss, rapport);
  mettreEnFormeJournal_(ss);
  supprimerFeuillesParDefaut_(ss);

  // 4. Données de départ (seulement dans les onglets vides)
  var ctx = contexte_(ss);
  chargerDonneesDeDepart_(ss, ctx, rapport);
  marquerAnnoncesAnterieures_(ss, ctx, props, rapport);
  miseAJourLot9_(ss, ctx, props, rapport);
  miseAJourLot10_(ss, ctx, props, rapport);
  miseAJourLot11_(ss, ctx, props, rapport);
  // lot 6b : un classeur qui a encore les anciennes catégories provisoires doit être réinitialisé
  var catsActuelles = lireTable_(ss, 'Categories', [], ctx);
  completerCategoriesBureau_(ss, ctx, catsActuelles, rapport);
  if (catsActuelles.length && !catsActuelles.some(function (c) { return CATEGORIES_BUDGET.indexOf(c.categorie) >= 0; })) {
    rapport.push('⚠️ ATTENTION : les catégories du classeur sont encore les anciennes catégories provisoires. Dans l\'outil : ' +
      'Administration → Réinitialiser les données d\'entraînement, pour charger les catégories du bureau et reclasser les données d\'entraînement.');
  }

  // 5. Sauvegarde automatique mensuelle
  installerDeclencheurs_();
  rapport.push('Sauvegarde automatique programmée le 1er de chaque mois vers 2 h.');
  rapport.push('Annonces programmées et relances des activités vérifiées tous les quarts d\'heure.');

  journaliser_(ss, 'Installation', 'Classeur', '', 'setup() — ' + rapport.length + ' opération(s)');
  var texte = 'Installation terminée.\n- ' + rapport.join('\n- ');
  Logger.log(texte);
  // Pas de fenêtre bloquante ici : lancé depuis l'éditeur, une alerte attendrait un clic
  // dans l'onglet du classeur et ferait expirer l'exécution (6 min). Simple bulle non bloquante.
  try { ss.toast('Installation terminée — détail dans le journal d\'exécution.', 'Brunants', 10); } catch (e) { /* sans gravité */ }
  return texte;
}

/**
 * Lot 7 (décisions du 22/10/2026) sur un classeur qui a déjà les catégories du bureau :
 * ajoute « 8.3 Dons » et retire « maintenance informatique » du descriptif de 7.2 (si le texte n'a pas été retouché).
 * Les dons déjà saisis ne sont pas déplacés (à faire à la main, ou par la réinitialisation en mode entraînement).
 */
function completerCategoriesBureau_(ss, ctx, cats, rapport) {
  if (!cats.some(function (c) { return CATEGORIES_BUDGET.indexOf(c.categorie) >= 0; })) return;
  var aAjouter = categoriesDeDepart_().filter(function (n) {
    return n.sousCategorie === '8.3 Dons' && !cats.some(function (c) { return c.categorie === n.categorie && c.sousCategorie === n.sousCategorie; });
  });
  if (aAjouter.length) {
    var fc = ss.getSheetByName('Categories'), base = baseId_('Categories', aAjouter[0]), num = numeroMax_(fc, 'Categories', base);
    aAjouter.forEach(function (o) { o.id = formaterId_('Categories', base, ++num); });   // à la suite des ID existants
    ecrireLignesDeDepart_(ss, ctx, 'Categories', aAjouter);
    rapport.push('Catégories : sous-catégorie « 8.3 Dons » ajoutée.');
  }
  // lot 8 (CR du 10/11/2026) : 7.5 « Local et logistique » devient « Intendance », nouvelle 7.8 « Équipement du club »
  var c75 = cats.filter(function (c) { return c.categorie === '7. Fonctionnement association' && c.sousCategorie === '7.5 Local et logistique'; })[0];
  var nouveaux75 = categoriesDeDepart_().filter(function (n) { return n.sousCategorie === '7.5 Intendance'; })[0];
  if (c75 && !cats.some(function (c) { return c.sousCategorie === '7.5 Intendance'; })) {
    var maj = { categorie: c75.categorie, sousCategorie: nouveaux75.sousCategorie,
                descriptif: c75.descriptif === 'Intendance et équipements du club.' || !c75.descriptif ? nouveaux75.descriptif : c75.descriptif };
    var fc5 = ss.getSheetByName('Categories'), v5 = fc5.getDataRange().getValues(), carte5 = carteColonnes_(v5[0], SCHEMA.Categories);
    var l5 = ligneParId_(v5, carte5.id, c75.id);
    if (l5 > 0) {
      fc5.getRange(l5, carte5.sousCategorie + 1).setValue(maj.sousCategorie);
      if (carte5.descriptif >= 0) fc5.getRange(l5, carte5.descriptif + 1).setValue(maj.descriptif);
      var report5 = reporterRenommageCategorie_(ss, ctx, c75, Object.assign({}, c75, maj));
      rapport.push('Catégories : « 7.5 Local et logistique » renommée « 7.5 Intendance ».' + report5);
    }
  }
  var a78 = categoriesDeDepart_().filter(function (n) {
    return n.sousCategorie === '7.8 Équipement du club' && !cats.some(function (c) { return c.sousCategorie === n.sousCategorie; });
  });
  if (a78.length) {
    var fc8 = ss.getSheetByName('Categories'), base8 = baseId_('Categories', a78[0]), num8 = numeroMax_(fc8, 'Categories', base8);
    a78.forEach(function (o) { o.id = formaterId_('Categories', base8, ++num8); });
    ecrireLignesDeDepart_(ss, ctx, 'Categories', a78);
    rapport.push('Catégories : sous-catégorie « 7.8 Équipement du club » ajoutée.');
  }
  // lot 10 (CR du 09/12/2026) : nouvelle sous-catégorie de recettes « 8.4 Placements et intérêts »
  var a84 = categoriesDeDepart_().filter(function (n) {
    return n.sousCategorie === '8.4 Placements et intérêts' && !cats.some(function (c) { return /^8\.4(\D|$)/.test(String(c.sousCategorie || '')); });
  });
  if (a84.length) {
    var fc84 = ss.getSheetByName('Categories'), base84 = baseId_('Categories', a84[0]), num84 = numeroMax_(fc84, 'Categories', base84);
    a84.forEach(function (o) { o.id = formaterId_('Categories', base84, ++num84); });
    ecrireLignesDeDepart_(ss, ctx, 'Categories', a84);
    rapport.push('Catégories : sous-catégorie « 8.4 Placements et intérêts » ajoutée.');
  }
  var ancien72 = 'Frais bancaires (Crédit Mutuel), assurances (MAIF), maintenance informatique, études et développement de nos outils.';
  var c72 = cats.filter(function (c) { return c.sousCategorie === '7.2 Gestion administrative et financière' && c.descriptif === ancien72; })[0];
  if (c72) {
    var nouveau = categoriesDeDepart_().filter(function (n) { return n.sousCategorie === c72.sousCategorie; })[0].descriptif;
    var f = ss.getSheetByName('Categories');
    var v = f.getDataRange().getValues();
    var carte = carteColonnes_(v[0], SCHEMA.Categories);
    for (var i = 1; i < v.length; i++) if (String(v[i][carte.id]) === c72.id) f.getRange(i + 1, carte.descriptif + 1).setValue(nouveau);
    rapport.push('Catégories : descriptif de 7.2 mis à jour (maintenance informatique en 7.7).');
  }
}

/**
 * Lot 8 : les activités enregistrées avant la mise à jour ont déjà eu leur annonce (envoyée à la création).
 * On le note une fois pour toutes, pour que les envois programmés ne les annoncent pas une seconde fois.
 */
function marquerAnnoncesAnterieures_(ss, ctx, props, rapport) {
  if (props.getProperty('LOT8_ANNONCES_MARQUEES')) return;
  var f = ss.getSheetByName('Activites');
  var v = f.getDataRange().getValues();
  var carte = carteColonnes_(v[0], SCHEMA.Activites);
  var n = 0;
  if (carte.annonceEnvoyee >= 0 && carte.relanceEnvoyee >= 0) {
    for (var i = 1; i < v.length; i++) {
      if (!String(v[i][carte.id]).trim()) continue;
      var change = false;
      if (estVide_(v[i][carte.annonceEnvoyee])) { v[i][carte.annonceEnvoyee] = 'Avant le lot 8 (annonce à la création)'; change = true; }
      if (estVide_(v[i][carte.relanceEnvoyee])) { v[i][carte.relanceEnvoyee] = 'Sans objet (avant le lot 8)'; change = true; }
      if (change) n++;
    }
    if (n) f.getRange(1, 1, v.length, v[0].length).setValues(v);
  }
  props.setProperty('LOT8_ANNONCES_MARQUEES', new Date().toISOString());
  if (n) rapport.push('Activités : ' + n + ' activité(s) existante(s) marquée(s) « déjà annoncée(s) » (aucun mail ne repartira pour elles).');
}

function dossierMemorise_(props, cle) {
  var id = props.getProperty(cle);
  if (!id) return null;
  try {
    var d = DriveApp.getFolderById(id);
    return d.isTrashed() ? null : d;
  } catch (e) {
    return null;
  }
}

function sousDossier_(parent, nom) {
  var it = parent.getFoldersByName(nom);
  while (it.hasNext()) {
    var d = it.next();
    if (!d.isTrashed()) return d;
  }
  return parent.createFolder(nom);
}

function premierParent_(fichier) {
  var parents = fichier.getParents();
  return parents.hasNext() ? parents.next() : null;
}

/** Chemin lisible d'un dossier, ex. « Mon Drive / Brunants / Outil_Brunants ». */
function cheminDossier_(dossier) {
  var noms = [];
  var d = dossier;
  for (var i = 0; d && i < 10; i++) {
    noms.unshift(d.getName());
    var p = d.getParents();
    d = p.hasNext() ? p.next() : null;
  }
  return noms.join(' / ');
}

function estDansDossier_(fichier, dossier) {
  var parents = fichier.getParents();
  while (parents.hasNext()) if (parents.next().getId() === dossier.getId()) return true;
  return false;
}

/**
 * Crée l'onglet s'il manque, écrit les en-têtes s'il est vide,
 * ou ajoute en fin de ligne 1 les colonnes manquantes (sans toucher aux autres).
 */
function preparerEntetes_(ss, nom, titres, position) {
  var feuille = ss.getSheetByName(nom);
  var message = '';
  if (!feuille) {
    feuille = ss.insertSheet(nom, Math.min(position, ss.getSheets().length));
    message = 'Onglet « ' + nom + ' » créé.';
  }
  var nbCol = feuille.getLastColumn();
  var entetes = nbCol ? feuille.getRange(1, 1, 1, nbCol).getValues()[0] : [];
  if (entetes.every(estVide_)) {
    feuille.getRange(1, 1, 1, titres.length).setValues([titres]);
    return message;
  }
  var normes = entetes.map(normaliserEntete_);
  var manquants = titres.filter(function (t) { return normes.indexOf(normaliserEntete_(t)) < 0; });
  if (SCHEMA[nom]) {   // une colonne retrouvée par sa clé technique n'est pas « manquante »
    var carte = carteColonnes_(entetes, SCHEMA[nom]);
    // colonne trouvée sous un ancien titre : on écrit le nouveau titre dans l'en-tête
    SCHEMA[nom].champs.forEach(function (c) {
      var i = carte[c.cle];
      if (i >= 0 && c.anciensTitres && normaliserEntete_(entetes[i]) !== normaliserEntete_(c.titre)) {
        feuille.getRange(1, i + 1).setValue(c.titre);
        message += (message ? ' ' : '') + 'Onglet « ' + nom + ' » : colonne « ' + entetes[i] + ' » renommée « ' + c.titre + ' ».';
      }
    });
    manquants = SCHEMA[nom].champs.filter(function (c) { return carte[c.cle] < 0; }).map(function (c) { return c.titre; });
  }
  if (manquants.length) {
    feuille.getRange(1, entetes.length + 1, 1, manquants.length).setValues([manquants]);
    message += (message ? ' ' : '') + 'Onglet « ' + nom + ' » : colonne(s) ajoutée(s) : ' + manquants.join(', ') + '.';
  }
  return message;
}

/** Style commun de la ligne d'en-têtes. */
function styliserEntetes_(feuille, nbCol) {
  feuille.setFrozenRows(1);
  feuille.getRange(1, 1, 1, nbCol)
    .setFontWeight('bold').setFontColor('#FFFFFF').setBackground('#1A5276')
    .setWrap(true).setVerticalAlignment('middle');
  feuille.setRowHeight(1, 36);
  // Protection « avertissement seulement » : Sheets prévient avant de modifier un en-tête
  feuille.getProtections(SpreadsheetApp.ProtectionType.RANGE).forEach(function (p) {
    if (p.getDescription() === 'En-têtes Brunants') p.remove();
  });
  feuille.getRange(1, 1, 1, nbCol).protect().setDescription('En-têtes Brunants').setWarningOnly(true);
}

function assurerLignes_(feuille) {
  var max = feuille.getMaxRows();
  if (max < NB_LIGNES_PREPAREES) feuille.insertRowsAfter(max, NB_LIGNES_PREPAREES - max);
}

/** Formats (dates, euros, texte) et listes déroulantes de chaque colonne. */
function mettreEnFormeTable_(ss, nom) {
  var sch = SCHEMA[nom];
  var feuille = ss.getSheetByName(nom);
  var entetes = feuille.getRange(1, 1, 1, feuille.getLastColumn()).getValues()[0];
  var carte = carteColonnes_(entetes, sch);
  assurerLignes_(feuille);
  styliserEntetes_(feuille, entetes.length);
  var nbLignes = feuille.getMaxRows() - 1;
  var feuilleCat = ss.getSheetByName('Categories');
  var colCat = feuilleCat ? carteColonnes_(feuilleCat.getRange(1, 1, 1, feuilleCat.getLastColumn()).getValues()[0], SCHEMA.Categories).categorie + 1 : 0;

  sch.champs.forEach(function (ch) {
    var i = carte[ch.cle];
    if (i < 0) return;
    var plage = feuille.getRange(2, i + 1, nbLignes, 1);
    var regle = null;
    var largeur = 150;
    switch (ch.type) {
      case 'id': plage.setNumberFormat('@'); largeur = 120; break;
      case 'date':
        plage.setNumberFormat('dd/MM/yyyy');
        regle = SpreadsheetApp.newDataValidation().requireDate().setAllowInvalid(true)
          .setHelpText('Date au format JJ/MM/AAAA').build();
        largeur = 115; break;
      case 'montant': plage.setNumberFormat('#,##0.00 "€"'); largeur = 120; break;
      case 'nombre': plage.setNumberFormat('0.##'); largeur = 110; break;
      case 'oui_non':
        regle = SpreadsheetApp.newDataValidation().requireValueInList(['Oui', 'Non'], true).setAllowInvalid(true).build();
        largeur = 110; break;
      case 'liste':
      case 'calcule':
        plage.setNumberFormat('@');
        regle = SpreadsheetApp.newDataValidation().requireValueInList(ch.valeurs, true).setAllowInvalid(true).build();
        break;
      case 'categorie':
        plage.setNumberFormat('@');
        if (colCat > 0) {
          regle = SpreadsheetApp.newDataValidation()
            .requireValueInRange(feuilleCat.getRange(2, colCat, feuilleCat.getMaxRows() - 1, 1), true)
            .setAllowInvalid(true).build();
        }
        largeur = 180; break;
      case 'cp': plage.setNumberFormat('@'); largeur = 95; break;
      case 'tel': plage.setNumberFormat('@'); largeur = 125; break;
      case 'texte': plage.setNumberFormat('@'); largeur = ch.cle === 'commentaire' || ch.cle === 'descriptif' ? 260 : 160; break;
      default: plage.setNumberFormat('@');
    }
    if (regle) plage.setDataValidation(regle);
    feuille.setColumnWidth(i + 1, largeur);
  });
  if (carte.region >= 0) {   // colonne calculée : grisée pour signaler qu'on n'y touche pas
    feuille.getRange(2, carte.region + 1, nbLignes, 1).setBackground('#F2F3F4').setFontColor('#5D6D7E');
  }
}

/** Onglet Parametres : ajoute les paramètres manquants (ne modifie jamais une valeur existante). */
function preparerParametres_(ss, rapport) {
  var feuille = ss.getSheetByName('Parametres');
  styliserEntetes_(feuille, TITRES_PARAMETRES.length);
  var existants = {};
  if (feuille.getLastRow() >= 2) {
    feuille.getRange(2, 1, feuille.getLastRow() - 1, 1).getValues().forEach(function (l) { existants[String(l[0]).trim()] = true; });
  }
  var ajouts = [];
  PARAMETRES_DEF.forEach(function (p) {
    if (existants[p.cle]) return;
    var valeur = p.defaut;
    if (p.cle === 'EMAIL_TEST') valeur = Session.getEffectiveUser().getEmail() || '';
    // lot 8 : agendas Google du compte qui installe l'outil (celui des Brunants)
    if (p.cle === 'LIEN_AGENDA') valeur = 'https://calendar.google.com/calendar/r' + (Session.getEffectiveUser().getEmail() ? '?authuser=' + Session.getEffectiveUser().getEmail() : '');
    if (p.type === 'oui_non') valeur = valeur ? 'Oui' : 'Non';
    ajouts.push([p.cle, p.libelle, valeur, p.description]);
  });
  if (ajouts.length) {
    feuille.getRange(feuille.getLastRow() + 1, 1, ajouts.length, 4).setValues(ajouts);
    rapport.push('Paramètres : ' + ajouts.length + ' paramètre(s) ajouté(s).');
  }
  // lot 7 : 24 sauvegardes conservées au lieu de 12 (décision du 22/10/2026) — seulement si l'ancienne valeur par défaut n'a pas été changée
  if (feuille.getLastRow() >= 2) {
    var lignesP = feuille.getRange(2, 1, feuille.getLastRow() - 1, 4).getValues();
    lignesP.forEach(function (l, i) {
      if (String(l[0]).trim() === 'NB_SAUVEGARDES' && String(l[2]).trim() === '12') {
        var def = PARAMETRES_DEF.filter(function (p) { return p.cle === 'NB_SAUVEGARDES'; })[0];
        feuille.getRange(i + 2, 2, 1, 3).setValues([[def.libelle, String(def.defaut), def.description]]);
        rapport.push('Paramètres : nombre de sauvegardes conservées passé de 12 à ' + def.defaut + '.');
      }
    });
  }
  var n = Math.max(feuille.getLastRow() - 1, 1);
  feuille.getRange(2, 1, n, 2).setBackground('#F2F3F4').setFontColor('#5D6D7E');
  feuille.getRange(2, 3, n, 1).setNumberFormat('@').setFontWeight('bold');
  feuille.getRange(2, 4, n, 1).setWrap(true).setFontColor('#5D6D7E');
  feuille.setColumnWidth(1, 170); feuille.setColumnWidth(2, 300);
  feuille.setColumnWidth(3, 240); feuille.setColumnWidth(4, 520);
}

function mettreEnFormeJournal_(ss) {
  var feuille = ss.getSheetByName('Journal');
  styliserEntetes_(feuille, TITRES_JOURNAL.length);
  feuille.getRange(2, 1, Math.max(feuille.getMaxRows() - 1, 1), 1).setNumberFormat('dd/MM/yyyy HH:mm:ss');
  [150, 220, 120, 120, 130, 520].forEach(function (l, i) { feuille.setColumnWidth(i + 1, l); });
}

/** Supprime l'onglet vierge créé par Google (« Feuille 1 »), s'il est vide. */
function supprimerFeuillesParDefaut_(ss) {
  var gardes = TABLES_DONNEES.concat(['Parametres', 'Journal']);
  ss.getSheets().forEach(function (f) {
    if (gardes.indexOf(f.getName()) < 0 && /^(feuille|sheet)\s*\d+$/i.test(f.getName()) && f.getLastRow() === 0 && ss.getSheets().length > 1) {
      ss.deleteSheet(f);
    }
  });
}

/**
 * Écrit en une fois des lignes de départ dans un onglet VIDE (aucune ligne de données).
 * Les ID manquants sont générés. Renvoie le nombre de lignes écrites.
 */
function ecrireLignesDeDepart_(ss, ctx, table, objets) {
  var feuille = ss.getSheetByName(table);
  if (!objets.length) return 0;
  var sch = SCHEMA[table];
  var entetes = feuille.getRange(1, 1, 1, feuille.getLastColumn()).getValues()[0];
  var carte = carteColonnes_(entetes, sch);
  var compteurs = {};
  var lignes = objets.map(function (brut) {
    var obj = normaliserEntree_(table, brut, ctx).obj;
    calculerChamps_(table, obj, ctx);
    if (!obj.id) {   // génération locale (onglet vide au départ)
      var def = sch.id;
      var base = def.prefixe + '-' + (def.champAnnee ? String(obj[def.champAnnee]).slice(0, 4) + '-' : '');
      compteurs[base] = (compteurs[base] || 0) + 1;
      var num = String(compteurs[base]);
      while (num.length < def.chiffres) num = '0' + num;
      obj.id = base + num;
    }
    var ligne = entetes.map(function () { return ''; });
    sch.champs.forEach(function (ch) { if (carte[ch.cle] >= 0) ligne[carte[ch.cle]] = versCellule_(obj[ch.cle], ch); });
    return ligne;
  });
  feuille.getRange(feuille.getLastRow() + 1, 1, lignes.length, entetes.length).setValues(lignes);
  return lignes.length;
}

/** Charge le jeu de départ dans les onglets encore vides (voir DonneesFictives.gs). */
function chargerDonneesDeDepart_(ss, ctx, rapport) {
  // Lot 12 : outil en service → plus jamais de données d'entraînement, même dans un onglet vide
  // (seulement les catégories du bureau si l'onglet a été vidé, et l'entrée « Autre » des prestataires).
  var enService = miseEnServiceFaite_();
  if (enService) {
    if (ongletSansDonnees_(ss, ctx, 'Categories')) {
      var nc = ecrireLignesDeDepart_(ss, ctx, 'Categories', categoriesDeDepart_());
      rapport.push('Categories : onglet vide, ' + nc + ' catégorie(s) du bureau rechargée(s).');
    }
    assurerPrestataireAutre_(ss, ctx, rapport);
    rapport.push('Outil en service depuis le ' + enService.dateFr + ' : aucune donnée d\'entraînement chargée.');
    return;
  }
  var jeu = jeuDeDepart_();
  // lot 9 : vrais prestataires dans l'outil → on ne recharge pas les prestataires fictifs ;
  // les dépenses et locations d'entraînement sont rattachées aux vrais prestataires du même domaine.
  var presReels = prestatairesReels_(ss, ctx);
  if (presReels) {
    var corresp = correspondancePrestataires_(jeu.Prestataires, presReels.liste);
    var nomsFictifs = {}, nomsReels = {};
    jeu.Prestataires.forEach(function (x) { nomsFictifs[x.id] = x.raisonSociale; });
    presReels.liste.forEach(function (x) { nomsReels[x.id] = x.raisonSociale; });
    (jeu.Depenses || []).forEach(function (d) {
      var nv = corresp[d.prestataireId];
      if (!nv) return;
      if (nomsFictifs[d.prestataireId] && nomsReels[nv]) d.libelle = String(d.libelle || '').split(nomsFictifs[d.prestataireId]).join(nomsReels[nv]);
      d.prestataireId = nv;
    });
    (jeu.MobilHome || []).forEach(function (m) { if (corresp[m.campingId]) m.campingId = corresp[m.campingId]; });
    delete jeu.Prestataires;
    rapport.push('Prestataires réels conservés (' + presReels.nb + ') : les dépenses d\'entraînement leur sont rattachées selon leur activité.');
  }
  if (adherentsReels_(ss, ctx)) {
    // Vrais adhérents dans l'outil (lot 6c) : aucune donnée fictive ne doit s'accrocher à eux.
    // On ne charge ni adhérents, ni inscriptions, ni échéances, ni locations de mobil-home fictifs,
    // ni les recettes / dépenses automatiques ou liées à un adhérent ; les activités n'ont pas d'organisateur.
    ['Adherents', 'Inscriptions', 'Echeances', 'MobilHome'].forEach(function (t) { delete jeu[t]; });
    jeu.Recettes = jeu.Recettes.filter(function (r) { return r.origine === 'Saisie manuelle' && !r.adherentId; });
    jeu.Depenses = jeu.Depenses.filter(function (d) { return d.origine === 'Saisie manuelle'; });
    jeu.Activites.forEach(function (a) { a.organisateur = ''; });
    rapport.push('Adhérents réels conservés : les données d\'entraînement sont chargées sans inscriptions, échéances ni locations fictives.');
  }
  migrerBudgetsFictifsLot1_(ss, ctx, jeu.Budgets, rapport);
  var charges = {};
  Object.keys(jeu).forEach(function (table) {
    if (!ongletSansDonnees_(ss, ctx, table)) {
      rapport.push(table + ' : déjà rempli, aucune donnée ajoutée.');
      return;
    }
    // les échéances fictives ne vont qu'avec les inscriptions fictives chargées en même temps
    if (table === 'Echeances' && !charges.Inscriptions) {
      rapport.push('Echeances : non chargées (les inscriptions existaient déjà). En mode entraînement, utilisez « Réinitialiser les données d\'entraînement » pour un jeu complet et cohérent.');
      return;
    }
    charges[table] = true;
    var lignes = jeu[table];
    if (table === 'Prestataires') lignes = lignes.filter(function (p) { return p.id !== ID_PRESTATAIRE_AUTRE; });
    var n = ecrireLignesDeDepart_(ss, ctx, table, lignes);
    if (n) rapport.push(table + ' : ' + n + ' ligne(s) de départ chargée(s).');
  });
  assurerPrestataireAutre_(ss, ctx, rapport);
}

/**
 * Vrais adhérents dans l'outil ? Oui si un import « Ajouter » ou « Remplacer » des adhérents a été fait
 * (propriété ADHERENTS_REELS) ET que l'onglet contient encore des adresses e-mail réelles
 * (les adhérents fictifs n'ont que des adresses en example.com / .net / .org).
 * Après la restauration d'une sauvegarde antérieure à l'import, la réponse redevient « non ».
 * Renvoie { date, nb } ou null.
 */
function adherentsReels_(ss, ctx) {
  var p = PropertiesService.getScriptProperties().getProperty('ADHERENTS_REELS');
  if (!p) return null;
  var adh = lireTable_(ss, 'Adherents', [], ctx);
  var reels = adh.some(function (a) { return [a.email, a.email2].some(function (e) { return e && !/@example\.(com|net|org)$/i.test(e); }); });
  if (!reels) return null;
  var info = {};
  try { info = JSON.parse(p); } catch (e) { info = { date: p }; }
  return { date: info.date || '', nb: adh.length };
}

/**
 * Lot 9 : vrais prestataires dans l'outil ? Oui si un import « Ajouter » ou « Remplacer » des prestataires
 * a été fait (propriété PRESTATAIRES_REELS) ET que l'onglet contient des prestataires qui ne sont pas
 * ceux du jeu d'entraînement. Renvoie { date, nb, liste } ou null.
 */
function prestatairesReels_(ss, ctx) {
  var p = PropertiesService.getScriptProperties().getProperty('PRESTATAIRES_REELS');
  if (!p) return null;
  var fictifs = {};
  prestatairesFictifs_().forEach(function (f) { fictifs[f.raisonSociale] = true; });
  var reels = lireTable_(ss, 'Prestataires', [], ctx).filter(function (x) { return x.id !== ID_PRESTATAIRE_AUTRE && !fictifs[x.raisonSociale]; });
  if (!reels.length) return null;
  var info = {};
  try { info = JSON.parse(p); } catch (e) { info = { date: p }; }
  return { date: info.date || '', nb: reels.length, liste: reels };
}

/**
 * Correspondance « ancien prestataire → nouveau prestataire du même domaine » (Transport, Restauration…),
 * pour garder des dépenses d'entraînement cohérentes quand les vrais prestataires remplacent les fictifs.
 * Les anciens d'un même domaine sont répartis à tour de rôle ; sans équivalent : « Autre ».
 */
function correspondancePrestataires_(anciens, nouveaux) {
  var parDomaine = {}, rang = {}, corresp = {};
  nouveaux.forEach(function (n) { if (n.id !== ID_PRESTATAIRE_AUTRE) (parDomaine[n.activite || 'Autre'] = parDomaine[n.activite || 'Autre'] || []).push(n.id); });
  anciens.forEach(function (a) {
    if (a.id === ID_PRESTATAIRE_AUTRE) return;
    var dom = a.activite || 'Autre', liste = parDomaine[dom];
    if (!liste || !liste.length) { corresp[a.id] = ID_PRESTATAIRE_AUTRE; return; }
    rang[dom] = rang[dom] || 0;
    corresp[a.id] = liste[rang[dom]++ % liste.length];
  });
  return corresp;
}

/**
 * Lot 9 (réunion du 24/11/2026), une seule fois par classeur :
 *  - « Recevoir toutes les communications par mail » coché pour les titulaires et sympathisants qui ont une adresse e-mail
 *    (choix de Jeff le 03/12), avec une sauvegarde juste avant ;
 *  - les activités déjà proches ne déclenchent pas de « point des paiements » surprise à l'installation.
 */
function miseAJourLot9_(ss, ctx, props, rapport) {
  if (props.getProperty('LOT9_MIGRE')) return;
  var f = ss.getSheetByName('Adherents');
  var v = f.getDataRange().getValues();
  var carte = carteColonnes_(v[0], SCHEMA.Adherents);
  var aCocher = 0;
  if (carte.toutParMail >= 0 && carte.email >= 0) {
    for (var i = 1; i < v.length; i++) {
      if (!String(v[i][carte.id] || '').trim() || !String(v[i][carte.email] || '').trim()) continue;
      if (VRAIS_.indexOf(sansAccents_(v[i][carte.toutParMail]).toLowerCase()) < 0) aCocher++;
    }
  }
  if (aCocher) {
    var sauvegarde = null;
    try { sauvegarde = effectuerSauvegarde_('Avant mise à jour lot 9'); } catch (e) { /* la mise à jour se fait quand même */ }
    var col = f.getRange(2, carte.toutParMail + 1, v.length - 1, 1).getValues();
    for (var j = 1; j < v.length; j++) {
      if (String(v[j][carte.id] || '').trim() && String(v[j][carte.email] || '').trim()) col[j - 1][0] = 'Oui';
    }
    f.getRange(2, carte.toutParMail + 1, v.length - 1, 1).setValues(col);
    journaliser_(ss, 'Mise à jour', 'Adherents', '', '« Recevoir toutes les communications par mail » coché pour ' + aCocher + ' adhérent(s) ayant une adresse e-mail (lot 9)' +
      (sauvegarde ? ' — sauvegarde préalable « ' + sauvegarde.nom + ' »' : ''));
    rapport.push('Adhérents : « Recevoir toutes les communications par mail » coché pour ' + aCocher + ' fiche(s) avec une adresse e-mail' + (sauvegarde ? ' (sauvegarde faite juste avant).' : '.'));
  }
  // point des paiements : pas d'envoi automatique pour les activités déjà dans la fenêtre des N jours
  var jours = Number(ctx.params.JOURS_POINT_PAIEMENTS) || 10;
  var limite = Utilities.formatDate(new Date(Date.now() + jours * 86400000), ctx.tz, 'yyyy-MM-dd');
  var fa = ss.getSheetByName('Activites');
  var va = fa.getDataRange().getValues();
  var ca = carteColonnes_(va[0], SCHEMA.Activites);
  var n = 0;
  if (ca.pointPaiementsEnvoye >= 0 && ca.dateDebut >= 0) {
    for (var k = 1; k < va.length; k++) {
      if (!String(va[k][ca.id] || '').trim() || !estVide_(va[k][ca.pointPaiementsEnvoye])) continue;
      var d = va[k][ca.dateDebut];
      var iso = Object.prototype.toString.call(d) === '[object Date]' ? Utilities.formatDate(d, ctx.tz, 'yyyy-MM-dd') : texteVersIso_(String(d || ''));
      if (iso && iso <= limite) { va[k][ca.pointPaiementsEnvoye] = 'Sans objet (avant le lot 9)'; n++; }
    }
    if (n) fa.getRange(1, 1, va.length, va[0].length).setValues(va);
  }
  props.setProperty('LOT9_MIGRE', new Date().toISOString());
  if (n) rapport.push('Activités : ' + n + ' activité(s) proche(s) ou passée(s) sans « point des paiements » automatique (installation du lot 9).');
}

/**
 * Lot 11 (le Maillon, 21/12/2026), une seule fois : « Maillon par mail » coché pour tous les adhérents
 * (actuels, archives comprises) ; « Maillon par papier » gardé tel quel ; « rien envoyer » décoché.
 */
function miseAJourLot11_(ss, ctx, props, rapport) {
  if (props.getProperty('LOT11_MIGRE')) return;
  var f = ss.getSheetByName('Adherents');
  var v = f.getDataRange().getValues();
  var carte = carteColonnes_(v[0], SCHEMA.Adherents);
  var n = 0, papier = 0;
  if (carte.maillonMail >= 0 && carte.maillonRien >= 0 && v.length > 1) {
    var sauvegarde = null;
    if (adherentsReels_(ss, ctx)) { try { sauvegarde = effectuerSauvegarde_('Avant mise à jour lot 11'); } catch (e) { /* la mise à jour se fait quand même */ } }
    var colM = f.getRange(2, carte.maillonMail + 1, v.length - 1, 1).getValues();
    var colR = f.getRange(2, carte.maillonRien + 1, v.length - 1, 1).getValues();
    for (var i = 1; i < v.length; i++) {
      if (!String(v[i][carte.id] || '').trim()) continue;
      colM[i - 1][0] = 'Oui'; colR[i - 1][0] = 'Non'; n++;
      if (carte.recoitMaillon >= 0 && VRAIS_.indexOf(sansAccents_(v[i][carte.recoitMaillon]).toLowerCase()) >= 0) papier++;
    }
    f.getRange(2, carte.maillonMail + 1, v.length - 1, 1).setValues(colM);
    f.getRange(2, carte.maillonRien + 1, v.length - 1, 1).setValues(colR);
    if (n) {
      journaliser_(ss, 'Mise à jour', 'Adherents', '', 'Maillon : « Par Mail » coché pour ' + n + ' fiche(s), « Par Papier » gardé pour ' + papier + ' (lot 11)' +
        (sauvegarde ? ' — sauvegarde préalable « ' + sauvegarde.nom + ' »' : ''));
      rapport.push('Adhérents : Maillon « Par Mail » coché pour ' + n + ' fiche(s) ; « Par Papier » gardé pour ' + papier + ' fiche(s)' + (sauvegarde ? ' (sauvegarde faite juste avant).' : '.'));
    }
  }
  props.setProperty('LOT11_MIGRE', new Date().toISOString());
}

/**
 * Lot 10 (réunion du 09/12/2026) :
 *  - budgets existants : colonne « Dépenses ou recettes » remplie avec « Dépenses » (les recettes prévues sont nouvelles) ;
 *  - une seule fois : aides mobil-home recalculées avec la règle du CR (premières semaines payées, couple de titulaires).
 */
function miseAJourLot10_(ss, ctx, props, rapport) {
  var f = ss.getSheetByName('Budgets');
  var v = f.getDataRange().getValues();
  var carte = carteColonnes_(v[0], SCHEMA.Budgets);
  var n = 0;
  if (carte.sens >= 0 && v.length > 1) {
    var col = f.getRange(2, carte.sens + 1, v.length - 1, 1).getValues();
    for (var i = 1; i < v.length; i++) {
      if (String(v[i][carte.id] || '').trim() && estVide_(col[i - 1][0])) { col[i - 1][0] = 'Dépenses'; n++; }
    }
    if (n) f.getRange(2, carte.sens + 1, v.length - 1, 1).setValues(col);
  }
  if (n) rapport.push('Budgets : ' + n + ' budget(s) existant(s) marqué(s) « Dépenses » (les recettes prévues se saisissent à part, lot 10).');
  if (props.getProperty('LOT10_MIGRE')) return;
  var annees = {};
  lireTable_(ss, 'MobilHome', [], ctx).forEach(function (m) { if (m.annee) annees[m.annee] = true; });
  var avant = JSON.stringify(lireTable_(ss, 'MobilHome', [], ctx).map(function (m) { return [m.id, m.aideAsso]; }));
  Object.keys(annees).forEach(function (a) { recalculerAides_(ss, ctx, '', Number(a)); });
  var apres = lireTable_(ss, 'MobilHome', [], ctx).map(function (m) { return [m.id, m.aideAsso]; });
  var changees = apres.filter(function (x) { return avant.indexOf(JSON.stringify(x)) < 0; }).length;
  props.setProperty('LOT10_MIGRE', new Date().toISOString());
  if (changees) rapport.push('Mobil-home : aides recalculées avec la règle du 09/12 (premières semaines payées) — ' + changees + ' location(s) modifiée(s).');
}

/**
 * Un onglet est « sans données » s'il n'a que sa ligne d'en-têtes.
 * Exception : Prestataires est considéré vide s'il ne contient que l'entrée permanente « Autre ».
 */
function ongletSansDonnees_(ss, ctx, table) {
  var feuille = ss.getSheetByName(table);
  if (feuille.getLastRow() <= 1) return true;
  if (table !== 'Prestataires') return false;
  var lignes = lireTable_(ss, table, [], ctx);
  return feuille.getLastRow() === 2 && lignes.length === 1 && lignes[0].id === ID_PRESTATAIRE_AUTRE;
}

/**
 * Les budgets fictifs du lot 1 étaient trop faibles pour le jeu de dépenses du lot 3.
 * S'ils n'ont PAS été modifiés à la main (16 lignes identiques aux valeurs d'origine),
 * on les remplace par les nouveaux montants. Sinon on n'y touche pas.
 */
var BUDGETS_FICTIFS_LOT1_ = {
  2025: [5700, 3300, 2400, 2300, 1900, 1400, 2000, 500],
  2026: [6000, 3500, 2500, 2400, 2000, 1500, 2100, 500]
};
function migrerBudgetsFictifsLot1_(ss, ctx, nouveaux, rapport) {
  var actuels = lireTable_(ss, 'Budgets', [], ctx);
  if (actuels.length !== 16) return;
  var identiques = actuels.every(function (b) {
    var i = CATEGORIES_BUDGET.indexOf(b.categorie);
    var ref = BUDGETS_FICTIFS_LOT1_[b.annee];
    return i >= 0 && ref && Number(b.montant) === ref[i];
  });
  if (!identiques) return;
  var feuille = ss.getSheetByName('Budgets');
  var valeurs = feuille.getDataRange().getValues();
  var carte = carteColonnes_(valeurs[0], SCHEMA.Budgets);
  for (var r = 1; r < valeurs.length; r++) {
    var annee = Number(valeurs[r][carte.annee]), cat = String(valeurs[r][carte.categorie]);
    var nv = nouveaux.filter(function (b) { return b.annee === annee && b.categorie === cat; })[0];
    if (nv) feuille.getRange(r + 1, carte.montant + 1).setValue(nv.montant);
  }
  rapport.push('Budgets : montants fictifs du lot 1 remplacés par ceux du lot 3 (cohérents avec les dépenses d\'entraînement).');
}

/** L'entrée « Autre » des prestataires doit toujours exister. */
function assurerPrestataireAutre_(ss, ctx, rapport) {
  var presents = lireTable_(ss, 'Prestataires', [], ctx);
  if (presents.some(function (p) { return p.id === ID_PRESTATAIRE_AUTRE; })) return;
  ecrireLignesDeDepart_(ss, ctx, 'Prestataires', [{
    id: ID_PRESTATAIRE_AUTRE, raisonSociale: 'Autre', activite: 'Autre',
    commentaire: 'Entrée permanente pour les entreprises non listées.'
  }]);
  rapport.push('Prestataires : entrée permanente « Autre » (' + ID_PRESTATAIRE_AUTRE + ') ajoutée.');
}
/* =====================================================================
 *  MISE EN SERVICE (lot 12, 27/12/2026)
 *  Fin de la période de test : on retire les données d'entraînement en gardant
 *  le fichier des adhérents, la liste des prestataires et les catégories du bureau.
 *  Deux fonctions à lancer depuis l'éditeur Apps Script (comme setup) :
 *   - verifierMiseEnService : simulation, ne modifie rien ;
 *   - miseEnService : sauvegarde « données de test », vidage, journal remis à zéro,
 *     sauvegarde « état de départ ». Une seule fois par classeur.
 *  Les deux sauvegardes portent un nom à part et ne sont jamais supprimées par la rotation.
 *  Le mode entraînement n'est pas modifié (choix de Jeff le 27/12/2026).
 * ===================================================================== */

/** Tables conservées telles quelles à la mise en service. */
var TABLES_CONSERVEES_MISE_EN_SERVICE = ['Adherents', 'Prestataires', 'Categories'];

/** { date, dateFr, par, sauvegardeTest, sauvegardeDepart } si la mise en service est faite, sinon null. */
function miseEnServiceFaite_() {
  var p = PropertiesService.getScriptProperties().getProperty('MISE_EN_SERVICE');
  if (!p) return null;
  var info = {};
  try { info = JSON.parse(p); } catch (e) { info = { date: p }; }
  var d = String(info.date || '');
  info.dateFr = /^\d{4}-\d{2}-\d{2}/.test(d) ? d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4) : d;
  return info;
}

/** Ce que ferait la mise en service (aucune modification). */
function etatMiseEnService_(ss, ctx) {
  var faite = miseEnServiceFaite_();
  var aVider = [], conservees = [], bloquants = [], remarques = [];
  TABLES_DONNEES.forEach(function (t) {
    var l = lignesOnglet_(ss, t);
    var n = l ? l.lignes.length : 0;
    if (TABLES_CONSERVEES_MISE_EN_SERVICE.indexOf(t) >= 0) conservees.push({ table: t, n: n });
    else aVider.push({ table: t, n: n });
  });
  var adh = lireTable_(ss, 'Adherents', [], ctx);
  var reels = adherentsReels_(ss, ctx), presReels = prestatairesReels_(ss, ctx);
  if (!adh.length) bloquants.push('L\'onglet Adherents est vide : importez d\'abord le fichier des adhérents.');
  else if (!reels) bloquants.push('Les adhérents du classeur ne sont pas les vrais adhérents (aucun import, ou seulement des adresses fictives en example.com) : mise en service refusée.');
  if (!presReels) remarques.push('Prestataires : la liste n\'est pas reconnue comme la vraie liste importée (lot 9). Elle sera conservée telle quelle ; vérifiez-la dans la rubrique Prestataires.');
  var fictifs = adh.filter(function (a) {
    var mails = [a.email, a.email2].filter(function (e) { return e; });
    return mails.length && mails.every(function (e) { return /@example\.(com|net|org)$/i.test(e); });
  });
  if (fictifs.length) remarques.push(fictifs.length + ' adhérent(s) n\'ont qu\'une adresse fictive en example.com/.net/.org (' +
    fictifs.slice(0, 5).map(function (a) { return a.id + ' ' + String(a.nom || '').toUpperCase() + ' ' + (a.prenom || ''); }).join(', ') +
    (fictifs.length > 5 ? '…' : '') + ') : le fichier des adhérents n\'est pas modifié, supprimez-les à la main s\'ils viennent des essais.');
  if (faite) bloquants.push('La mise en service a déjà été faite le ' + faite.dateFr + ' : elle ne se fait qu\'une fois.');
  return { faite: faite, aVider: aVider, conservees: conservees, bloquants: bloquants, remarques: remarques,
    nbAdherents: adh.length, nbPrestataires: presReels ? presReels.nb : lireTable_(ss, 'Prestataires', [], ctx).length,
    modeEntrainement: !!ctx.params.MODE_ENTRAINEMENT };
}

/** Texte du compte rendu (simulation ou mise en service). */
function texteEtatMiseEnService_(e) {
  var t = [];
  t.push('Conservé tel quel : ' + e.conservees.map(function (x) { return x.table + ' (' + x.n + ' ligne(s))'; }).join(', ') +
    ', ainsi que les paramètres (mode entraînement : ' + (e.modeEntrainement ? 'Oui' : 'Non') + ', inchangé).');
  t.push('Données de test à retirer : ' + e.aVider.map(function (x) { return x.table + ' (' + x.n + ')'; }).join(', ') + '.');
  t.push('Journal : remis à zéro (l\'ancien journal reste dans la sauvegarde « données de test »).');
  e.remarques.forEach(function (r) { t.push('Remarque : ' + r); });
  e.bloquants.forEach(function (b) { t.push('⛔ ' + b); });
  return t;
}

/** Simulation : à lancer depuis l'éditeur Apps Script, ne modifie rien. */
function verifierMiseEnService() {
  controleInstallation_(true);
  var ss = classeur_();
  var e = etatMiseEnService_(ss, contexte_(ss));
  var texte = 'SIMULATION — rien n\'a été modifié.\n- ' + texteEtatMiseEnService_(e).join('\n- ') +
    (e.bloquants.length ? '\n\nLa mise en service ne peut pas être lancée en l\'état.' : '\n\nTout est prêt : choisissez « miseEnService » dans la liste, puis ▶ Exécuter.');
  Logger.log(texte);
  return texte;
}

/** Mise en service : à lancer depuis l'éditeur Apps Script, une seule fois. */
function miseEnService() {
  controleInstallation_(true);
  var res = avecVerrou_(function () {
    var ss = classeur_();
    if (estCopieTest_(ss)) throw new Error('Ce classeur est une copie de test : la mise en service se fait dans le classeur de l\'outil.');
    var ctx = contexte_(ss);
    var e = etatMiseEnService_(ss, ctx);
    if (e.bloquants.length) throw new Error('Mise en service annulée, rien n\'a été modifié :\n- ' + e.bloquants.join('\n- '));
    // 1. Sauvegarde complète de l'état de fin de test (jamais supprimée par la rotation)
    var avant = effectuerSauvegarde_('Avant mise en service (fin de la période de test)', SUFFIXE_SAUVEGARDE_TEST);
    // 2. Retrait des données de test
    var bilan = [];
    e.aVider.forEach(function (x) {
      var f = ss.getSheetByName(x.table);
      if (f && f.getLastRow() > 1) f.getRange(2, 1, f.getLastRow() - 1, Math.max(f.getLastColumn(), 1)).clearContent();
      bilan.push(x.table + ' ' + x.n);
    });
    assurerPrestataireAutre_(ss, ctx, []);
    // 3. Journal remis à zéro
    var j = ss.getSheetByName('Journal');
    if (j && j.getLastRow() > 1) j.getRange(2, 1, j.getLastRow() - 1, Math.max(j.getLastColumn(), 1)).clearContent();   // (supprimer toutes les lignes non figées est refusé par Google)
    var tz = ctx.tz, maintenant = new Date();
    var info = { date: Utilities.formatDate(maintenant, tz, 'yyyy-MM-dd HH:mm'), par: emailUtilisateur_(), sauvegardeTest: avant.nom };
    PropertiesService.getScriptProperties().setProperty('MISE_EN_SERVICE', JSON.stringify(info));
    SpreadsheetApp.flush();
    journaliser_(ss, 'Mise en service', 'Classeur', '', 'Version opérationnelle (' + VERSION_OUTIL + ') — données de test retirées (' + bilan.join(', ') +
      ') ; conservés : ' + e.nbAdherents + ' adhérent(s), ' + e.nbPrestataires + ' prestataire(s), catégories et paramètres ; état de fin de test dans « ' + avant.nom + ' »');
    // 4. Sauvegarde de l'état de départ (point de retour, jamais supprimée par la rotation)
    var depart = effectuerSauvegarde_('État de départ de la version opérationnelle', SUFFIXE_SAUVEGARDE_DEPART);
    info.sauvegardeDepart = depart.nom;
    PropertiesService.getScriptProperties().setProperty('MISE_EN_SERVICE', JSON.stringify(info));
    var texte = 'Mise en service terminée : l\'outil est en version opérationnelle.\n- ' +
      'Données de test retirées : ' + bilan.join(', ') + '.\n- ' +
      'Conservés : ' + e.nbAdherents + ' adhérent(s), ' + e.nbPrestataires + ' prestataire(s), les catégories et les paramètres.\n- ' +
      'Journal remis à zéro.\n- ' +
      'Sauvegardes permanentes (Outil_Brunants/Sauvegardes) : « ' + avant.nom + ' » (fin des tests) et « ' + depart.nom + ' » (état de départ).\n- ' +
      'Mode entraînement : ' + (ctx.params.MODE_ENTRAINEMENT ? 'toujours Oui (les e-mails vont encore à l\'adresse de test ; passez-le à Non dans Administration > Paramètres le moment venu).' : 'Non (les e-mails partent aux adhérents).') +
      (e.remarques.length ? '\n- Remarque : ' + e.remarques.join('\n- Remarque : ') : '');
    return { message: texte };
  });
  Logger.log(res.message);
  try { classeur_().toast('Mise en service terminée — détail dans le journal d\'exécution.', 'Brunants', 10); } catch (e) { /* sans gravité */ }
  return res.message;
}
var EMPREINTE_CODE_GS = '6fc8e834';   // Fin du fichier Code.gs : rien après cette ligne.
