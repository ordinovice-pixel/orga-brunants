/**
 * =====================================================================
 *  Automatisations.gs — Sauvegardes, déclencheurs et e-mails
 * =====================================================================
 *  Lot 1 :
 *   - sauvegarde automatique le 1er de chaque mois (copie du classeur + .xlsx)
 *   - bouton « Sauvegarder maintenant »
 *   - envoi d'e-mails avec redirection en mode entraînement + contrôle du quota
 *  Lot 4 :
 *   - activités : enregistrement + notification par mail
 *   - inscription → cases de paiement (échéances)
 *   - « Payé » → recette automatique ; décocher → recette supprimée
 *   - « Rembourser » → dépense automatique
 *   - mobil-home : location → dépense (camping) + recette (part adhérent),
 *     aides plafonnées à 2 × 60 € par titulaire et par an
 *   - fiche d'inscription (Google Doc + PDF)
 *   - réinitialisation des données d'entraînement
 * =====================================================================
 */

var PREFIXE_SAUVEGARDE = 'Sauvegarde_Brunants_';
// lot 12 : les deux sauvegardes de la mise en service ne sont jamais supprimées par la rotation
var SUFFIXE_SAUVEGARDE_TEST = 'FIN_DES_TESTS';
var SUFFIXE_SAUVEGARDE_DEPART = 'MISE_EN_SERVICE';
function estSauvegardePermanente_(nom) {
  return new RegExp('_(' + SUFFIXE_SAUVEGARDE_TEST + '|' + SUFFIXE_SAUVEGARDE_DEPART + ')(\\.xlsx)?$').test(String(nom));
}
var TAILLE_LOT_EMAILS = 50;   // destinataires par message (en copie cachée)

/* =====================================================================
 *  SAUVEGARDES
 * ===================================================================== */

/** (Ré)installe le déclencheur mensuel. Appelé par setup(). */
function installerDeclencheurs_() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    var f = t.getHandlerFunction();
    if (f === 'sauvegardeMensuelle' || f === 'envoisProgrammes') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('sauvegardeMensuelle').timeBased().onMonthDay(1).atHour(2).create();
  // lot 8 : annonces programmées et relances, vérifiées tous les quarts d'heure
  ScriptApp.newTrigger('envoisProgrammes').timeBased().everyMinutes(15).create();
}

/** Lancée automatiquement le 1er de chaque mois, la nuit. */
function sauvegardeMensuelle() {
  avecVerrou_(function () { return effectuerSauvegarde_('Automatique (mensuelle)'); });
}

/** Bouton « Sauvegarder maintenant » de l'interface. */
function sauvegarderMaintenant() {
  var res = avecVerrou_(function () { return effectuerSauvegarde_('Manuelle (outil)'); });
  return reponse_(res.message, res.nom);
}

function dossierSauvegardes_() {
  var props = PropertiesService.getScriptProperties();
  var d = dossierMemorise_(props, 'ID_SAUVEGARDES');
  if (d) return d;
  var racine = dossierMemorise_(props, 'ID_DOSSIER') || sousDossier_(DriveApp.getRootFolder(), NOM_DOSSIER);
  d = sousDossier_(racine, NOM_DOSSIER_SAUVEGARDES);
  props.setProperty('ID_SAUVEGARDES', d.getId());
  return d;
}

/**
 * Copie complète du classeur + export .xlsx dans Outil_Brunants/Sauvegardes/,
 * puis ne garde que les N dernières sauvegardes (paramètre NB_SAUVEGARDES).
 */
function effectuerSauvegarde_(origine, suffixe) {
  var ss = classeur_();
  var ctx = contexte_(ss);
  var dossier = dossierSauvegardes_();
  SpreadsheetApp.flush();

  var maintenant = new Date();
  var nom = PREFIXE_SAUVEGARDE + Utilities.formatDate(maintenant, ctx.tz, 'yyyy-MM-dd');
  if (suffixe) nom += '_' + suffixe;   // lot 12 : sauvegarde permanente (mise en service)
  else if (dossier.getFilesByName(nom).hasNext()) {   // deuxième sauvegarde le même jour
    nom += '_' + Utilities.formatDate(maintenant, ctx.tz, "HH'h'mm");
    var base = nom;
    for (var n = 2; dossier.getFilesByName(nom).hasNext(); n++) nom = base + '_' + n;   // même minute
  }

  // 1. Copie complète (Google Sheets) — c'est elle qui sert à restaurer
  DriveApp.getFileById(ss.getId()).makeCopy(nom, dossier);

  // 2. Export .xlsx (pour le NAS ou une clé USB)
  var xlsxOk = false;
  var detail = '';
  try {
    var url = 'https://docs.google.com/spreadsheets/d/' + ss.getId() + '/export?format=xlsx';
    var rep = UrlFetchApp.fetch(url, { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true });
    if (rep.getResponseCode() === 200) {
      dossier.createFile(rep.getBlob().setName(nom + '.xlsx'));
      xlsxOk = true;
    } else {
      detail = 'réponse ' + rep.getResponseCode();
    }
  } catch (e) {
    detail = e.message;
  }

  // 3. Rotation : on ne garde que les N plus récentes
  var purge = purgerSauvegardes_(dossier, Number(ctx.params.NB_SAUVEGARDES) || 24);

  var resume = origine + ' — copie « ' + nom + ' »' + (xlsxOk ? ' + export .xlsx' : ' (export .xlsx impossible : ' + detail + ')');
  if (purge.supprimees) resume += ' ; ' + purge.supprimees + ' ancienne(s) sauvegarde(s) mise(s) à la corbeille';
  if (purge.echecs) resume += ' ; ' + purge.echecs + ' ancienne(s) sauvegarde(s) non supprimée(s) (droits insuffisants, elle sera supprimée par la sauvegarde mensuelle)';
  journaliser_(ss, 'Sauvegarde', 'Classeur', nom, resume);
  PropertiesService.getScriptProperties().setProperty('DERNIERE_SAUVEGARDE',
    Utilities.formatDate(maintenant, ctx.tz, 'yyyy-MM-dd HH:mm') + '|' + nom + '|' + (xlsxOk ? 'xlsx' : 'sans xlsx'));

  return {
    nom: nom,
    xlsxOk: xlsxOk,
    message: 'Sauvegarde « ' + nom + ' » créée dans Outil_Brunants/Sauvegardes' +
      (xlsxOk ? ' (copie du classeur + fichier .xlsx).' : '. Attention : l\'export .xlsx a échoué (' + detail + ').')
  };
}

/** Met à la corbeille les sauvegardes au-delà des « nb » plus récentes (copie + .xlsx associé). */
function purgerSauvegardes_(dossier, nb) {
  var copies = [];
  var xlsx = {};
  var it = dossier.getFiles();
  while (it.hasNext()) {
    var f = it.next();
    var n = f.getName();
    if (n.indexOf(PREFIXE_SAUVEGARDE) !== 0 || f.isTrashed()) continue;
    if (estSauvegardePermanente_(n)) continue;   // lot 12 : jamais mises à la corbeille
    if (/\.xlsx$/i.test(n)) {
      var base = n.replace(/\.xlsx$/i, '');
      (xlsx[base] = xlsx[base] || []).push(f);
    } else {
      copies.push(f);
    }
  }
  copies.sort(function (a, b) { return b.getDateCreated().getTime() - a.getDateCreated().getTime(); });
  var supprimees = 0;
  var echecs = 0;
  copies.slice(nb).forEach(function (f) {
    try {
      (xlsx[f.getName()] || []).forEach(function (x) { x.setTrashed(true); });
      f.setTrashed(true);
      supprimees++;
    } catch (e) {
      echecs++;
    }
  });
  return { supprimees: supprimees, echecs: echecs };
}

/* ---------------------------------------------------------------------
 *  Liste, vérification et restauration des sauvegardes (lot 6)
 * ------------------------------------------------------------------- */

/** Sauvegardes (copies Google Sheets) du dossier Outil_Brunants/Sauvegardes, de la plus récente à la plus ancienne. */
function sauvegardesDisponibles_() {
  var dossier = dossierSauvegardes_();
  var copies = [], xlsx = {};
  var it = dossier.getFiles();
  while (it.hasNext()) {
    var f = it.next();
    var n = f.getName();
    if (n.indexOf(PREFIXE_SAUVEGARDE) !== 0 || f.isTrashed()) continue;
    if (/\.xlsx$/i.test(n)) xlsx[n.replace(/\.xlsx$/i, '')] = f;
    else copies.push(f);
  }
  copies.sort(function (a, b) { return b.getDateCreated().getTime() - a.getDateCreated().getTime(); });
  return copies.map(function (f) { return { fichier: f, xlsx: xlsx[f.getName()] || null }; });
}

/** Bouton « Afficher les sauvegardes ». */
function listerSauvegardes() {
  var tz = contexte_(classeur_()).tz;
  return {
    sauvegardes: sauvegardesDisponibles_().map(function (s) {
      return {
        id: s.fichier.getId(), nom: s.fichier.getName(), url: s.fichier.getUrl(),
        date: Utilities.formatDate(s.fichier.getDateCreated(), tz, 'yyyy-MM-dd HH:mm'),
        urlXlsx: s.xlsx ? s.xlsx.getUrl() : ''
      };
    })
  };
}

/** Ouvre une sauvegarde, uniquement si elle figure dans le dossier Sauvegardes (jamais un fichier quelconque). */
function ouvrirSauvegarde_(id) {
  var s = sauvegardesDisponibles_().filter(function (x) { return x.fichier.getId() === id; })[0];
  if (!s) throw new Error('Sauvegarde introuvable dans Outil_Brunants/Sauvegardes (supprimée ou déplacée ?). Cliquez sur « Afficher les sauvegardes ».');
  if (id === classeur_().getId()) throw new Error('Sécurité : ce fichier est le classeur de l\'outil lui-même.');
  return { nom: s.fichier.getName(), classeur: SpreadsheetApp.openById(id) };
}

/** Lignes non vides d'un onglet (hors en-têtes) ; null si l'onglet n'existe pas. */
function lignesOnglet_(ss, table) {
  var f = ss.getSheetByName(table);
  if (!f) return null;
  if (f.getLastRow() < 2) return { entetes: f.getLastColumn() ? f.getRange(1, 1, 1, f.getLastColumn()).getValues()[0] : [], lignes: [] };
  var v = f.getDataRange().getValues();
  return { entetes: v[0], lignes: v.slice(1).filter(function (l) { return !l.every(estVide_); }) };
}

/** Bouton « Vérifier » : la sauvegarde s'ouvre-t-elle, et que contient-elle par rapport au classeur actuel ? */
function verifierSauvegarde(id) {
  var s = ouvrirSauvegarde_(id);
  var ss = classeur_();
  var manquants = [], total = 0;
  var tables = TABLES_DONNEES.map(function (t) {
    var b = lignesOnglet_(s.classeur, t), a = lignesOnglet_(ss, t);
    if (!b && !SCHEMA[t].facultatif) manquants.push(t); else if (b) total += b.lignes.length;   // lot 11 : onglet facultatif (Maillons)
    return { table: t, sauvegarde: b ? b.lignes.length : null, actuel: a ? a.lignes.length : 0 };
  });
  return {
    tables: tables, manquants: manquants,
    message: manquants.length
      ? 'Sauvegarde incomplète : onglet(s) ' + manquants.join(', ') + ' absent(s). Elle ne peut pas servir à une restauration.'
      : 'Sauvegarde lisible : ' + TABLES_DONNEES.length + ' onglets de données, ' + total + ' ligne(s) au total. Elle peut servir à une restauration.'
  };
}

/**
 * Bouton « Restaurer » : recopie les onglets de données de la sauvegarde dans le classeur de l'outil
 * (même adresse, mêmes droits). Les colonnes sont reprises par leur titre (une sauvegarde d'une version
 * précédente se restaure : les colonnes ajoutées depuis restent vides). Paramètres et journal conservés.
 * Une sauvegarde de l'état actuel est faite juste avant.
 */
function restaurerSauvegarde(id) {
  var res = avecVerrou_(function () {
    var ss = classeur_();
    if (estCopieTest_(ss)) throw new Error('Ce classeur est une copie de test : restaurez depuis l\'outil principal.');
    var s = ouvrirSauvegarde_(id);
    // 1. Lecture complète de la sauvegarde AVANT la sauvegarde de sécurité (la rotation pourrait la mettre à la corbeille)
    var source = {}, manquants = [];
    TABLES_DONNEES.forEach(function (t) { source[t] = lignesOnglet_(s.classeur, t); if (!source[t] && !SCHEMA[t].facultatif) manquants.push(t); });
    if (manquants.length) throw new Error('Sauvegarde incomplète (onglet(s) ' + manquants.join(', ') + ' absent(s)) : restauration annulée, rien n\'a été modifié.');
    // 2. Sauvegarde de l'état actuel
    var securite = effectuerSauvegarde_('Avant restauration de « ' + s.nom + ' »');
    // 3. Recopie, colonne par colonne, d'après les titres
    var bilan = [];
    TABLES_DONNEES.forEach(function (t) {
      var f = ss.getSheetByName(t);
      var src = source[t];
      if (!src) { bilan.push(t + ' inchangé (absent de la sauvegarde)'); return; }   // lot 11 : sauvegarde d'avant le lot 11
      var entetes = f.getRange(1, 1, 1, f.getLastColumn()).getValues()[0];
      var carteDest = carteColonnes_(entetes, SCHEMA[t]), carteSrc = carteColonnes_(src.entetes, SCHEMA[t]);
      var normesSrc = src.entetes.map(normaliserEntete_);
      var depuis = entetes.map(function (h, j) {
        var cle = Object.keys(carteDest).filter(function (k) { return carteDest[k] === j; })[0];
        if (cle) return carteSrc[cle];
        return normesSrc.indexOf(normaliserEntete_(h));   // colonne ajoutée à la main : reprise si même titre
      });
      var lignes = src.lignes.map(function (l) { return depuis.map(function (k) { return k >= 0 && l[k] !== undefined ? l[k] : ''; }); });
      if (f.getLastRow() > 1) f.getRange(2, 1, f.getLastRow() - 1, entetes.length).clearContent();
      if (lignes.length) f.getRange(2, 1, lignes.length, entetes.length).setValues(lignes);
      bilan.push(lignes.length + ' ' + t);
    });
    SpreadsheetApp.flush();
    journaliser_(ss, 'Restauration', 'Classeur', s.nom, 'Données restaurées depuis « ' + s.nom + ' » (' + bilan.join(', ') + ') — sauvegarde préalable « ' + securite.nom + ' »');
    return { message: 'Restauration terminée depuis « ' + s.nom + ' ».\n' + bilan.join(', ') + '.\nL\'état d\'avant est conservé dans « ' + securite.nom + ' ».' };
  });
  return reponse_(res.message);
}

/* =====================================================================
 *  E-MAILS
 * ===================================================================== */

/**
 * Envoie un e-mail en respectant le mode entraînement et le quota quotidien.
 *  - Mode entraînement : UN seul message, envoyé à l'e-mail de test, qui liste
 *    les destinataires réels. Aucun adhérent ne reçoit rien.
 *  - Mode réel : destinataires en copie cachée, par paquets de 50.
 * Renvoie { envoyes, message }.
 */
function envoyerMail_(destinataires, sujet, corpsHtml, ss, piecesJointes, options) {
  ss = ss || classeur_();
  options = options || {};
  var p = contexte_(ss).params;
  var uniques = [];
  (destinataires || []).forEach(function (d) {
    d = String(d || '').trim();
    if (d && EMAIL_RE_.test(d) && uniques.indexOf(d) < 0) uniques.push(d);
  });
  if (!uniques.length) return { envoyes: 0, prevus: 0, message: 'Aucun destinataire avec une adresse e-mail valide.' };
  var pj = piecesJointes && piecesJointes.length ? { attachments: piecesJointes } : {};
  if (options.inlineImages) pj.inlineImages = options.inlineImages;   // lot 10 : image dans le corps du mail

  var quota = MailApp.getRemainingDailyQuota();
  if (p.MODE_ENTRAINEMENT) {
    if (!p.EMAIL_TEST) throw new Error('Mode entraînement : renseignez l\'e-mail de test dans Administration > Paramètres.');
    if (quota < 1) throw new Error('Quota d\'envoi d\'e-mails atteint pour aujourd\'hui. Réessayez demain.');
    var bandeau = options.direct ? '<div style="font-family:Calibri,Arial;font-size:14px;border:2px solid #F39C12;background:#FEF5E7;padding:10px;margin-bottom:14px">' +
      '<strong>MODE ENTRAÎNEMENT</strong> — en mode réel, ce message serait envoyé à : ' + uniques.map(echapperHtml_).join(', ') + '</div>' :
      '<div style="font-family:Calibri,Arial;font-size:14px;border:2px solid #F39C12;background:#FEF5E7;padding:10px;margin-bottom:14px">' +
      '<strong>MODE ENTRAÎNEMENT</strong> — en mode réel, ce message partirait du compte de l\'association : ' +
      'champ « À » = ' + echapperHtml_(Session.getEffectiveUser().getEmail()) + ' (preuve de l\'envoi dans « Messages envoyés »), ' +
      'adhérents en <strong>copie cachée (Cci)</strong>, invisibles les uns des autres. ' + uniques.length + ' destinataire(s) en Cci :<br>' +
      uniques.map(echapperHtml_).join(', ') + '</div>';
    MailApp.sendEmail(Object.assign({ to: p.EMAIL_TEST, subject: '[ENTRAÎNEMENT] ' + sujet, htmlBody: bandeau + corpsHtml, name: 'Les Brunants' }, pj));
    journaliser_(ss, 'E-mail', '', '', 'Mode entraînement : « ' + sujet + ' » redirigé vers ' + p.EMAIL_TEST + ' (' + uniques.length + ' destinataire(s) prévus)');
    return { envoyes: 1, prevus: uniques.length, message: 'Mode entraînement : le message a été envoyé uniquement à ' + p.EMAIL_TEST + ' (au lieu de ' + uniques.length + ' destinataire(s)).' };
  }

  if (quota < uniques.length) {
    throw new Error('Quota d\'envoi d\'e-mails insuffisant : il reste ' + quota + ' envoi(s) possible(s) aujourd\'hui pour ' +
      uniques.length + ' destinataire(s). Réessayez demain ou réduisez la liste.');
  }
  var expediteur = Session.getEffectiveUser().getEmail();
  if (options.direct) {   // lot 9 : fiche d'inscription ou point des paiements, envoyé à l'organisateur lui-même
    MailApp.sendEmail(Object.assign({ to: uniques.join(','), subject: sujet, htmlBody: corpsHtml, name: 'Les Brunants' }, pj));
    journaliser_(ss, 'E-mail', '', '', '« ' + sujet + ' » envoyé à ' + uniques.join(', '));
    return { envoyes: uniques.length, prevus: uniques.length, message: 'E-mail envoyé à ' + uniques.join(', ') + '.' };
  }
  for (var i = 0; i < uniques.length; i += TAILLE_LOT_EMAILS) {
    // « À » = le compte de l'association (copie dans « Messages envoyés »), adhérents en copie cachée
    MailApp.sendEmail(Object.assign({ to: expediteur, bcc: uniques.slice(i, i + TAILLE_LOT_EMAILS).join(','),
                        subject: sujet, htmlBody: corpsHtml, name: 'Les Brunants' }, pj));
  }
  journaliser_(ss, 'E-mail', '', '', '« ' + sujet + ' » envoyé en copie cachée à ' + uniques.length + ' destinataire(s)');
  return { envoyes: uniques.length, prevus: uniques.length, message: 'E-mail envoyé en copie cachée (Cci) à ' + uniques.length + ' destinataire(s).' };
}

/** Bouton « Envoyer un e-mail de test » (Administration). */
function envoyerMailTest() {
  var ss = classeur_();
  var p = contexte_(ss).params;
  var destinataires = p.MODE_ENTRAINEMENT
    ? ['adherent.fictif.1@exemple.fr', 'adherent.fictif.2@exemple.fr', 'adherent.fictif.3@exemple.fr']
    : [emailUtilisateur_()];
  var res = envoyerMail_(destinataires, 'Test de l\'outil de gestion',
    '<p style="font-family:Calibri,Arial;font-size:15px">Bonjour,<br><br>Ceci est un message de test envoyé depuis ' +
    'l\'outil de gestion des Brunants.<br><br>Le bureau</p>', ss);
  return reponse_(res.message);
}


/* =====================================================================
 *  ACTIVITÉS : enregistrement et notification
 * ===================================================================== */

/** Création ou modification d'une activité depuis la fiche, puis règle d'envoi de l'annonce (lot 8). */
function enregistrerActivite(obj) {
  obj = obj || {};
  var appliquer = obj.appliquerEcheances === true;
  var recalculer = obj.recalculerInscrits === true;
  delete obj.appliquerEcheances;
  delete obj.recalculerInscrits;
  if (obj.heureEnvoi) obj.heureEnvoi = heureNormalisee_(obj.heureEnvoi) || obj.heureEnvoi;
  var res = avecVerrou_(function () {
    var ss = classeur_();
    var ctx = contexte_(ss);
    // lot 9 : « Terminé » seulement quand il ne reste aucune somme due (suggestion du 24/11)
    if (obj.id && obj.statut === 'Terminé') {
      var avant = lireEnregistrement_(ss, ctx, 'Activites', obj.id);
      var dus = sommesDues_(ss, ctx, obj.id);
      if (avant.statut !== 'Terminé' && dus.total > 0) throw new Error(messageSommesDues_(dus));
    }
    var r = ecrireEnregistrement_(ss, ctx, 'Activites', obj, 'Saisie');
    if (appliquer && !r.creation) {
      var n = appliquerDatesEcheances_(ss, ctx, r.obj);
      r.message += '\n' + (n ? n + ' échéance(s) non payée(s) des inscrits recalée(s) sur les nouvelles dates.' : 'Aucune échéance non payée à recaler.');
    }
    if (recalculer && !r.creation) r.message += '\n' + recalculerInscrits_(ss, ctx, lireEnregistrement_(ss, ctx, 'Activites', r.id));
    // lot 9 : dossier de l'activité sur le Drive (créé à la création, renommé avec l'activité)
    try {
      var act = lireEnregistrement_(ss, ctx, 'Activites', r.id);
      var avaitDossier = !!act.dossierDrive;
      var dossier = dossierActivite_(ss, ctx, act, true);
      if (!avaitDossier && dossier) r.message += '\nDossier de l\'activité créé sur le Drive : Outil_Brunants/' + NOM_DOSSIER_ACTIVITES + '/' + dossier.getName() + '.';
      rangerPieceJointe_(act, dossier);
    } catch (e) {
      r.message += '\nDossier de l\'activité non créé sur le Drive : ' + e.message;
    }
    return r;
  });
  var message = res.message;
  try {
    message += annoncerSiPrevu_(res.id);
  } catch (e) {
    message += '\nAnnonce non envoyée : ' + e.message;
  }
  return reponse_(message, res.id);
}

/* ---------------------------------------------------------------------
 *  Lot 9 (réunion du 24/11/2026) : dossier de l'activité, sommes dues,
 *  clôture, recalcul des échéances, test du mail, point des paiements
 * ------------------------------------------------------------------- */

/** Nom du dossier Drive d'une activité : « ACT-2026-012 — Visite de Chartres ». */
function nomDossierActivite_(act) {
  return (act.id + ' — ' + String(act.nom || '')).replace(/[\\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim();
}
/** ID d'un dossier Drive à partir de son lien (…/folders/ID). */
function idDossierDrive_(lien) {
  var t = String(lien || '');
  var m = t.match(/folders\/([-\w]{10,})/) || t.match(/[?&]id=([-\w]{10,})/);
  return m ? m[1] : '';
}

/**
 * Dossier de l'activité dans Outil_Brunants/Activites (créé si besoin quand « creer » est vrai).
 * Il est renommé si l'intitulé de l'activité change. Le lien est noté dans la fiche (colonne « Dossier de l'activité »).
 */
function dossierActivite_(ss, ctx, act, creer) {
  var nom = nomDossierActivite_(act);
  var id = idDossierDrive_(act.dossierDrive);
  if (id) {
    try {
      var existant = DriveApp.getFolderById(id);
      if (!existant.isTrashed()) {
        if (existant.getName() !== nom) existant.setName(nom);
        return existant;
      }
    } catch (e) { /* dossier supprimé : on le recrée */ }
  }
  if (!creer) return null;
  var props = PropertiesService.getScriptProperties();
  var parent = dossierMemorise_(props, 'ID_DOSSIER_ACTIVITES');
  if (!parent) {
    var racine = dossierMemorise_(props, 'ID_DOSSIER') || sousDossier_(DriveApp.getRootFolder(), NOM_DOSSIER);
    parent = sousDossier_(racine, NOM_DOSSIER_ACTIVITES);
    props.setProperty('ID_DOSSIER_ACTIVITES', parent.getId());
  }
  var dossier = sousDossier_(parent, nom);
  act.dossierDrive = dossier.getUrl();
  majChampsActivite_(ss, ctx, act.id, { dossierDrive: act.dossierDrive });
  journaliser_(ss, 'Automatisation', 'Activites', act.id, 'Dossier de l\'activité créé sur le Drive : ' + NOM_DOSSIER_ACTIVITES + '/' + nom);
  return dossier;
}

/** La plaquette déposée avant la création de l'activité (dossier Pieces_jointes) rejoint le dossier de l'activité. */
function rangerPieceJointe_(act, dossier) {
  var id = idDrive_(act.pieceJointe);
  if (!id || !dossier) return;
  try {
    var f = DriveApp.getFileById(id);
    var pieces = dossierMemorise_(PropertiesService.getScriptProperties(), 'ID_PIECES');
    if (pieces && estDansDossier_(f, pieces)) f.moveTo(dossier);
  } catch (e) { /* fichier d'un autre compte : il reste où il est */ }
}

/** Sommes encore dues pour une activité : échéances non payées des inscrits. */
function sommesDues_(ss, ctx, activiteId) {
  var adherents = {};
  lireTable_(ss, 'Adherents', [], ctx).forEach(function (a) { adherents[a.id] = a; });
  var ech = lireTable_(ss, 'Echeances', [], ctx);
  var total = 0, personnes = [];
  lireTable_(ss, 'Inscriptions', [], ctx).forEach(function (i) {
    if (i.activiteId !== activiteId || i.statut !== 'Inscrit') return;
    var reste = 0;
    ech.forEach(function (e) { if (e.inscriptionId === i.id && !e.paye) reste += Number(e.montant || 0); });
    reste = Math.round(reste * 100) / 100;
    if (reste > 0) { total += reste; personnes.push({ nom: nomComplet_(adherents[i.adherentId] || {}), reste: reste }); }
  });
  personnes.sort(function (a, b) { return a.nom.localeCompare(b.nom); });
  return { total: Math.round(total * 100) / 100, personnes: personnes };
}
function messageSommesDues_(dus) {
  var liste = dus.personnes.slice(0, 8).map(function (p) { return p.nom + ' (' + p.reste + ' €)'; }).join(', ');
  return 'L\'activité ne peut pas passer à « Terminé » : il reste ' + dus.total + ' € à encaisser auprès de ' + dus.personnes.length +
    ' inscrit(s) : ' + liste + (dus.personnes.length > 8 ? '…' : '') + '. Encaissez ou désinscrivez d\'abord, puis clôturez l\'activité.';
}

/**
 * « Clôturer l'activité » : passe à « Terminé » s'il ne reste aucune somme due,
 * et renvoie le récapitulatif pour la trésorière (inscrits, encaissé, remboursé, dépenses, solde).
 */
function cloturerActivite(id) {
  var res = avecVerrou_(function () {
    var ss = classeur_();
    var ctx = contexte_(ss);
    var act = lireEnregistrement_(ss, ctx, 'Activites', id);
    if (act.statut === 'Annulé') throw new Error('L\'activité est annulée : elle ne se clôture pas.');
    var dus = sommesDues_(ss, ctx, id);
    if (dus.total > 0) throw new Error(messageSommesDues_(dus));
    var recap = recapitulatifActivite_(ss, ctx, act);
    if (act.statut !== 'Terminé') majChampsActivite_(ss, ctx, id, { statut: 'Terminé' });
    journaliser_(ss, 'Clôture', 'Activites', id, '« ' + act.nom + ' » clôturée : ' + recap.texte);
    return { message: 'Activité « ' + act.nom + ' » clôturée (statut « Terminé »). Récapitulatif : ' + recap.texte, recap: recap };
  });
  return reponse_(res.message, id, { recap: res.recap });
}

/** Chiffres de clôture d'une activité (toutes années confondues). */
function recapitulatifActivite_(ss, ctx, act) {
  var inscrits = lireTable_(ss, 'Inscriptions', [], ctx).filter(function (i) { return i.activiteId === act.id && i.statut === 'Inscrit'; }).length;
  var r = { inscrits: inscrits, encaisse: 0, rembourse: 0, depenses: 0, parAnnee: {} };
  function an(d) { var a = String(d || '').slice(0, 4) || '—'; r.parAnnee[a] = r.parAnnee[a] || { recettes: 0, depenses: 0 }; return r.parAnnee[a]; }
  lireTable_(ss, 'Recettes', [], ctx).forEach(function (x) {
    if (x.activiteId !== act.id) return;
    var m = Number(x.montant || 0);
    if (m < 0) r.rembourse += -m; else r.encaisse += m;
    an(x.date).recettes += m;
  });
  lireTable_(ss, 'Depenses', [], ctx).forEach(function (x) {
    if (x.activiteId !== act.id) return;
    r.depenses += Number(x.montant || 0);
    an(x.date).depenses += Number(x.montant || 0);
  });
  ['encaisse', 'rembourse', 'depenses'].forEach(function (k) { r[k] = Math.round(r[k] * 100) / 100; });
  r.solde = Math.round((r.encaisse - r.rembourse - r.depenses) * 100) / 100;
  r.texte = inscrits + ' inscrit(s), ' + r.encaisse + ' € encaissés' + (r.rembourse ? ', ' + r.rembourse + ' € remboursés' : '') +
    ', ' + r.depenses + ' € de dépenses, solde ' + r.solde + ' €.';
  return r;
}

/**
 * Lot 9 (suggestion « verrou sur l'échéancier ») : après un changement du coût ou du nombre d'échéances,
 * recalcule les inscrits existants qui n'ont encore RIEN payé (montant dû et cases de paiement).
 * Les inscrits ayant déjà payé une échéance gardent leur échéancier (signalés dans le message).
 */
function recalculerInscrits_(ss, ctx, act) {
  var inscriptions = lireTable_(ss, 'Inscriptions', [], ctx).filter(function (i) { return i.activiteId === act.id && i.statut === 'Inscrit'; });
  var ech = lireTable_(ss, 'Echeances', [], ctx);
  var refaits = 0, gardes = 0, aSupprimer = [], nouvelles = [];
  inscriptions.forEach(function (i) {
    var cases = ech.filter(function (e) { return e.inscriptionId === i.id; });
    if (cases.some(function (e) { return e.paye; })) { gardes++; return; }
    cases.forEach(function (e) { aSupprimer.push(e.id); });
    i.montantDu = Number(act.prixParPersonne || 0);
    delete i._ligne;
    ecrireEnregistrement_(ss, ctx, 'Inscriptions', i, 'Échéancier recalculé', 'Automatisation');
    nouvelles = nouvelles.concat(planifierEcheances_(i, act));
    refaits++;
  });
  if (aSupprimer.length) supprimerParIds_(ss, 'Echeances', aSupprimer);
  if (nouvelles.length) ajouterEnBloc_(ss, ctx, 'Echeances', nouvelles, nouvelles.length + ' case(s) de paiement recalculée(s) pour « ' + act.nom + ' »');
  return (refaits ? refaits + ' inscrit(s) sans paiement : montant dû et échéances recalculés.' : 'Aucun inscrit à recalculer.') +
    (gardes ? ' ' + gardes + ' inscrit(s) ayant déjà payé gardent leur échéancier.' : '');
}

/**
 * « M'envoyer un test » : le mail d'annonce tel que les adhérents le recevront,
 * envoyé UNIQUEMENT à l'adresse du compte des Brunants (même en mode réel).
 * La fiche n'a pas besoin d'être enregistrée : le texte en cours de saisie est utilisé.
 */
function envoyerTestAnnonce(obj) {
  obj = obj || {};
  if (!String(obj.descriptif || '').trim()) throw new Error('Le descriptif est vide : rédigez d\'abord le texte du mail.');
  var ss = classeur_();
  var adresse = Session.getEffectiveUser().getEmail();
  if (!adresse) throw new Error('Adresse du compte introuvable.');
  if (MailApp.getRemainingDailyQuota() < 1) throw new Error('Quota d\'envoi d\'e-mails atteint pour aujourd\'hui.');
  var pj = pieceJointeBlob_(obj.pieceJointe);
  var image = imageMailBlob_(obj.imageMail);   // lot 10
  var opts = { to: adresse, subject: '[TEST] ' + String(obj.nom || 'Annonce'), name: 'Les Brunants', htmlBody: corpsAnnonce_(obj, !!image) };
  if (pj) opts.attachments = [pj];
  if (image) opts.inlineImages = { plaquette: image };
  MailApp.sendEmail(opts);
  journaliser_(ss, 'E-mail', 'Activites', obj.id || '', 'Test de l\'annonce « ' + (obj.nom || '') + ' » envoyé à ' + adresse);
  return { ok: true, message: 'Mail de test envoyé à ' + adresse + ' (et à personne d\'autre). Vérifiez-le dans la boîte de réception des Brunants.' };
}

/** Corps du « point des paiements » envoyé à l'organisateur : payés, impayés, reste dû. */
function corpsPointPaiements_(ss, ctx, act) {
  var adherents = {};
  lireTable_(ss, 'Adherents', [], ctx).forEach(function (a) { adherents[a.id] = a; });
  var ech = lireTable_(ss, 'Echeances', [], ctx);
  var lignes = lireTable_(ss, 'Inscriptions', [], ctx).filter(function (i) { return i.activiteId === act.id && i.statut === 'Inscrit'; }).map(function (i) {
    var cases = ech.filter(function (e) { return e.inscriptionId === i.id; });
    var paye = 0, reste = 0;
    cases.forEach(function (e) { if (e.paye) paye += Number(e.montant || 0); else reste += Number(e.montant || 0); });
    return { nom: nomComplet_(adherents[i.adherentId] || {}), paye: Math.round(paye * 100) / 100, reste: Math.round(reste * 100) / 100 };
  }).sort(function (a, b) { return (b.reste > 0) - (a.reste > 0) || a.nom.localeCompare(b.nom); });
  var impayes = lignes.filter(function (l) { return l.reste > 0; });
  var td = 'style="border:1px solid #D5DBDB;padding:4px 8px"';
  var html = '<div style="font-family:Calibri,Arial;font-size:15px;color:#1C2833">' +
    '<p>Bonjour,</p><p>Voici le point des paiements pour <strong>' + echapperHtml_(act.nom) + '</strong> (' + isoVersFr_(act.dateDebut) + ') au ' + isoVersFr_(aujourdhuiIso_(ctx)) + ' : ' +
    lignes.length + ' inscrit(s), <strong>' + (lignes.length - impayes.length) + ' à jour</strong>, <strong style="color:#C0392B">' + impayes.length + ' avec un reste dû</strong>.</p>' +
    '<table style="border-collapse:collapse;font-size:14px"><tr style="background:#1A5276;color:#fff"><th ' + td + '>Participant</th><th ' + td + '>Payé</th><th ' + td + '>Reste dû</th></tr>' +
    lignes.map(function (l) {
      return '<tr><td ' + td + '>' + echapperHtml_(l.nom) + '</td><td ' + td + ' align="right">' + l.paye + ' €</td><td ' + td + ' align="right"' +
        (l.reste > 0 ? ' style="color:#C0392B;font-weight:bold"' : '') + '>' + (l.reste > 0 ? l.reste + ' €' : 'à jour') + '</td></tr>';
    }).join('') + '</table><p style="color:#5D6D7E;font-size:13px">Message envoyé automatiquement par l\'outil de gestion des Brunants.</p></div>';
  return { html: html, nb: lignes.length, impayes: impayes.length };
}

/** Envoie le point des paiements à l'organisateur et le note dans la fiche. */
function envoyerPointPaiements_(ss, ctx, act) {
  var org = act.organisateur ? lireTable_(ss, 'Adherents', [], ctx).filter(function (a) { return a.id === act.organisateur; })[0] : null;
  if (!org) throw new Error('aucun organisateur n\'est indiqué dans la fiche de l\'activité.');
  if (!org.email) throw new Error(nomComplet_(org) + ' (organisateur) n\'a pas d\'adresse e-mail.');
  var c = corpsPointPaiements_(ss, ctx, act);
  var r = envoyerMail_([org.email], 'Point des paiements : ' + act.nom, c.html, ss, null, { direct: true });
  majChampsActivite_(ss, ctx, act.id, { pointPaiementsEnvoye: horodatageFr_(ctx) + ' — ' + c.nb + ' inscrit(s), ' + c.impayes + ' avec un reste dû' + (ctx.params.MODE_ENTRAINEMENT ? ' (mode entraînement)' : '') });
  journaliser_(ss, 'Point paiements', 'Activites', act.id, act.nom + ' — ' + r.message);
  return 'Point des paiements envoyé à ' + nomComplet_(org) + ' : ' + r.message;
}

/** Bouton « Envoyer le point des paiements à l'organisateur ». */
function envoyerPointPaiements(id) {
  var msg = avecVerrou_(function () {
    var ss = classeur_();
    var ctx = contexte_(ss);
    return envoyerPointPaiements_(ss, ctx, lireEnregistrement_(ss, ctx, 'Activites', id));
  });
  return reponse_(msg, id);
}

/* ---------------------------------------------------------------------
 *  Annonce par mail : règle d'envoi (CR du 10/11/2026)
 *   - « En préparation » : aucun envoi ;
 *   - « Ouvert aux inscriptions » sans date d'envoi : envoi à l'enregistrement ;
 *   - « Ouvert aux inscriptions » avec date et heure : envoi à ce moment-là ;
 *   - une seule relance, à la date de relance, aux adhérents pas encore inscrits.
 *  Le mail ne contient que le descriptif, et la pièce jointe éventuelle.
 * ------------------------------------------------------------------- */
var HEURE_ENVOI_DEFAUT = '09:00';

/** « 9:5 » refusé, « 9:05 » → « 09:05 » ; '' si illisible. */
function heureNormalisee_(h) {
  var m = String(h || '').trim().match(/^(\d{1,2}):(\d{2})$/);
  return m && Number(m[1]) < 24 && Number(m[2]) < 60 ? ('0' + m[1]).slice(-2) + ':' + m[2] : '';
}
/** Maintenant, « yyyy-MM-dd HH:mm » dans le fuseau du classeur (comparable comme un texte). */
function maintenantIso_(ctx) {
  return Utilities.formatDate(new Date(), (ctx && ctx.tz) || 'Europe/Paris', 'yyyy-MM-dd HH:mm');
}
function horodatageFr_(ctx) {
  return Utilities.formatDate(new Date(), (ctx && ctx.tz) || 'Europe/Paris', 'dd/MM/yyyy HH:mm');
}
/** Moment prévu de l'annonce (« yyyy-MM-dd HH:mm »), '' = dès l'enregistrement. */
function momentAnnonce_(act) {
  return act.dateEnvoi ? act.dateEnvoi + ' ' + (heureNormalisee_(act.heureEnvoi) || HEURE_ENVOI_DEFAUT) : '';
}
/** Moment prévu de la relance, '' = pas de relance. */
function momentRelance_(act) {
  return act.dateRelance ? act.dateRelance + ' ' + (heureNormalisee_(act.heureEnvoi) || HEURE_ENVOI_DEFAUT) : '';
}
function annonceReussie_(act) { return !!act.annonceEnvoyee && !/^Échec/.test(String(act.annonceEnvoyee)); }

/** Après un enregistrement : envoie, programme ou n'envoie pas l'annonce. Renvoie un complément de message. */
function annoncerSiPrevu_(id) {
  return avecVerrou_(function () {
    var ss = classeur_();
    var ctx = contexte_(ss);
    var act = lireEnregistrement_(ss, ctx, 'Activites', id);
    if (!act.notification || act.annonceEnvoyee || act.diffEnvoiAutre) return '';   // pas d'annonce demandée, ou déjà partie (lot 10 : ou envoyée autrement)
    var prevu = momentAnnonce_(act);
    var quand = prevu ? ' le ' + isoVersFr_(act.dateEnvoi) + ' à ' + prevu.slice(11) : '';
    if (act.statut === 'En préparation') {
      return '\nAucun mail envoyé : l\'activité est « En préparation ». L\'annonce partira quand elle sera « Ouvert aux inscriptions »' +
        (quand ? ', au plus tôt' + quand : '') + '.';
    }
    if (act.statut !== 'Ouvert aux inscriptions') return '';
    if (prevu && prevu > maintenantIso_(ctx)) return '\nAnnonce programmée' + quand + '.' + (act.dateRelance ? ' Relance prévue le ' + isoVersFr_(act.dateRelance) + '.' : '');
    return '\n' + envoyerAnnonce_(ss, ctx, act, 'annonce').message;
  });
}

/**
 * Corps du mail : uniquement le texte rédigé (descriptif), retours à la ligne conservés.
 * Lot 10 (CR du 09/12) : avecImage → l'image de la plaquette s'affiche sous le texte (cid:plaquette).
 */
function corpsAnnonce_(act, avecImage) {
  return '<div style="font-family:Calibri,Arial;font-size:15px;color:#1C2833;line-height:1.5">' +
    echapperHtml_(String(act.descriptif || '').trim()).replace(/\r?\n/g, '<br>') +
    (avecImage ? '<br><br><img src="cid:plaquette" alt="Plaquette" style="max-width:100%;width:640px;height:auto;border:0">' : '') + '</div>';
}

/** Image à afficher dans le corps du mail (JPG ou PNG sur le Drive), null s'il n'y en a pas. */
function imageMailBlob_(lien) {
  if (!String(lien || '').trim()) return null;
  var b;
  try { b = pieceJointeBlob_(lien); } catch (e) { throw new Error(String(e.message).replace('pièce jointe', 'image du mail')); }
  var type = String(b.getContentType() || '').toLowerCase();
  if (!/^image\/(jpe?g|png|gif)$/.test(type)) throw new Error('image du mail : le fichier doit être une image JPG ou PNG (type actuel : ' + (type || 'inconnu') + ').');
  return b;
}

/** Nombre d'inscrits (statut « Inscrit ») d'une activité. */
function nbInscrits_(ss, ctx, activiteId) {
  return lireTable_(ss, 'Inscriptions', [], ctx).filter(function (i) { return i.activiteId === activiteId && i.statut === 'Inscrit'; }).length;
}

/** ID d'un fichier Drive à partir de son lien (…/d/ID/…, ?id=ID ou l'ID seul). */
function idDrive_(lien) {
  var t = String(lien || '').trim();
  var m = t.match(/\/d\/([-\w]{10,})/) || t.match(/[?&]id=([-\w]{10,})/) || t.match(/^([-\w]{25,})$/);
  return m ? m[1] : '';
}

/** Fichier joint au mail (null s'il n'y en a pas). Erreur claire si le lien est illisible. */
function pieceJointeBlob_(lien) {
  if (!String(lien || '').trim()) return null;
  var id = idDrive_(lien);
  if (!id) throw new Error('pièce jointe : le lien n\'est pas un lien Google Drive (« ' + lien + ' »).');
  try {
    return DriveApp.getFileById(id).getBlob();
  } catch (e) {
    throw new Error('pièce jointe introuvable sur le Drive ou non partagée avec le compte qui envoie (« ' + lien + ' »).');
  }
}

/** Écrit quelques champs d'une activité (sans repasser par les contrôles du formulaire). */
function majChampsActivite_(ss, ctx, id, valeurs) { majChamps_(ss, ctx, 'Activites', id, valeurs); }

/** Écrit directement des champs tenus par l'outil (sans repasser par les contrôles de saisie). */
function majChamps_(ss, ctx, table, id, valeurs) {
  var f = ss.getSheetByName(table);
  var v = f.getDataRange().getValues();
  var carte = carteColonnes_(v[0], SCHEMA[table]);
  var ligne = ligneParId_(v, carte.id, id);
  if (ligne < 0) return;
  SCHEMA[table].champs.forEach(function (ch) {
    if (valeurs[ch.cle] !== undefined && carte[ch.cle] >= 0) f.getRange(ligne, carte[ch.cle] + 1).setValue(versCellule_(valeurs[ch.cle], ch));
  });
}

/**
 * Envoie l'annonce (ou la relance) d'une activité et note la date d'envoi dans la fiche.
 * Destinataires : adhérents actifs avec une adresse e-mail, sans « Ne plus rien envoyer » ;
 * pour la relance, sans ceux qui sont déjà inscrits. Liste de diffusion paramétrée : un seul envoi vers elle.
 */
function envoyerAnnonce_(ss, ctx, act, nature) {
  var relance = nature === 'relance';
  if (!String(act.descriptif || '').trim()) throw new Error('le descriptif de l\'activité (texte du mail) est vide.');
  var auj = aujourdhuiIso_(ctx);
  var inscrits = {};
  if (relance) lireTable_(ss, 'Inscriptions', [], ctx).forEach(function (i) { if (i.activiteId === act.id && i.statut === 'Inscrit') inscrits[i.adherentId] = true; });
  var destinataires = ctx.params.EMAIL_LISTE ? [ctx.params.EMAIL_LISTE] :
    lireTable_(ss, 'Adherents', [], ctx).filter(function (a) {
      return !a.desinscrit && !a.deces && !a.neRienEnvoyer && a.email && (!a.dateFin || a.dateFin >= auj) && !inscrits[a.id];
    }).map(function (a) { return a.email; });
  var pj = pieceJointeBlob_(act.pieceJointe);
  var image = imageMailBlob_(act.imageMail);
  var r = envoyerMail_(destinataires, (relance ? 'Rappel : ' : '') + act.nom, corpsAnnonce_(act, !!image), ss, pj ? [pj] : null,
    image ? { inlineImages: { plaquette: image } } : {});
  var trace = horodatageFr_(ctx) + ' — ' + (r.prevus || 0) + ' destinataire(s)' + (ctx.params.MODE_ENTRAINEMENT ? ' (mode entraînement)' : '');
  var champs = {};
  champs[relance ? 'relanceEnvoyee' : 'annonceEnvoyee'] = trace;
  // relance demandée mais déjà dépassée (activité restée longtemps « En préparation ») : 10 jours après l'envoi réel
  if (!relance && act.dateRelance && act.dateRelance <= auj) champs.dateRelance = ajouterJours_(auj, 10);
  majChampsActivite_(ss, ctx, act.id, champs);
  journaliser_(ss, relance ? 'Relance' : 'Annonce', 'Activites', act.id, act.nom + ' — ' + r.message + (pj ? ' Pièce jointe : ' + pj.getName() + '.' : '') +
    (image ? ' Image dans le mail : ' + image.getName() + '.' : ''));
  var message = (relance ? 'Relance' : 'Annonce') + ' : ' + r.message;
  // lot 10 (CR du 09/12) : la fiche d'inscription part à l'organisateur AVEC l'annonce (et la plaquette)
  if (!relance && act.envoyerOrganisateur && act.organisateur) {
    try {
      var fiche = ficheInscription_(ss, ctx, act);
      message += envoyerFicheOrganisateur_(ss, ctx, act, fiche, true);
    } catch (e) {
      message += '\nFiche d\'inscription non générée : ' + e.message + '.';
      journaliser_(ss, 'Erreur', 'Activites', act.id, 'Fiche d\'inscription non générée avec l\'annonce : ' + e.message);
    }
  }
  return { message: message };
}

/* =====================================================================
 *  SYNTHÈSE DE LA DIFFUSION DES PLAQUETTES (lot 10, CR du 09/12/2026)
 *  Tableau de Patrice : les dates d'envoi et de relance SONT celles des envois programmés.
 * ===================================================================== */

/** Un envoi de l'outil a vraiment eu lieu (ni échec ni « non envoyée »). */
function envoiFait_(trace) { return !!trace && !/^(Échec|Non envoyée)/.test(String(trace)); }

/**
 * Met à jour une ligne de la synthèse : réponse souhaitée, envoi et relance (programmés ou faits par un autre moyen),
 * Drive, Facebook, commentaire. Modifier la date d'envoi ou de relance reprogramme le vrai mail.
 */
function majDiffusion(id, champs) {
  champs = champs || {};
  var res = avecVerrou_(function () {
    var ss = classeur_();
    var ctx = contexte_(ss);
    var act = lireEnregistrement_(ss, ctx, 'Activites', id);
    var auj = aujourdhuiIso_(ctx);
    var e = [];
    var iso = function (cle, libelle) {
      if (champs[cle] === undefined) return undefined;
      var t = String(champs[cle] || '').trim();
      if (!t) return '';
      var d = texteVersIso_(t);
      if (!d) { e.push('« ' + libelle + ' » : date invalide.'); return undefined; }
      return d;
    };
    var v = {};
    var envoiAutre = iso('diffEnvoiAutre', 'Envoyée par un autre moyen le');
    var relanceAutre = iso('diffRelanceAutre', 'Relance faite par un autre moyen le');
    var dateEnvoi = iso('dateEnvoi', 'Envoi programmé le');
    var dateRelance = iso('dateRelance', 'Relance programmée le');
    if (envoiAutre !== undefined) {
      if (envoiAutre > auj) e.push('« Envoyée par un autre moyen le » ne peut pas être dans le futur (pour un envoi à venir, utilisez la date d\'envoi programmé).');
      else v.diffEnvoiAutre = envoiAutre;
    }
    if (relanceAutre !== undefined) {
      if (relanceAutre > auj) e.push('« Relance faite par un autre moyen le » ne peut pas être dans le futur.');
      else v.diffRelanceAutre = relanceAutre;
    }
    var annonceFaite = envoiFait_(act.annonceEnvoyee);
    var relanceFaite = envoiFait_(act.relanceEnvoyee);
    if (dateEnvoi !== undefined && dateEnvoi !== (act.dateEnvoi || '')) {
      if (annonceFaite) e.push('L\'annonce est déjà partie (' + act.annonceEnvoyee + ') : sa date ne peut plus changer.');
      else if (dateEnvoi && dateEnvoi < auj) e.push('Date d\'envoi passée : si la plaquette est partie par un autre moyen, renseignez « Envoyée par un autre moyen le ».');
      else {
        v.dateEnvoi = dateEnvoi;
        if (dateEnvoi) v.notification = true;   // une date d'envoi programmée = l'outil enverra l'annonce
        if (act.annonceEnvoyee) v.annonceEnvoyee = '';   // échec précédent : nouvel essai à la nouvelle date
      }
    }
    if (dateRelance !== undefined && dateRelance !== (act.dateRelance || '')) {
      var envoi = v.dateEnvoi !== undefined ? v.dateEnvoi : (act.dateEnvoi || '');
      var envoiReel = (v.diffEnvoiAutre !== undefined ? v.diffEnvoiAutre : act.diffEnvoiAutre) || '';
      if (relanceFaite) e.push('La relance est déjà partie (' + act.relanceEnvoyee + ') : sa date ne peut plus changer.');
      else if (dateRelance && dateRelance < auj) e.push('Date de relance passée : si la relance a été faite par un autre moyen, renseignez « Relance faite par un autre moyen le ».');
      else if (dateRelance && envoi && dateRelance <= envoi) e.push('La relance doit être programmée après l\'envoi (' + isoVersFr_(envoi) + ').');
      else if (dateRelance && envoiReel && dateRelance <= envoiReel) e.push('La relance doit être programmée après l\'envoi (' + isoVersFr_(envoiReel) + ').');
      else if (dateRelance && act.dateDebut && dateRelance > act.dateDebut) e.push('La relance doit être programmée avant l\'activité (' + isoVersFr_(act.dateDebut) + ').');
      else {
        v.dateRelance = dateRelance;
        if (act.relanceEnvoyee) v.relanceEnvoyee = '';   // échec ou « non envoyée » précédent : reprogrammée
      }
    }
    if (e.length) throw new Error(e.join('\n'));
    ['diffDrive', 'diffFacebook'].forEach(function (k) { if (champs[k] !== undefined) v[k] = champs[k] === true || champs[k] === 'Oui' || champs[k] === 'oui'; });
    ['diffCommentaire', 'reponseAvant'].forEach(function (k) { if (champs[k] !== undefined) v[k] = String(champs[k] || '').trim(); });
    if (v.reponseAvant) { var r = texteVersIso_(v.reponseAvant); if (r) v.reponseAvant = r; }
    var changes = Object.keys(v).filter(function (k) {
      var avant = act[k], apres = v[k];
      if (typeof apres === 'boolean') return !!avant !== apres;
      return String(avant === undefined || avant === null ? '' : avant) !== String(apres);
    });
    if (!changes.length) return { id: act.id, message: 'Diffusion « ' + act.nom + ' » : aucun changement.' };
    v.diffMaj = isoVersFr_(auj);
    majChampsActivite_(ss, ctx, act.id, v);
    var libelles = {};
    SCHEMA.Activites.champs.forEach(function (ch) { libelles[ch.cle] = ch.libelle; });
    journaliser_(ss, 'Modification', 'Activites', act.id, 'Synthèse de la diffusion : ' + changes.map(function (k) { return libelles[k] || k; }).join(', '));
    var msg = 'Diffusion « ' + act.nom + ' » mise à jour.';
    if (v.dateEnvoi) msg += ' Annonce programmée le ' + isoVersFr_(v.dateEnvoi) + (act.statut === 'En préparation' ? ' (elle partira quand l\'activité sera « Ouvert aux inscriptions »)' : '') + '.';
    if (v.dateRelance) msg += ' Relance programmée le ' + isoVersFr_(v.dateRelance) + '.';
    if (v.dateRelance === '' && act.dateRelance) msg += ' Relance supprimée.';
    if (v.diffEnvoiAutre && !annonceFaite) msg += ' L\'outil n\'enverra pas l\'annonce (déjà faite par un autre moyen).';
    if (v.diffRelanceAutre && !relanceFaite) msg += ' L\'outil n\'enverra pas la relance.';
    return { id: act.id, message: msg };
  });
  return reponse_(res.message, res.id);
}

/** Bouton « Envoyer l'annonce maintenant » (premier envoi manuel ou renvoi). */
function notifierActivite(id) {
  var msg = avecVerrou_(function () {
    var ss = classeur_();
    var ctx = contexte_(ss);
    var act = lireEnregistrement_(ss, ctx, 'Activites', id);
    if (act.statut === 'En préparation') throw new Error('Activité « En préparation » : aucun mail n\'est envoyé. Passez-la d\'abord à « Ouvert aux inscriptions ».');
    return envoyerAnnonce_(ss, ctx, act, 'annonce').message;
  });
  return reponse_(msg, id);
}

/**
 * Lancée automatiquement tous les quarts d'heure (déclencheur installé par setup) :
 * envoie les annonces programmées et les relances arrivées à échéance.
 * Un échec est noté dans la fiche (« Échec … ») et au journal, sans nouvel essai automatique.
 */
function envoisProgrammes() {
  var ss = classeur_();
  var ctx = contexte_(ss);
  var maintenant = maintenantIso_(ctx), auj = aujourdhuiIso_(ctx);
  var bilan = [];
  lireTable_(ss, 'Activites', [], ctx).forEach(function (a) {
    if (!a.notification || a.statut !== 'Ouvert aux inscriptions') return;
    var nature = '';
    // lot 10 : plaquette ou relance faite « par un autre moyen » (synthèse de la diffusion) → l'outil ne l'envoie pas
    if (!a.annonceEnvoyee && !a.diffEnvoiAutre) nature = momentAnnonce_(a) <= maintenant ? 'annonce' : '';
    else if ((annonceReussie_(a) || a.diffEnvoiAutre) && !a.relanceEnvoyee && !a.diffRelanceAutre && a.dateRelance && momentRelance_(a) <= maintenant && (!a.dateDebut || a.dateDebut >= auj)) nature = 'relance';
    if (!nature) return;
    try {
      bilan.push(avecVerrou_(function () {
        var act = lireEnregistrement_(ss, ctx, 'Activites', a.id);   // relue sous verrou : jamais deux envois
        if (nature === 'annonce' ? act.annonceEnvoyee : act.relanceEnvoyee) return '';
        // lot 10 (CR du 09/12) : pas de relance quand toutes les places sont prises, même si le statut n'est pas « Complet »
        if (nature === 'relance' && Number(act.maxParticipants) > 0) {
          var nb = nbInscrits_(ss, ctx, act.id);
          if (nb >= Number(act.maxParticipants)) {
            majChampsActivite_(ss, ctx, act.id, { relanceEnvoyee: 'Non envoyée : complet (' + nb + '/' + act.maxParticipants + ') le ' + horodatageFr_(ctx) });
            journaliser_(ss, 'Relance', 'Activites', act.id, act.nom + ' — relance non envoyée : toutes les places sont prises (' + nb + '/' + act.maxParticipants + ').');
            return 'Relance « ' + act.nom + ' » non envoyée : complet.';
          }
        }
        return envoyerAnnonce_(ss, ctx, act, nature).message;
      }));
    } catch (e) {
      var champs = {};
      champs[nature === 'relance' ? 'relanceEnvoyee' : 'annonceEnvoyee'] = 'Échec ' + horodatageFr_(ctx) + ' : ' + e.message;
      majChampsActivite_(ss, ctx, a.id, champs);
      journaliser_(ss, 'Erreur', 'Activites', a.id, (nature === 'relance' ? 'Relance' : 'Annonce') + ' programmée non envoyée : ' + e.message);
    }
  });
  // lot 9 : point des paiements envoyé à l'organisateur N jours avant l'activité (paramètre JOURS_POINT_PAIEMENTS)
  var jours = Number(ctx.params.JOURS_POINT_PAIEMENTS);
  if (jours > 0) {
    var avecInscrits = {};
    lireTable_(ss, 'Inscriptions', [], ctx).forEach(function (i) { if (i.statut === 'Inscrit') avecInscrits[i.activiteId] = true; });
    lireTable_(ss, 'Activites', [], ctx).forEach(function (a) {
      if (!a.envoyerOrganisateur || !a.organisateur || a.pointPaiementsEnvoye || !avecInscrits[a.id]) return;
      if (['Ouvert aux inscriptions', 'Complet'].indexOf(a.statut) < 0 || !a.dateDebut || a.dateDebut < auj) return;
      if (ajouterJours_(a.dateDebut, -jours) > auj) return;
      try {
        bilan.push(avecVerrou_(function () {
          var act = lireEnregistrement_(ss, ctx, 'Activites', a.id);
          return act.pointPaiementsEnvoye ? '' : envoyerPointPaiements_(ss, ctx, act);
        }));
      } catch (e) {
        majChampsActivite_(ss, ctx, a.id, { pointPaiementsEnvoye: 'Échec ' + horodatageFr_(ctx) + ' : ' + e.message });
        journaliser_(ss, 'Erreur', 'Activites', a.id, 'Point des paiements non envoyé : ' + e.message);
      }
    });
  }
  // lot 11 : le Maillon programmé, puis les lots suivants d'un Maillon en cours d'envoi
  lireTable_(ss, 'Maillons', [], ctx).forEach(function (m) {
    if (m.statut === 'Programmé' && momentMaillon_(m) <= maintenant) {
      try { bilan.push(avecVerrou_(function () { var x = lireEnregistrement_(ss, ctx, 'Maillons', m.id); return x.statut === 'Programmé' ? demarrerEnvoiMaillon_(ss, ctx, x) : ''; })); }
      catch (e) { majChamps_(ss, ctx, 'Maillons', m.id, { suivi: 'Échec ' + horodatageFr_(ctx) + ' : ' + e.message }); journaliser_(ss, 'Erreur', 'Maillons', m.id, 'Maillon programmé non envoyé : ' + e.message); }
    } else if (m.statut === 'En cours') {
      try { bilan.push(avecVerrou_(function () { var x = lireEnregistrement_(ss, ctx, 'Maillons', m.id); return x.statut === 'En cours' ? envoyerLotMaillon_(ss, ctx, x) : ''; })); }
      catch (e) { majChamps_(ss, ctx, 'Maillons', m.id, { suivi: 'Échec ' + horodatageFr_(ctx) + ' : ' + e.message + ' (nouvel essai au prochain passage)' }); journaliser_(ss, 'Erreur', 'Maillons', m.id, 'Lot du Maillon non envoyé : ' + e.message); }
    }
  });
  return bilan.filter(Boolean);
}

/**
 * Pièce jointe choisie sur le PC (fiche ou plaquette) : rangée dans Outil_Brunants/Pieces_jointes.
 * Renvoie le lien Drive à mettre dans la fiche activité.
 */
function deposerPieceJointe(nom, typeMime, base64, activiteId) {
  if (!base64) throw new Error('Fichier vide.');
  var props = PropertiesService.getScriptProperties();
  var dossier = null, ou = NOM_DOSSIER_PIECES;
  if (activiteId) {   // lot 9 : activité déjà enregistrée → directement dans son dossier
    try {
      var ss0 = classeur_(), ctx0 = contexte_(ss0);
      dossier = dossierActivite_(ss0, ctx0, lireEnregistrement_(ss0, ctx0, 'Activites', activiteId), true);
      ou = NOM_DOSSIER_ACTIVITES + '/' + dossier.getName();
    } catch (e) { dossier = null; }
  }
  if (!dossier) dossier = dossierMemorise_(props, 'ID_PIECES');
  if (!dossier) {
    var racine = dossierMemorise_(props, 'ID_DOSSIER');
    if (!racine) throw new Error('Dossier Outil_Brunants introuvable : relancez setup().');
    dossier = sousDossier_(racine, NOM_DOSSIER_PIECES);
    props.setProperty('ID_PIECES', dossier.getId());
  }
  var blob = Utilities.newBlob(Utilities.base64Decode(base64), typeMime || 'application/octet-stream', String(nom || 'piece_jointe'));
  var fichier = dossier.createFile(blob);
  journaliser_(classeur_(), 'Pièce jointe', 'Activites', activiteId || '', 'Fichier « ' + nom + ' » déposé dans ' + ou);
  return { ok: true, url: fichier.getUrl(), nom: String(nom || ''), message: 'Fichier « ' + nom + ' » déposé sur le Drive (dossier ' + ou + ').' };
}

/**
 * Report d'une activité à une autre date (ex. sortie reportée à l'année suivante).
 * L'activité garde son ID, ses inscrits et ses paiements ; les dates des échéances non payées
 * sont décalées du même nombre de jours. Les recettes et dépenses déjà passées restent
 * dans l'année où elles ont été payées (la fiche les rappelle pour information).
 */
function reporterActivite(id, nouvelleDate, decalerEcheances) {
  var res = avecVerrou_(function () {
    var ss = classeur_();
    var ctx = contexte_(ss);
    var act = lireEnregistrement_(ss, ctx, 'Activites', id);
    var iso = texteVersIso_(nouvelleDate);
    if (!iso) throw new Error('Nouvelle date de début invalide.');
    if (iso === act.dateDebut) throw new Error('La nouvelle date est identique à la date actuelle.');
    var jours = Math.round((isoVersDate_(iso) - isoVersDate_(act.dateDebut)) / 86400000);
    var champs = { dateDebut: iso };
    if (act.dateFin) champs.dateFin = ajouterJours_(act.dateFin, jours);
    if (!act.dateInitiale) champs.dateInitiale = act.dateDebut;
    if (act.datesEcheances) {
      champs.datesEcheances = datesEcheancesActivite_(act).map(function (d) { return d ? isoVersFr_(ajouterJours_(d, jours)) : ''; }).join('; ');
    }
    if (act.statut === 'Annulé') champs.statut = 'En préparation';
    majChampsActivite_(ss, ctx, id, champs);
    var n = 0;
    if (decalerEcheances !== false) {
      var insIds = {};
      lireTable_(ss, 'Inscriptions', [], ctx).forEach(function (i) { if (i.activiteId === id) insIds[i.id] = true; });
      var f = ss.getSheetByName('Echeances');
      var v = f.getDataRange().getValues();
      var carte = carteColonnes_(v[0], SCHEMA.Echeances);
      var ech = lireTable_(ss, 'Echeances', [], ctx);
      ech.forEach(function (e) {
        if (!insIds[e.inscriptionId] || e.paye || !e.datePrevue) return;
        var ligne = ligneParId_(v, carte.id, e.id);
        if (ligne > 0) { f.getRange(ligne, carte.datePrevue + 1).setValue(isoVersDate_(ajouterJours_(e.datePrevue, jours))); n++; }
      });
    }
    var resume = '« ' + act.nom + ' » reportée du ' + isoVersFr_(act.dateDebut) + ' au ' + isoVersFr_(iso) +
      (n ? ' ; ' + n + ' échéance(s) non payée(s) décalée(s) de ' + jours + ' jour(s)' : '') + '.';
    journaliser_(ss, 'Report', 'Activites', id, resume);
    return { message: 'Activité ' + id + ' ' + resume + (champs.statut ? ' Statut remis à « En préparation ».' : '') +
      ' Les recettes et dépenses déjà enregistrées restent dans leur année de paiement.' };
  });
  return reponse_(res.message, id);
}

/* =====================================================================
 *  INSCRIPTIONS ET ÉCHÉANCES
 * ===================================================================== */

function ajouterJours_(iso, jours) {
  var d = isoVersDate_(iso);
  d.setDate(d.getDate() + Math.round(jours));
  return Utilities.formatDate(d, 'Europe/Paris', 'yyyy-MM-dd');
}

/**
 * Cases de paiement d'une inscription : le montant dû est partagé en N échéances
 * (la dernière absorbe les centimes), réparties entre la date d'inscription et la veille de l'activité.
 */
function planifierEcheances_(inscription, act) {
  var n = Math.max(1, Math.min(12, Number(act.nbEcheances) || 1));
  var total = Math.round(Number(inscription.montantDu || 0) * 100);
  if (total <= 0) return [];
  var base = Math.floor(total / n);
  var debut = inscription.dateInscription;
  var finPlan = act.dateDebut ? ajouterJours_(act.dateDebut, -1) : debut;
  var ecart = finPlan > debut ? (isoVersDate_(finPlan) - isoVersDate_(debut)) / 86400000 : 0;
  var choisies = datesEcheancesActivite_(act);   // dates définies dans la fiche activité (peuvent dépasser la date de l'activité)
  var cases = [];
  for (var k = 0; k < n; k++) {
    cases.push({
      inscriptionId: inscription.id, numero: k + 1,
      montant: (k === n - 1 ? total - base * (n - 1) : base) / 100,
      datePrevue: choisies[k] || (n > 1 ? ajouterJours_(debut, ecart * k / (n - 1)) : debut),
      paye: false, rembourse: false
    });
  }
  return cases;
}

/** Dates d'échéances saisies dans la fiche activité → tableau d'ISO (case vide = échelonnement automatique). */
function datesEcheancesActivite_(act) {
  return String(act.datesEcheances || '').split(/[;,]/).map(function (t) { return texteVersIso_(t.trim()) || ''; });
}

/** Applique les dates de la fiche activité aux échéances NON payées des inscrits actuels. Renvoie le nombre d'échéances modifiées. */
function appliquerDatesEcheances_(ss, ctx, act) {
  var dates = datesEcheancesActivite_(act);
  if (!dates.some(function (d) { return d; })) return 0;
  var inscrits = {};
  lireTable_(ss, 'Inscriptions', [], ctx).forEach(function (i) { if (i.activiteId === act.id && i.statut === 'Inscrit') inscrits[i.id] = true; });
  var feuille = ss.getSheetByName('Echeances');
  var valeurs = feuille.getDataRange().getValues();
  var carte = carteColonnes_(valeurs[0], SCHEMA.Echeances);
  var chDate = SCHEMA.Echeances.champs.filter(function (c) { return c.cle === 'datePrevue'; })[0];
  var n = 0;
  lireTable_(ss, 'Echeances', [], ctx).forEach(function (e) {
    var d = dates[Number(e.numero) - 1];
    if (!inscrits[e.inscriptionId] || e.paye || !d || d === e.datePrevue) return;
    feuille.getRange(e._ligne, carte.datePrevue + 1).setValue(versCellule_(d, chDate));
    n++;
  });
  if (n) journaliser_(ss, 'Automatisation', 'Echeances', act.id, n + ' échéance(s) non payée(s) recalée(s) sur les dates de la fiche « ' + act.nom + ' »');
  return n;
}

/** Modifier la date prévue d'une échéance non payée (paiements possibles après la date de l'activité). */
function modifierEcheance(echeanceId, datePrevue) {
  var res = avecVerrou_(function () {
    var ss = classeur_();
    var ctx = contexte_(ss);
    var c = contexteEcheance_(ss, ctx, echeanceId);
    if (c.e.paye) throw new Error('Cette échéance est déjà payée : sa date prévue ne se modifie plus.');
    var d = texteVersIso_(datePrevue || '');
    if (!d) throw new Error('Date prévue invalide.');
    c.e.datePrevue = d;
    ecrireEnregistrement_(ss, ctx, 'Echeances', c.e, 'Date prévue modifiée', 'Modification');
    return { id: c.e.id, message: 'Échéance ' + c.e.numero + ' (' + nomComplet_(c.adh) + ') : date prévue le ' + isoVersFr_(d) + '.' };
  });
  return reponse_(res.message, res.id);
}

/** Inscrire un adhérent à une activité : crée l'inscription et autant de cases de paiement que d'échéances. */
function inscrireActivite(activiteId, adherentId, montantDu) {
  var res = avecVerrou_(function () {
    var ss = classeur_();
    var ctx = contexte_(ss);
    return inscrireUn_(ss, ctx, lireEnregistrement_(ss, ctx, 'Activites', activiteId), adherentId, montantDu);
  });
  return reponse_(res.message, res.id);
}

/**
 * Lot 9 (réunion du 24/11) : inscrire PLUSIEURS adhérents en une seule fois (un seul enregistrement,
 * une seule attente). Chaque personne est contrôlée comme une inscription simple ; une personne refusée
 * (déjà inscrite, archivée, plus de place…) n'empêche pas l'inscription des autres.
 */
function inscrireActivites(activiteId, adherentIds, montantDu) {
  var ids = (adherentIds || []).filter(function (x, i, t) { return x && t.indexOf(x) === i; });
  if (!ids.length) throw new Error('Aucun adhérent choisi.');
  var res = avecVerrou_(function () {
    var ss = classeur_();
    var ctx = contexte_(ss);
    var act = lireEnregistrement_(ss, ctx, 'Activites', activiteId);
    var ok = [], refus = [];
    ids.forEach(function (id) {
      try { inscrireUn_(ss, ctx, act, id, montantDu); ok.push(id); }
      catch (e) { refus.push(e.message); }
    });
    if (!ok.length) throw new Error(refus.join('\n'));
    return { id: act.id, message: ok.length + ' personne(s) inscrite(s) à « ' + act.nom + ' » en une fois.' +
      (refus.length ? '\n' + refus.length + ' refus : ' + refus.join(' · ') : '') };
  });
  return reponse_(res.message, res.id);
}

/** Une inscription (sous verrou) : contrôles, inscription, cases de paiement. */
function inscrireUn_(ss, ctx, act, adherentId, montantDu) {
    var adh = lireEnregistrement_(ss, ctx, 'Adherents', adherentId);
    if (act.statut === 'Annulé') throw new Error('L\'activité « ' + act.nom + ' » est annulée : inscription impossible.');
    if (adh.desinscrit || adh.deces) throw new Error(adh.nom + ' ' + adh.prenom + ' n\'est plus adhérent (fiche archivée) : réinscrivez-le d\'abord dans la rubrique Adhérents.');
    var inscriptions = lireTable_(ss, 'Inscriptions', [], ctx).filter(function (i) { return i.activiteId === act.id && i.statut === 'Inscrit'; });
    if (inscriptions.some(function (i) { return i.adherentId === adh.id; })) throw new Error(adh.nom + ' ' + adh.prenom + ' est déjà inscrit(e) à « ' + act.nom + ' ».');
    if (act.maxParticipants && inscriptions.length >= Number(act.maxParticipants)) {
      throw new Error('Activité complète : ' + inscriptions.length + ' inscrit(s) pour ' + act.maxParticipants + ' place(s) au maximum.');
    }
    var du = (montantDu === '' || montantDu === null || montantDu === undefined) ? Number(act.prixParPersonne || 0) : texteVersNombre_(String(montantDu));
    if (isNaN(du) || du < 0) throw new Error('Montant dû invalide.');
    var ins = ecrireEnregistrement_(ss, ctx, 'Inscriptions', {
      activiteId: act.id, adherentId: adh.id, dateInscription: aujourdhuiIso_(ctx), statut: 'Inscrit', montantDu: du
    }, 'Inscription à ' + act.nom, 'Création').obj;
    var cases = ajouterEnBloc_(ss, ctx, 'Echeances', planifierEcheances_(ins, act),
      planifierEcheances_(ins, act).length + ' case(s) de paiement créée(s) pour ' + ins.id + ' (' + nomComplet_(adh) + ' — ' + act.nom + ')');
    return { id: ins.id, message: nomComplet_(adh) + ' inscrit(e) à « ' + act.nom + ' » (' + ins.id + ') : ' +
      (cases.length ? cases.length + ' case(s) de paiement créée(s).' : 'activité gratuite, aucun paiement.') };
}

/** Désinscrire d'une activité : les échéances non payées sont supprimées, les échéances payées restent (à rembourser). */
function desinscrireActivite(inscriptionId) {
  var res = avecVerrou_(function () {
    var ss = classeur_();
    var ctx = contexte_(ss);
    var ins = lireEnregistrement_(ss, ctx, 'Inscriptions', inscriptionId);
    if (ins.statut === 'Désinscrit') throw new Error('Cette inscription est déjà annulée.');
    var cases = lireTable_(ss, 'Echeances', [], ctx).filter(function (e) { return e.inscriptionId === ins.id; });
    var aSupprimer = cases.filter(function (e) { return !e.paye; }).map(function (e) { return e.id; });
    var payees = cases.filter(function (e) { return e.paye && !e.rembourse; });
    ins.statut = 'Désinscrit';
    ecrireEnregistrement_(ss, ctx, 'Inscriptions', ins, 'Désinscription de l\'activité', 'Modification');
    supprimerParIds_(ss, 'Echeances', aSupprimer);
    if (aSupprimer.length) journaliser_(ss, 'Automatisation', 'Echeances', aSupprimer.join(', '), aSupprimer.length + ' échéance(s) non payée(s) supprimée(s) (désinscription ' + ins.id + ')');
    var adh = lireTable_(ss, 'Adherents', [], ctx).filter(function (a) { return a.id === ins.adherentId; })[0] || {};
    return { id: ins.id, message: nomComplet_(adh) + ' désinscrit(e) de l\'activité (' + ins.id + ').' +
      (aSupprimer.length ? ' ' + aSupprimer.length + ' échéance(s) non payée(s) supprimée(s).' : '') +
      (payees.length ? ' ' + payees.length + ' échéance(s) déjà payée(s) : utilisez « Rembourser » si nécessaire.' : '') };
  });
  return reponse_(res.message, res.id);
}

/** Contexte d'une échéance : échéance, inscription, activité, adhérent, nombre d'échéances. */
function contexteEcheance_(ss, ctx, echeanceId) {
  var e = lireEnregistrement_(ss, ctx, 'Echeances', echeanceId);
  var ins = lireEnregistrement_(ss, ctx, 'Inscriptions', e.inscriptionId);
  var act = lireEnregistrement_(ss, ctx, 'Activites', ins.activiteId);
  var adh = lireEnregistrement_(ss, ctx, 'Adherents', ins.adherentId);
  var n = lireTable_(ss, 'Echeances', [], ctx).filter(function (x) { return x.inscriptionId === ins.id; }).length;
  return { e: e, ins: ins, act: act, adh: adh, libelle: 'échéance ' + e.numero + '/' + Math.max(n, e.numero) + ' — ' + act.nom + ' — ' + nomComplet_(adh) };
}

/** Cocher « Payé » : crée automatiquement la recette (une seule, jamais deux). */
function payerEcheance(echeanceId, datePaiement, modePaiement) {
  var res = avecVerrou_(function () {
    var ss = classeur_();
    var ctx = contexte_(ss);
    return payerUne_(ss, ctx, echeanceId, datePaiement, modePaiement);
  });
  return reponse_(res.message, res.id);
}

/**
 * Lot 9 (réunion du 24/11) : cocher PLUSIEURS échéances d'un inscrit et les enregistrer en une fois
 * (même date, même mode). Une recette automatique par échéance, comme pour une échéance seule.
 */
function payerEcheances(echeanceIds, datePaiement, modePaiement) {
  var ids = (echeanceIds || []).filter(function (x, i, t) { return x && t.indexOf(x) === i; });
  if (!ids.length) throw new Error('Cochez au moins une échéance.');
  var res = avecVerrou_(function () {
    var ss = classeur_();
    var ctx = contexte_(ss);
    var recettes = [], total = 0;
    ids.forEach(function (id) {
      var r = payerUne_(ss, ctx, id, datePaiement, modePaiement);
      recettes.push(r.id); total += r.montant;
    });
    return { id: recettes[0], message: ids.length + ' échéance(s) payée(s) en une fois (' + Math.round(total * 100) / 100 + ' €) : recette(s) ' + recettes.join(', ') + ' créée(s) automatiquement.' };
  });
  return reponse_(res.message, res.id);
}

/** Paiement d'une échéance (sous verrou) : recette automatique, échéance cochée. */
function payerUne_(ss, ctx, echeanceId, datePaiement, modePaiement) {
    var c = contexteEcheance_(ss, ctx, echeanceId);
    if (c.e.paye || c.e.recetteId) throw new Error('Cette échéance est déjà payée (recette ' + (c.e.recetteId || '—') + ') : aucune double saisie.');
    var date = texteVersIso_(datePaiement || '') || aujourdhuiIso_(ctx);
    if (date > aujourdhuiIso_(ctx)) throw new Error('La date de paiement ne peut pas être dans le futur.');
    var cats = lireTable_(ss, 'Categories', [], ctx);
    var rec = ecrireEnregistrement_(ss, ctx, 'Recettes', {
      date: date, libelle: 'Paiement ' + c.libelle, montant: c.e.montant, categorie: c.act.categorie,
      sousCategorie: sousCategoriePour_(cats, 'Recettes', c.act.categorie, c.act.sousCategorie),
      activiteId: c.act.id, adherentId: c.adh.id, budgete: 'Budgété', origine: 'Automatique', echeanceId: c.e.id,
      modePaiement: LISTES.MODE_PAIEMENT.indexOf(modePaiement) >= 0 ? modePaiement : ''
    }, 'Paiement ' + c.e.id, 'Automatisation');
    c.e.paye = true; c.e.datePaiement = date; c.e.recetteId = rec.id;
    ecrireEnregistrement_(ss, ctx, 'Echeances', c.e, 'Payé', 'Modification');
    return { id: rec.id, montant: Number(c.e.montant), message: 'Recette ' + rec.id + ' créée automatiquement : ' + c.e.montant + ' € (' + c.libelle + ').' };
}

/** Décocher « Payé » : la recette générée est supprimée (impossible si l'échéance a été remboursée). */
function annulerPaiement(echeanceId) {
  var res = avecVerrou_(function () {
    var ss = classeur_();
    var ctx = contexte_(ss);
    var c = contexteEcheance_(ss, ctx, echeanceId);
    if (!c.e.paye) throw new Error('Cette échéance n\'est pas payée.');
    if (c.e.rembourse) throw new Error('Cette échéance a été remboursée : annulez d\'abord le remboursement.');
    var n = c.e.recetteId ? supprimerParIds_(ss, 'Recettes', [c.e.recetteId]) : 0;
    if (n) journaliser_(ss, 'Automatisation', 'Recettes', c.e.recetteId, 'Recette supprimée (paiement annulé : ' + c.libelle + ')');
    var ancienne = c.e.recetteId;
    c.e.paye = false; c.e.datePaiement = ''; c.e.recetteId = '';
    ecrireEnregistrement_(ss, ctx, 'Echeances', c.e, 'Paiement annulé', 'Modification');
    return { id: c.e.id, message: 'Paiement annulé : recette ' + (ancienne || '—') + ' supprimée.' };
  });
  return reponse_(res.message, res.id);
}

/**
 * « Rembourser » une échéance payée : le remboursement est DÉDUIT DES RECETTES
 * (décision du bureau, 19/10/2026) : une recette négative, origine « Remboursement »,
 * liée à l'échéance. La recette du paiement reste visible ; le net des deux vaut 0.
 */
function rembourserEcheance(echeanceId, date) {
  var res = avecVerrou_(function () {
    var ss = classeur_();
    var ctx = contexte_(ss);
    var c = contexteEcheance_(ss, ctx, echeanceId);
    if (!c.e.paye) throw new Error('Seule une échéance payée peut être remboursée.');
    if (c.e.rembourse || c.e.remboursementId || c.e.depenseId) throw new Error('Cette échéance est déjà remboursée (' + (c.e.remboursementId || c.e.depenseId || '—') + ').');
    var d = texteVersIso_(date || '') || aujourdhuiIso_(ctx);
    if (d > aujourdhuiIso_(ctx)) throw new Error('La date du remboursement ne peut pas être dans le futur.');
    var cats = lireTable_(ss, 'Categories', [], ctx);
    var rec = ecrireEnregistrement_(ss, ctx, 'Recettes', {
      date: d, libelle: 'Remboursement ' + c.libelle, montant: -Math.abs(Number(c.e.montant)), categorie: c.act.categorie,
      sousCategorie: sousCategoriePour_(cats, 'Recettes', c.act.categorie, c.act.sousCategorie),
      activiteId: c.act.id, adherentId: c.adh.id, budgete: 'Budgété', origine: 'Remboursement', echeanceId: c.e.id
    }, 'Remboursement ' + c.e.id, 'Automatisation');
    c.e.rembourse = true; c.e.remboursementId = rec.id;
    ecrireEnregistrement_(ss, ctx, 'Echeances', c.e, 'Remboursé', 'Modification');
    return { id: rec.id, message: 'Remboursement de ' + c.e.montant + ' € déduit des recettes : recette négative ' + rec.id + ' (' + c.libelle + ').' };
  });
  return reponse_(res.message, res.id);
}

/** Annuler un remboursement saisi par erreur : la recette négative (ou l'ancienne dépense) est supprimée. */
function annulerRemboursement(echeanceId) {
  var res = avecVerrou_(function () {
    var ss = classeur_();
    var ctx = contexte_(ss);
    var c = contexteEcheance_(ss, ctx, echeanceId);
    if (!c.e.rembourse) throw new Error('Cette échéance n\'a pas été remboursée.');
    var supprime = '';
    if (c.e.remboursementId) {
      supprimerParIds_(ss, 'Recettes', [c.e.remboursementId]);
      journaliser_(ss, 'Automatisation', 'Recettes', c.e.remboursementId, 'Recette de remboursement supprimée (remboursement annulé : ' + c.libelle + ')');
      supprime = 'recette ' + c.e.remboursementId;
    }
    if (c.e.depenseId) {   // remboursement enregistré avant le lot 5 (dépense)
      supprimerParIds_(ss, 'Depenses', [c.e.depenseId]);
      journaliser_(ss, 'Automatisation', 'Depenses', c.e.depenseId, 'Dépense supprimée (remboursement annulé : ' + c.libelle + ')');
      supprime = 'dépense ' + c.e.depenseId;
    }
    c.e.rembourse = false; c.e.depenseId = ''; c.e.remboursementId = '';
    ecrireEnregistrement_(ss, ctx, 'Echeances', c.e, 'Remboursement annulé', 'Modification');
    return { id: c.e.id, message: 'Remboursement annulé' + (supprime ? ' : ' + supprime + ' supprimée.' : '.') };
  });
  return reponse_(res.message, res.id);
}

/* =====================================================================
 *  MOBIL-HOME : locations, aides plafonnées, recettes et dépenses automatiques
 * ===================================================================== */

/**
 * Attribue les aides mobil-home d'une année (règle du CR du 09/12/2026, remplace l'ordre du calendrier de DEC-078) :
 *  - seuls les titulaires y ont droit, NB_AIDES_MOBILHOME aides de AIDE_MOBILHOME € par personne et par an au plus ;
 *  - les aides vont aux premières semaines PAYÉES (date du paiement, puis ordre de saisie), pas aux premières du calendrier ;
 *  - une location peut être prise pour un couple de titulaires : chacun a son aide, prise sur son propre quota (2 × 60 €).
 * Toutes les locations de l'année sont recalculées (petite table) ; seules celles qui changent sont réécrites.
 * Met à jour les recettes « part adhérent » qui changent.
 */
function recalculerAides_(ss, ctx, adherentId, annee) {
  var plafond = Number(ctx.params.NB_AIDES_MOBILHOME) || 0;
  var montantAide = Number(ctx.params.AIDE_MOBILHOME) || 0;
  var adherents = {};
  lireTable_(ss, 'Adherents', [], ctx).forEach(function (a) { adherents[a.id] = a; });
  var titulaire = function (id) { return !!(id && adherents[id] && adherents[id].type === 'Titulaire'); };
  var depenses = null;
  var locations = lireTable_(ss, 'MobilHome', [], ctx).filter(function (m) { return Number(m.annee) === Number(annee); });
  locations.forEach(function (m) {
    if (!m.datePaiement && m.depenseId) {   // locations d'avant le lot 10 : date de la dépense
      depenses = depenses || lireTable_(ss, 'Depenses', [], ctx);
      var d = depenses.filter(function (x) { return x.id === m.depenseId; })[0];
      m._ordre = d ? d.date : '';
    } else m._ordre = m.datePaiement || '';
    if (!m._ordre) m._ordre = '9999-12-31';
  });
  locations.sort(function (a, b) { return a._ordre.localeCompare(b._ordre) || a.id.localeCompare(b.id); });
  var utilisees = {};
  var recettes = null;
  locations.forEach(function (m) {
    var cout = Number(m.coutLocation || 0);
    var aideTit = 0, aideConj = 0;
    if (titulaire(m.adherentId) && (utilisees[m.adherentId] || 0) < plafond) {
      aideTit = Math.min(montantAide, cout);
      utilisees[m.adherentId] = (utilisees[m.adherentId] || 0) + 1;
    }
    if (m.conjointId && m.conjointId !== m.adherentId && titulaire(m.conjointId) && (utilisees[m.conjointId] || 0) < plafond) {
      aideConj = Math.min(montantAide, Math.max(0, cout - aideTit));
      if (aideConj > 0) utilisees[m.conjointId] = (utilisees[m.conjointId] || 0) + 1;
    }
    var aide = Math.round((aideTit + aideConj) * 100) / 100;
    var paye = Math.round((cout - aide) * 100) / 100;
    delete m._ordre;
    if (Number(m.aideAsso || 0) === aide && Number(m.aideConjoint || 0) === aideConj && Number(m.montantPayeAdherent || 0) === paye) return;
    m.aideAsso = aide; m.aideConjoint = aideConj; m.montantPayeAdherent = paye;
    delete m._ligne;
    if (m.recetteId) {
      recettes = recettes || lireTable_(ss, 'Recettes', [], ctx);
      var r = recettes.filter(function (x) { return x.id === m.recetteId; })[0];
      if (r && paye > 0) { r.montant = paye; delete r._ligne; ecrireEnregistrement_(ss, ctx, 'Recettes', r, 'Aide mobil-home recalculée', 'Automatisation'); }
      else if (r && paye <= 0) { supprimerParIds_(ss, 'Recettes', [r.id]); m.recetteId = ''; }
    }
    ecrireEnregistrement_(ss, ctx, 'MobilHome', m, 'Aide recalculée (' + aide + ' €)', 'Automatisation');
  });
}

/**
 * Enregistre une location (création ou modification) :
 *  - année = année de la semaine ; aide calculée automatiquement (titulaires, 2 × 60 € par an au plus,
 *    aux premières semaines payées ; lot 10 : conjoint titulaire qui part aussi = une aide de plus, sur son quota) ;
 *  - dépense automatique « location payée au camping » et recette automatique « part de l'adhérent ».
 */
function enregistrerLocation(obj) {
  obj = obj || {};
  var res = avecVerrou_(function () {
    var ss = classeur_();
    var ctx = contexte_(ss);
    var semaine = texteVersIso_(obj.semaine || '');
    if (!semaine) throw new Error('« Semaine (date de début) » est obligatoire.');
    if (!obj.campingId) throw new Error('Choisissez le camping.');
    var cout = typeof obj.coutLocation === 'number' ? obj.coutLocation : texteVersNombre_(String(obj.coutLocation || ''));
    if (isNaN(cout) || cout <= 0) throw new Error('« Coût de la location » doit être un montant supérieur à 0.');
    var adh = lireEnregistrement_(ss, ctx, 'Adherents', String(obj.adherentId || ''));
    var camping = lireEnregistrement_(ss, ctx, 'Prestataires', String(obj.campingId));
    var fin = adh.dateFin || (adh.deces ? adh.dateDeces : '');
    if (adh.dateInscription > semaine || (fin && fin < semaine)) throw new Error(nomComplet_(adh) + ' n\'est pas adhérent(e) à la date de cette semaine.');
    var ancien = obj.id ? lireEnregistrement_(ss, ctx, 'MobilHome', obj.id) : null;
    var annee = Number(semaine.slice(0, 4));
    var auj0 = aujourdhuiIso_(ctx);
    var depAncien = ancien && !ancien.datePaiement && ancien.depenseId ?
      lireTable_(ss, 'Depenses', [], ctx).filter(function (d) { return d.id === ancien.depenseId; })[0] : null;
    var datePaiement0 = texteVersIso_(String(obj.dateLignes || '')) || (ancien && ancien.datePaiement) || (depAncien && depAncien.date) || auj0;
    if (datePaiement0 > auj0) throw new Error('La date de paiement ne peut pas être dans le futur.');
    var conjoint = null;
    if (obj.conjointId) {   // lot 10 : location pour un couple de titulaires
      conjoint = lireEnregistrement_(ss, ctx, 'Adherents', String(obj.conjointId));
      if (conjoint.id === adh.id) throw new Error('Le conjoint qui part aussi doit être une autre personne.');
      var finC = conjoint.dateFin || (conjoint.deces ? conjoint.dateDeces : '');
      if (conjoint.dateInscription > semaine || (finC && finC < semaine)) throw new Error(nomComplet_(conjoint) + ' n\'est pas adhérent(e) à la date de cette semaine.');
    }
    var loc = {
      id: obj.id || '', adherentId: adh.id, annee: annee, semaine: semaine, coutLocation: cout, campingId: camping.id,
      aideAsso: ancien ? ancien.aideAsso : 0, montantPayeAdherent: ancien ? ancien.montantPayeAdherent : cout,
      depenseId: ancien ? ancien.depenseId : '', recetteId: ancien ? ancien.recetteId : '',
      datePaiement: datePaiement0, conjointId: conjoint ? conjoint.id : '', aideConjoint: ancien ? ancien.aideConjoint : 0
    };
    var ecrit = ecrireEnregistrement_(ss, ctx, 'MobilHome', loc, ancien ? 'Modification de location' : 'Nouvelle location', ancien ? 'Modification' : 'Création');
    loc.id = ecrit.id;
    // aides de l'adhérent (et de l'ancien adhérent / ancienne année si la location a changé)
    recalculerAides_(ss, ctx, adh.id, annee);
    if (ancien && Number(ancien.annee) !== annee) recalculerAides_(ss, ctx, ancien.adherentId, ancien.annee);
    loc = lireEnregistrement_(ss, ctx, 'MobilHome', loc.id);
    var cats = lireTable_(ss, 'Categories', [], ctx);
    var libelle = 'semaine du ' + isoVersFr_(semaine) + ' — ' + camping.raisonSociale + ' — ' + nomComplet_(adh) + (conjoint ? ' et ' + nomComplet_(conjoint) : '');
    var auj = aujourdhuiIso_(ctx);
    // date des lignes comptables : celle saisie, sinon celle déjà enregistrée, sinon le jour de la saisie
    var dateLignes = texteVersIso_(String(obj.dateLignes || '')) || '';
    if (dateLignes && dateLignes > auj) throw new Error('La date de paiement ne peut pas être dans le futur.');
    // dépense : location payée au camping
    var depExist = loc.depenseId ? lireTable_(ss, 'Depenses', [], ctx).filter(function (d) { return d.id === loc.depenseId; })[0] : null;
    var dep = ecrireEnregistrement_(ss, ctx, 'Depenses', {
      id: depExist ? depExist.id : '', date: dateLignes || (depExist ? depExist.date : auj), libelle: 'Location mobil-home ' + libelle, montant: cout,
      categorie: CAT_MOBILHOME, sousCategorie: sousCategoriePour_(cats, 'Depenses', CAT_MOBILHOME, SOUSCAT_MOBILHOME),
      prestataireId: camping.id, budgete: 'Budgété', origine: 'Automatique', sourceId: loc.id
    }, 'Mobil-home ' + loc.id, 'Automatisation');
    // recette : part payée par l'adhérent
    var recExist = loc.recetteId ? lireTable_(ss, 'Recettes', [], ctx).filter(function (r) { return r.id === loc.recetteId; })[0] : null;
    var recId = '';
    if (Number(loc.montantPayeAdherent) > 0) {
      recId = ecrireEnregistrement_(ss, ctx, 'Recettes', {
        id: recExist ? recExist.id : '', date: dateLignes || (recExist ? recExist.date : auj), libelle: 'Mobil-home ' + libelle + ' (part adhérent)',
        montant: loc.montantPayeAdherent, categorie: CAT_MOBILHOME, sousCategorie: sousCategoriePour_(cats, 'Recettes', CAT_MOBILHOME, SOUSCAT_MOBILHOME),
        adherentId: adh.id, budgete: 'Budgété', origine: 'Automatique', echeanceId: loc.id
      }, 'Mobil-home ' + loc.id, 'Automatisation').id;
    } else if (recExist) {
      supprimerParIds_(ss, 'Recettes', [recExist.id]);
    }
    loc.depenseId = dep.id; loc.recetteId = recId;
    delete loc._ligne;
    ecrireEnregistrement_(ss, ctx, 'MobilHome', loc, 'Liens recette / dépense', 'Automatisation');
    var aide = Number(loc.aideAsso);
    var raison = aide > 0 ? 'aide de ' + aide + ' €' + (Number(loc.aideConjoint) > 0 ? ' dont ' + loc.aideConjoint + ' € pour ' + nomComplet_(conjoint) : '') :
      (adh.type !== 'Titulaire' && !conjoint ? 'pas d\'aide (réservée aux titulaires)' : 'pas d\'aide (plafond de ' + ctx.params.NB_AIDES_MOBILHOME + ' aides atteint en ' + annee + ')');
    return { id: loc.id, message: 'Location ' + loc.id + (ancien ? ' modifiée' : ' enregistrée') + ' (' + raison + ') : dépense ' + dep.id +
      (recId ? ' et recette ' + recId : '') + ' créées automatiquement.' };
  });
  return reponse_(res.message, res.id);
}

/** Supprime une location et ses recette / dépense automatiques ; les aides de l'adhérent sont recalculées. */
function supprimerLocation(id) {
  var res = avecVerrou_(function () {
    var ss = classeur_();
    var ctx = contexte_(ss);
    var loc = lireEnregistrement_(ss, ctx, 'MobilHome', id);
    if (loc.recetteId) supprimerParIds_(ss, 'Recettes', [loc.recetteId]);
    if (loc.depenseId) supprimerParIds_(ss, 'Depenses', [loc.depenseId]);
    supprimerParIds_(ss, 'MobilHome', [loc.id]);
    journaliser_(ss, 'Suppression', 'MobilHome', loc.id, 'Location supprimée avec ' + [loc.recetteId, loc.depenseId].filter(Boolean).join(' et '));
    recalculerAides_(ss, ctx, loc.adherentId, loc.annee);
    return { id: loc.id, message: 'Location ' + loc.id + ' supprimée, ainsi que ' + ([loc.recetteId, loc.depenseId].filter(Boolean).join(' et ') || 'aucune ligne comptable') + '.' };
  });
  return reponse_(res.message, res.id);
}

/* =====================================================================
 *  FICHE D'INSCRIPTION (Google Doc + PDF dans Outil_Brunants/Fiches_inscription)
 * ===================================================================== */

function dossierFiches_() {
  var props = PropertiesService.getScriptProperties();
  var d = dossierMemorise_(props, 'ID_FICHES');
  if (d) return d;
  var racine = dossierMemorise_(props, 'ID_DOSSIER') || sousDossier_(DriveApp.getRootFolder(), NOM_DOSSIER);
  d = sousDossier_(racine, NOM_DOSSIER_FICHES);
  props.setProperty('ID_FICHES', d.getId());
  return d;
}

/** Nombre minimal de lignes de la fiche d'inscription (réunion du 24/11 : 25 à 30 inscrits). */
var LIGNES_FICHE_MIN = 30;
var LIGNES_ATTENTE = 5;

/**
 * Date(s) limite(s) de paiement affichées sur la fiche : dates de la fiche activité,
 * sinon la veille de l'activité (paiement unique ou dernière échéance).
 */
function datesLimitesPaiement_(act) {
  var n = Math.max(1, Number(act.nbEcheances) || 1);
  var choisies = datesEcheancesActivite_(act);
  var veille = act.dateDebut ? ajouterJours_(act.dateDebut, -1) : '';
  var dates = [];
  for (var k = 0; k < n; k++) dates.push(choisies[k] || (k === n - 1 ? veille : ''));
  return dates;
}

/** Nom d'une personne sur la fiche : un nom composé « NOM1/NOM2 » peut passer à la ligne après la barre. */
function nomFiche_(t) { return String(t || '').replace(/\//g, '/\u200B'); }

/**
 * Fiche d'inscription de l'organisateur (Google Doc + PDF, A4 portrait), rangée dans le dossier de l'activité.
 * Réunion du 24/11/2026 : une ligne par personne (nom, prénom), ni téléphone ni e-mail, case(s) « Payé »,
 * colonne libre « Observation », au moins 30 lignes, quelques lignes « Liste d'attente » ; le descriptif seul.
 * Lot 10 (CR du 09/12/2026) : colonnes « N° » et « Payé » étroites, « Observation » large ; chaque génération
 * REMPLACE la précédente (anciens Doc et PDF mis à la corbeille). Sans verrou : à appeler sous avecVerrou_.
 */
function ficheInscription_(ss, ctx, act) {
  var adherents = {};
  lireTable_(ss, 'Adherents', [], ctx).forEach(function (a) { adherents[a.id] = a; });
  var inscriptions = lireTable_(ss, 'Inscriptions', [], ctx).filter(function (i) { return i.activiteId === act.id && i.statut === 'Inscrit'; })
    .sort(function (a, b) { var x = adherents[a.adherentId] || {}, y = adherents[b.adherentId] || {}; return nomComplet_(x).localeCompare(nomComplet_(y)); });
  var echeances = lireTable_(ss, 'Echeances', [], ctx);
  var n = Math.max(1, Number(act.nbEcheances) || 1);
  var org = act.organisateur ? adherents[act.organisateur] : null;
  var prefixe = 'Fiche_inscription_' + act.id;
  var nom = prefixe + '_' + act.nom.replace(/[\\\/:*?"<>|]+/g, ' ').trim();
  var limites = datesLimitesPaiement_(act);

  var doc = DocumentApp.create(nom);
  var body = doc.getBody();
  body.setPageWidth(595).setPageHeight(842);   // A4 portrait (réunion du 24/11)
  body.setMarginTop(34).setMarginBottom(34).setMarginLeft(40).setMarginRight(40);
  try {
    var uri = include('Logo');   // sans la marque de fin du fichier
    var blob = Utilities.newBlob(Utilities.base64Decode(uri.split(',')[1]), 'image/png', 'logo.png');
    body.appendImage(blob).setWidth(56).setHeight(56);
  } catch (e) { /* le logo est facultatif */ }
  body.appendParagraph(act.nom).setHeading(DocumentApp.ParagraphHeading.HEADING1);
  var prix = Number(act.prixParPersonne || 0), part = Number(act.participationEuro || 0);
  var texteLimites = n > 1
    ? limites.map(function (d, k) { return 'échéance ' + (k + 1) + ' : ' + (d ? isoVersFr_(d) : 'selon la date d\'inscription'); }).join(' · ')
    : (limites[0] ? 'avant le ' + isoVersFr_(limites[0]) : '—');
  var reponse = String(act.reponseAvant || '').trim();
  var infos = [
    ['Descriptif', String(act.descriptif || '—').trim() || '—'],
    ['Date(s)', isoVersFr_(act.dateDebut) + (act.dateFin ? ' au ' + isoVersFr_(act.dateFin) : '')],
    ['Lieu', act.lieu || '—'],
    ['Organisateur', org ? nomComplet_(org) + (org.mobile || org.telFixe ? ' — ' + telLisible_(org.mobile || org.telFixe) : '') : '—'],
    ['Nombre de places', String(act.maxParticipants || '—')],
    ['Budget prévu global', act.budgetPrevu === '' ? '—' : act.budgetPrevu + ' €'],
    ['Coût pour l\'adhérent', prix ? prix + ' €' + (n > 1 ? ' (en ' + n + ' fois)' : '') : 'gratuit'],
    ['Participation de l\'association par personne', part + ' €'],
    ['Date limite de paiement', prix ? texteLimites : '—']
  ];
  if (reponse) infos.splice(5, 0, ['Réponse souhaitée avant le', /^\d{4}-\d{2}-\d{2}$/.test(reponse) ? isoVersFr_(reponse) : reponse]);
  var tInfos = body.appendTable(infos);
  tInfos.setBorderWidth(0);
  for (var r = 0; r < infos.length; r++) {
    tInfos.getRow(r).getCell(0).setWidth(170).editAsText().setBold(true).setFontSize(10);
    tInfos.getRow(r).getCell(1).editAsText().setFontSize(10);
  }
  body.appendParagraph('');

  // une ligne par personne : un couple occupe deux lignes
  var entetes = ['N°', 'Nom', 'Prénom'];
  for (var k = 1; k <= n; k++) entetes.push(n > 1 ? 'Payé ' + k : 'Payé');
  entetes.push('Observation');
  var lignes = [entetes];
  var nbLignes = Math.max(LIGNES_FICHE_MIN, Number(act.maxParticipants) || 0, inscriptions.length);
  for (var i = 0; i < nbLignes; i++) {
    var ins = inscriptions[i];
    var a = ins ? adherents[ins.adherentId] || {} : null;
    var l = [String(i + 1), a ? nomFiche_(a.nom) : '', a ? nomFiche_(a.prenom) : ''];
    for (var j = 1; j <= n; j++) {
      var e = ins ? echeances.filter(function (x) { return x.inscriptionId === ins.id && Number(x.numero) === j; })[0] : null;
      l.push(e && e.paye ? '☑' : '☐');
    }
    l.push('');
    lignes.push(l);
  }
  var t = body.appendTable(lignes);
  // largeurs (points, 515 utiles) : N° et Payé étroits, Observation large (CR du 09/12)
  var largeurs = [24, 120, 88];
  for (var k2 = 0; k2 < n; k2++) largeurs.push(n > 2 ? 34 : 40);
  largeurs.push(Math.max(120, 515 - largeurs.reduce(function (x, y) { return x + y; }, 0)));
  largeurs.forEach(function (w, c) { try { t.setColumnWidth(c, w); } catch (e) { /* simulateur */ } });
  var entete = t.getRow(0);
  for (var c = 0; c < entetes.length; c++) {
    entete.getCell(c).setBackgroundColor('#1A5276').editAsText().setBold(true).setForegroundColor('#FFFFFF');
  }
  for (var rr = 1; rr < lignes.length; rr++) { try { t.getRow(rr).setMinimumHeight(24); } catch (e) { /* simulateur */ } }
  t.editAsText().setFontSize(10);
  if (n > 1) {
    body.appendParagraph('Échéances : ' + limites.map(function (d, k) { return 'Payé ' + (k + 1) + (d ? ' avant le ' + isoVersFr_(d) : ''); }).join(' · ') + '.')
      .editAsText().setFontSize(9);
  }
  body.appendParagraph('Liste d\'attente').setHeading(DocumentApp.ParagraphHeading.HEADING2);
  var attente = [['N°', 'Nom', 'Prénom', 'Observation']];
  for (var w = 1; w <= LIGNES_ATTENTE; w++) attente.push([String(w), '', '', '']);
  var tA = body.appendTable(attente);
  [24, 120, 88, 283].forEach(function (wd, c) { try { tA.setColumnWidth(c, wd); } catch (e) { /* simulateur */ } });
  for (var c2 = 0; c2 < 4; c2++) tA.getRow(0).getCell(c2).setBackgroundColor('#F39C12').editAsText().setBold(true).setForegroundColor('#FFFFFF');
  tA.editAsText().setFontSize(10);
  body.appendParagraph('Fiche générée le ' + isoVersFr_(aujourdhuiIso_(ctx)) + ' — ' + inscriptions.length + ' inscrit(s) à cette date. ☑ = payé.')
    .editAsText().setItalic(true).setFontSize(9);
  var idDoc = doc.getId(), urlDoc = doc.getUrl();   // lus avant la fermeture du document
  doc.saveAndClose();

  var dossier = null;
  try { dossier = dossierActivite_(ss, ctx, act, true); } catch (e) { dossier = null; }
  if (!dossier) dossier = dossierFiches_();
  // lot 10 : la nouvelle fiche remplace la précédente (Doc et PDF de cette activité mis à la corbeille)
  var remplacees = 0;
  var anciensDossiers = [dossier];
  try {   // fiches générées avant le classement par activité (sans créer le dossier s'il n'existe pas)
    var dF = dossierMemorise_(PropertiesService.getScriptProperties(), 'ID_FICHES');
    if (dF && dF.getId() !== dossier.getId()) anciensDossiers.push(dF);
  } catch (e) { /* facultatif */ }
  anciensDossiers.forEach(function (d) {
    if (!d) return;
    var it = d.getFiles();
    while (it.hasNext()) {
      var f = it.next();
      if (f.getId() !== idDoc && String(f.getName()).indexOf(prefixe + '_') === 0) { try { f.setTrashed(true); remplacees++; } catch (e) { /* fichier d'un autre compte */ } }
    }
  });
  var fichier = DriveApp.getFileById(idDoc);
  fichier.moveTo(dossier);
  var pdf = dossier.createFile(fichier.getAs(MimeType.PDF)).setName(nom + '.pdf');
  journaliser_(ss, 'Automatisation', 'Activites', act.id, 'Fiche d\'inscription générée (' + inscriptions.length + ' inscrit(s), ' + nbLignes + ' ligne(s))' +
    (remplacees ? ', ' + remplacees + ' ancien(s) fichier(s) remplacé(s)' : ''));
  var ou = dossier.getName() === NOM_DOSSIER_FICHES ? 'Outil_Brunants/' + NOM_DOSSIER_FICHES : 'Outil_Brunants/' + NOM_DOSSIER_ACTIVITES + '/' + dossier.getName();
  return { pdf: pdf, urlDoc: urlDoc, urlPdf: pdf.getUrl(), urlDossier: dossier.getUrl ? dossier.getUrl() : '', ou: ou, org: org,
    nbInscrits: inscriptions.length, remplacees: remplacees };
}

/**
 * Envoie la fiche (et la plaquette) à l'organisateur. avecAnnonce : le mail accompagne l'annonce de l'activité.
 * Renvoie un complément de message ; ne lève pas d'erreur (l'annonce aux adhérents est déjà partie).
 */
function envoyerFicheOrganisateur_(ss, ctx, act, fiche, avecAnnonce) {
  var org = fiche.org;
  try {
    if (!org) throw new Error('aucun organisateur n\'est indiqué');
    if (!org.email) throw new Error(nomComplet_(org) + ' n\'a pas d\'adresse e-mail');
    var pj = [fiche.pdf.getBlob()];
    var plaquette = null;
    if (avecAnnonce) { try { plaquette = pieceJointeBlob_(act.pieceJointe); } catch (e) { plaquette = null; } }
    if (plaquette) pj.push(plaquette);
    var corps = '<div style="font-family:Calibri,Arial;font-size:15px;color:#1C2833">Bonjour ' + echapperHtml_(org.prenom || '') + ',<br><br>' +
      (avecAnnonce
        ? 'L\'annonce de <strong>' + echapperHtml_(act.nom) + '</strong> (' + isoVersFr_(act.dateDebut) + ') vient d\'être envoyée aux adhérents. ' +
          'Vous trouverez ci-joint la fiche d\'inscription' + (plaquette ? ' et la plaquette' : '') + '. ' + fiche.nbInscrits + ' inscrit(s) à ce jour.'
        : 'Vous trouverez ci-joint l\'état à jour de la fiche d\'inscription de <strong>' + echapperHtml_(act.nom) + '</strong> (' + isoVersFr_(act.dateDebut) + '), ' +
          fiche.nbInscrits + ' inscrit(s) à ce jour.') +
      '<br><br>Le bureau des Brunants</div>';
    var r = envoyerMail_([org.email], (avecAnnonce ? 'Annonce et fiche d\'inscription : ' : 'Fiche d\'inscription à jour : ') + act.nom, corps, ss, pj, { direct: true });
    journaliser_(ss, 'E-mail', 'Activites', act.id, 'Fiche d\'inscription envoyée à l\'organisateur ' + nomComplet_(org) + (avecAnnonce ? ' avec l\'annonce' : ''));
    return '\nFiche' + (plaquette ? ' et plaquette envoyées' : ' envoyée') + ' à l\'organisateur (' + nomComplet_(org) + ') : ' + r.message;
  } catch (e) {
    return '\nFiche NON envoyée à l\'organisateur : ' + e.message + '.';
  }
}

/**
 * Bouton « Générer la fiche d'inscription » (envoyer = false : rien n'est envoyé, CR du 09/12)
 * et bouton « Envoyer l'état à jour à l'organisateur » (envoyer = true).
 */
function genererFicheInscription(activiteId, envoyer) {
  var res = avecVerrou_(function () {
    var ss = classeur_();
    var ctx = contexte_(ss);
    var act = lireEnregistrement_(ss, ctx, 'Activites', activiteId);
    var fiche = ficheInscription_(ss, ctx, act);
    var message = 'Fiche d\'inscription « ' + act.nom + ' » ' + (fiche.remplacees ? 'mise à jour (la précédente est remplacée)' : 'générée') +
      ' (Google Doc + PDF, format portrait) dans le dossier de l\'activité : ' + fiche.ou + '.';
    if (envoyer) {
      if (!act.envoyerOrganisateur) message += '\nCase « Envoyer à l\'organisateur » non cochée : la fiche n\'a pas été envoyée.';
      else message += envoyerFicheOrganisateur_(ss, ctx, act, fiche, false);
    } else if (act.envoyerOrganisateur) {
      message += '\nElle partira à l\'organisateur avec l\'annonce ; « Envoyer l\'état à jour » l\'envoie maintenant.';
    }
    return { id: act.id, urlDoc: fiche.urlDoc, urlPdf: fiche.urlPdf, urlDossier: fiche.urlDossier, message: message };
  });
  return reponse_(res.message, res.id, { urlDoc: res.urlDoc, urlPdf: res.urlPdf, urlDossier: res.urlDossier });
}

/* =====================================================================
 *  RÉINITIALISATION DES DONNÉES D'ENTRAÎNEMENT
 * ===================================================================== */

/**
 * Vide toutes les tables de données et recharge le jeu fictif.
 * Uniquement en mode entraînement ; une sauvegarde est faite juste avant.
 * Les paramètres et le journal sont conservés.
 */
function reinitialiserDonnees() {
  var res = avecVerrou_(function () {
    var ss = classeur_();
    var ctx = contexte_(ss);
    var enService = miseEnServiceFaite_();
    if (enService) throw new Error('L\'outil est en service depuis le ' + enService.dateFr + ' : la réinitialisation n\'est plus possible (elle effacerait les vraies données).' +
      '\nPour revenir à l\'état de départ de la version opérationnelle : Administration > Sauvegardes > « ' + (enService.sauvegardeDepart || 'Sauvegarde_Brunants_…_MISE_EN_SERVICE') + ' » > Restaurer.');
    if (!ctx.params.MODE_ENTRAINEMENT) throw new Error('La réinitialisation n\'est possible qu\'en mode entraînement (Administration > Paramètres).');
    var sauvegarde = effectuerSauvegarde_('Avant réinitialisation');
    var reels = adherentsReels_(ss, ctx);
    var presReels = prestatairesReels_(ss, ctx);
    TABLES_DONNEES.forEach(function (t) {
      if (reels && t === 'Adherents') return;   // les vrais adhérents (et leurs fiches complétées) ne sont jamais effacés
      if (presReels && t === 'Prestataires') return;   // lot 9 : les vrais prestataires non plus
      var f = ss.getSheetByName(t);
      if (f && f.getLastRow() > 1) f.getRange(2, 1, f.getLastRow() - 1, Math.max(f.getLastColumn(), 1)).clearContent();
    });
    var rapport = [];
    chargerDonneesDeDepart_(ss, ctx, rapport);
    journaliser_(ss, 'Réinitialisation', 'Classeur', '', 'Données d\'entraînement rechargées (' + rapport.length + ' opération(s)) — sauvegarde préalable « ' + sauvegarde.nom + ' »');
    return { message: 'Données d\'entraînement réinitialisées. Une sauvegarde a été faite juste avant (« ' + sauvegarde.nom + ' »).' +
      (reels ? '\nVos ' + reels.nb + ' adhérents réels ont été conservés tels quels.' : '') +
      (presReels ? '\nVos ' + presReels.nb + ' prestataires réels ont été conservés tels quels.' : '') };
  });
  return reponse_(res.message);
}

/** Téléphone lisible : « 0632455489 » → « 06 32 45 54 89 » (autres formats inchangés). */
function telLisible_(t) {
  var brut = String(t || '').trim();
  var c = brut.replace(/[\s.\-()]/g, '');
  if (/^0\d{9}$/.test(c)) return c.replace(/(\d{2})(?=\d)/g, '$1 ');
  if (/^\+33\d{9}$/.test(c)) return '+33 ' + c.slice(3, 4) + ' ' + c.slice(4).replace(/(\d{2})(?=\d)/g, '$1 ');
  return brut;
}
/* =====================================================================
 *  COTISATIONS (lot 9d, 08/12/2026)
 *  - règlement saisi en même temps que la création d'une fiche adhérent ;
 *  - renouvellement groupé des adhésions d'une année ;
 *  - rappel par mail aux adhérents dont la cotisation n'est pas réglée.
 *  Une cotisation réglée = une recette 8.2 Adhésion rattachée à l'adhérent, avec
 *  « Année de cotisation » (ou, pour une recette saisie à la main sans cette année,
 *  une recette 8.2 rattachée à l'adhérent et datée de l'année).
 * ===================================================================== */

/** La ligne de catégorie « 8.2 Adhésion » (recettes) du classeur. */
function categorieCotisation_(cats) {
  var types = typesCompatibles_('Recettes');
  var c = cats.filter(function (x) { return /^8\.2(\D|$)/.test(String(x.sousCategorie || '').trim()) && types.indexOf(x.type) >= 0; })[0];
  if (!c) throw new Error('Sous-catégorie « 8.2 Adhésion » introuvable dans les catégories des recettes (Administration > Catégories) : la recette de cotisation ne peut pas être créée.');
  return c;
}

/** { ADH-0001: 'REC-2027-0003', … } : adhérents dont la cotisation de l'année est réglée. */
function cotisationsReglees_(recettes, annee) {
  var r = {};
  recettes.forEach(function (x) {
    if (!x.adherentId || !(Number(x.montant) > 0)) return;
    var an = Number(x.anneeCotisation) || (/^8\.2(\D|$)/.test(String(x.sousCategorie || '').trim()) ? Number(String(x.date || '').slice(0, 4)) : 0);
    if (an === Number(annee) && !r[x.adherentId]) r[x.adherentId] = x.id;
  });
  return r;
}

function anneeCotisationValide_(annee) {
  annee = Number(annee);
  if (!(annee >= 2000 && annee <= 2100) || Math.round(annee) !== annee) throw new Error('Année de cotisation invalide.');
  return annee;
}

/** La recette de cotisation à écrire (objet brut, non encore contrôlé). */
function objetRecetteCotisation_(ctx, adh, annee, montant, date, mode) {
  var dateRec = date, commentaire = '';
  if (ctx.params.COTISATION_ANNEE_COTISEE && Number(date.slice(0, 4)) < annee) {
    dateRec = annee + '-01-01';
    commentaire = 'Encaissée le ' + isoVersFr_(date) + ' (cotisation ' + annee + ' payée d\'avance).';
  }
  return {
    date: dateRec, libelle: 'Cotisation ' + annee + ' — ' + String(adh.nom || '').toUpperCase() + ' ' + (adh.prenom || ''),
    montant: Math.round(Number(montant) * 100) / 100, categorie: adh.cat.categorie, sousCategorie: adh.cat.sousCategorie,
    adherentId: adh.id, anneeCotisation: annee, budgete: 'Budgété', origine: 'Saisie manuelle',
    modePaiement: LISTES.MODE_PAIEMENT.indexOf(mode) >= 0 ? mode : '', commentaire: commentaire
  };
}

/**
 * Nouvelle fiche adhérent + règlement de sa cotisation, en une seule opération.
 * reglement = { annee, date, mode } ; le montant est celui de la cotisation de la fiche.
 * Lot 10 (CR du 09/12) : reglement = { offerte: true, annee } → cotisation offerte cette année (inscription en fin
 * d'année) : aucune recette, la fiche garde sa cotisation normale et sera « à régler » l'année suivante.
 */
function enregistrerAdherentEtCotisation(obj, reglement) {
  obj = obj || {}; reglement = reglement || {};
  if (obj.id) throw new Error('Le règlement se saisit avec une nouvelle fiche ; pour une fiche existante, utilisez « Renouvellement des adhésions ».');
  var res = avecVerrou_(function () {
    var ss = classeur_();
    var ctx = contexte_(ss);
    var annee = anneeCotisationValide_(reglement.annee);
    if (reglement.offerte) {
      var o = Object.assign({}, obj, { cotisationOfferte: annee });
      var a = ecrireEnregistrement_(ss, ctx, 'Adherents', o, 'Saisie');
      journaliser_(ss, 'Cotisation', 'Adherents', a.id, 'Cotisation ' + annee + ' offerte (inscription en fin d\'année)');
      return { id: a.id, message: a.message + ' Cotisation ' + annee + ' offerte : aucune recette créée ; la cotisation sera à régler en ' + (annee + 1) + '.' };
    }
    var date = texteVersIso_(reglement.date || '') || aujourdhuiIso_(ctx);
    if (date > aujourdhuiIso_(ctx)) throw new Error('La date du règlement ne peut pas être dans le futur.');
    var montant = obj.cotisation === '' || obj.cotisation === undefined || obj.cotisation === null
      ? Number(ctx.params.COTISATION_DEFAUT || 0) : texteVersNombre_(obj.cotisation);
    if (!(montant > 0)) throw new Error('Cotisation à 0 € : décochez « Cotisation réglée », aucune recette n\'est à créer.');
    var cat = categorieCotisation_(lireTable_(ss, 'Categories', [], ctx));
    var adh = ecrireEnregistrement_(ss, ctx, 'Adherents', obj, 'Saisie');
    var rec = ecrireEnregistrement_(ss, ctx, 'Recettes',
      objetRecetteCotisation_(ctx, { id: adh.id, nom: adh.obj.nom, prenom: adh.obj.prenom, cat: cat }, annee, montant, date, reglement.mode), 'Cotisation', 'Création');
    return { id: adh.id, message: adh.message + ' Cotisation ' + annee + ' réglée : recette ' + rec.id + ' (' + montant + ' €' +
      (reglement.mode ? ', ' + reglement.mode : '') + ') créée en 8.2 Adhésion.' };
  });
  return reponse_(res.message, res.id);
}

/**
 * Renouvellement groupé : une recette 8.2 par adhérent coché, montant = cotisation de sa fiche.
 * Les adhérents déjà à jour, archivés ou à 0 € sont signalés et ignorés.
 */
function renouvelerAdhesions(adherentIds, annee, date, mode) {
  var ids = (adherentIds || []).filter(function (x, i, t) { return x && t.indexOf(x) === i; });
  if (!ids.length) throw new Error('Cochez au moins un adhérent.');
  var res = avecVerrou_(function () {
    var ss = classeur_();
    var ctx = contexte_(ss);
    var an = anneeCotisationValide_(annee);
    var jour = texteVersIso_(date || '') || aujourdhuiIso_(ctx);
    if (jour > aujourdhuiIso_(ctx)) throw new Error('La date du règlement ne peut pas être dans le futur.');
    // écriture groupée (une seule écriture dans l'onglet) : rapide même pour 200 adhérents
    var existants = lireExistants_(ss, 'Recettes', ctx);
    var cat = categorieCotisation_(existants.Categories || []);
    var adherents = {};
    (existants.Adherents || []).forEach(function (a) { adherents[a.id] = a; });
    var reglees = cotisationsReglees_(existants.Recettes || [], an);
    var objets = [], ignores = [], total = 0;
    ids.forEach(function (id) {
      var a = adherents[id];
      if (!a) { ignores.push(id + ' (fiche introuvable)'); return; }
      var nom = a.nom + ' ' + a.prenom;
      if (a.deces || a.desinscrit) { ignores.push(nom + ' (fiche aux archives)'); return; }
      if (reglees[id]) { ignores.push(nom + ' (déjà réglée : ' + reglees[id] + ')'); return; }
      if (Number(a.cotisationOfferte) === an) { ignores.push(nom + ' (cotisation ' + an + ' offerte)'); return; }
      var m = Number(a.cotisation || 0);
      if (!(m > 0)) { ignores.push(nom + ' (cotisation à 0 €)'); return; }
      var norm = normaliserEntree_('Recettes', objetRecetteCotisation_(ctx, { id: a.id, nom: a.nom, prenom: a.prenom, cat: cat }, an, m, jour, mode), ctx);
      var err = norm.erreurs.concat(reglesMetier_('Recettes', norm.obj, existants, ctx, 'Cotisation'), validerObjet_('Recettes', norm.obj, existants));
      if (err.length) throw new Error(nom + ' : ' + err.join(' '));
      calculerChamps_('Recettes', norm.obj, ctx);
      objets.push({ obj: norm.obj });
      reglees[id] = 'en cours';
      total += m;
    });
    var crees = ecrireImport_(ss, ctx, 'Recettes', objets);
    if (!crees.length) throw new Error('Aucune adhésion renouvelée : ' + ignores.join(' ; ') + '.');
    journaliser_(ss, 'Renouvellement', 'Recettes', crees[0], crees.length + ' adhésion(s) ' + an + ' renouvelée(s), ' + Math.round(total * 100) / 100 + ' €');
    return { id: crees[0], message: crees.length + ' adhésion(s) ' + an + ' renouvelée(s) (total ' + Math.round(total * 100) / 100 + ' €) : recette(s) ' +
      crees.join(', ') + ' créée(s) en 8.2 Adhésion.' + (ignores.length ? ' Ignoré(s) : ' + ignores.join(' ; ') + '.' : '') };
  });
  return reponse_(res.message, res.id);
}

/** Rappel par mail aux adhérents actifs, avec e-mail, dont la cotisation de l'année n'est pas réglée. */
function envoyerRappelCotisations(annee, sujet, texte) {
  var msg = avecVerrou_(function () {
    var ss = classeur_();
    var ctx = contexte_(ss);
    var an = anneeCotisationValide_(annee);
    sujet = String(sujet || '').trim() || ('Cotisation ' + an + ' aux Brunants');
    texte = String(texte || '').trim();
    if (!texte) throw new Error('Le texte du rappel est vide.');
    var auj = aujourdhuiIso_(ctx);
    var reglees = cotisationsReglees_(lireTable_(ss, 'Recettes', [], ctx), an);
    var cibles = lireTable_(ss, 'Adherents', [], ctx).filter(function (a) {
      return !a.desinscrit && !a.deces && (!a.dateFin || a.dateFin >= auj) && Number(a.cotisation || 0) > 0 && !reglees[a.id] &&
        Number(a.cotisationOfferte) !== an;   // lot 10 : cotisation offerte cette année
    });
    var avecMail = cibles.filter(function (a) { return a.email && !a.neRienEnvoyer; });
    if (!avecMail.length) throw new Error('Aucun adhérent à relancer avec une adresse e-mail (' + cibles.length + ' cotisation(s) non réglée(s)).');
    var corps = '<div style="font-family:Calibri,Arial,sans-serif;font-size:15px">' +
      texte.split(/\n/).map(function (l) { return echapperHtml_(l); }).join('<br>') + '</div>';
    var r = envoyerMail_(avecMail.map(function (a) { return a.email; }), sujet, corps, ss);
    journaliser_(ss, 'Rappel', 'Adherents', '', 'Rappel cotisation ' + an + ' — ' + r.message);
    return 'Rappel de cotisation ' + an + ' : ' + r.message + (cibles.length > avecMail.length ? ' ' + (cibles.length - avecMail.length) +
      ' personne(s) sans e-mail (ou « Ne plus rien envoyer ») à contacter autrement.' : '');
  });
  return reponse_(msg);
}

/* =====================================================================
 *  LE MAILLON PAR MAIL (lot 11, 21/12/2026)
 *  Patrice rédige le mail (texte + image dans le corps), joint le Maillon (PDF rangé dans
 *  Outil_Brunants/Maillon, sans doublon) et l'envoie aux adhérents « Maillon par mail ».
 *  Liste de diffusion renseignée : un seul envoi vers elle. Sinon : envoi par lots, dans la
 *  limite du quota quotidien de Gmail, repris automatiquement tous les quarts d'heure.
 * ===================================================================== */

/** Dossier Outil_Brunants/Maillon (créé au besoin). */
function dossierMaillon_() {
  var props = PropertiesService.getScriptProperties();
  var d = dossierMemorise_(props, 'ID_MAILLON');
  if (d) return d;
  var racine = dossierMemorise_(props, 'ID_DOSSIER');
  if (!racine) throw new Error('Dossier Outil_Brunants introuvable : relancez setup().');
  d = sousDossier_(racine, NOM_DOSSIER_MAILLON);
  props.setProperty('ID_MAILLON', d.getId());
  return d;
}

/**
 * Fichier choisi sur le PC (le Maillon en PDF, ou l'image du mail) : rangé dans Outil_Brunants/Maillon
 * seulement s'il n'y est pas déjà (même nom et même taille = le fichier existant est réutilisé).
 * Même nom mais contenu différent (Maillon corrigé) : nouvelle version datée, l'ancienne est gardée.
 */
function deposerFichierMaillon(nom, typeMime, base64) {
  if (!base64) throw new Error('Fichier vide.');
  nom = String(nom || 'Maillon').replace(/[\\\/:*?"<>|]+/g, ' ').trim() || 'Maillon';
  var blob = Utilities.newBlob(Utilities.base64Decode(base64), typeMime || 'application/octet-stream', nom);
  var taille = blob.getBytes().length;
  var dossier = dossierMaillon_();
  var existant = null, memeNom = false;
  var it = dossier.getFilesByName(nom);
  while (it.hasNext()) {
    var f = it.next();
    if (f.isTrashed && f.isTrashed()) continue;
    memeNom = true;
    if (Number(f.getSize()) === taille) { existant = f; break; }
  }
  var ss = classeur_();
  if (existant) {
    journaliser_(ss, 'Maillon', 'Maillons', '', 'Fichier « ' + nom + ' » déjà présent dans Outil_Brunants/' + NOM_DOSSIER_MAILLON + ' : réutilisé');
    return { ok: true, url: existant.getUrl(), nom: nom, existait: true,
      message: '« ' + nom + ' » est déjà dans le dossier Maillon du Drive : le fichier existant est utilisé (pas de doublon).' };
  }
  if (memeNom) {
    var point = nom.lastIndexOf('.');
    var date = Utilities.formatDate(new Date(), contexte_(ss).tz, 'dd-MM-yyyy');
    nom = (point > 0 ? nom.slice(0, point) : nom) + ' (version du ' + date + ')' + (point > 0 ? nom.slice(point) : '');
    blob.setName(nom);
  }
  var fichier = dossier.createFile(blob);
  journaliser_(ss, 'Maillon', 'Maillons', '', 'Fichier « ' + nom + ' » rangé dans Outil_Brunants/' + NOM_DOSSIER_MAILLON);
  return { ok: true, url: fichier.getUrl(), nom: nom, existait: false,
    message: '« ' + nom + ' » est rangé dans le dossier Maillon du Drive (Outil_Brunants/' + NOM_DOSSIER_MAILLON + ')' + (memeNom ? ' : un fichier du même nom existait, celui-ci est une nouvelle version.' : '.') };
}

/** Adhérents qui reçoivent le Maillon par mail aujourd'hui : actifs, « Par Mail », ni « Rien envoyer » ni « Ne plus rien envoyer », avec un e-mail. */
function destinatairesMaillon_(ss, ctx) {
  var auj = aujourdhuiIso_(ctx);
  return lireTable_(ss, 'Adherents', [], ctx).filter(function (a) {
    return !a.desinscrit && !a.deces && (!a.dateFin || a.dateFin >= auj) && a.maillonMail && !a.maillonRien && !a.neRienEnvoyer &&
      a.email && EMAIL_RE_.test(String(a.email).trim());
  });
}

/** Corps du mail : le texte rédigé, puis l'image (cid:maillon) si elle est choisie. */
function corpsMaillon_(m, avecImage) {
  return '<div style="font-family:Calibri,Arial;font-size:15px;color:#1C2833;line-height:1.5">' +
    echapperHtml_(String(m.texte || '').trim()).replace(/\r?\n/g, '<br>') +
    (avecImage ? '<br><br><img src="cid:maillon" alt="Le Maillon" style="max-width:100%;width:640px;height:auto;border:0">' : '') + '</div>';
}

/** Contrôle du contenu avant un test ou un envoi ; renvoie { pj, image }. */
function contenuMaillon_(m) {
  var e = [];
  if (!String(m.titre || '').trim()) e.push('Le numéro / titre du Maillon est vide.');
  if (!String(m.texte || '').trim()) e.push('Le texte du mail est vide : rédigez d\'abord le message.');
  if (e.length) throw new Error(e.join('\n'));
  var pj = null, image = null;
  try { pj = pieceJointeBlob_(m.pieceJointe); } catch (x) { throw new Error(String(x.message).replace('pièce jointe', 'Maillon en pièce jointe')); }
  image = imageMailBlob_(m.imageMail);
  return { pj: pj, image: image };
}

function momentMaillon_(m) {
  return m.dateProgrammee ? m.dateProgrammee + ' ' + (heureNormalisee_(m.heureProgrammee) || HEURE_ENVOI_DEFAUT) : '';
}

/** Enregistre (ou modifie) un Maillon en brouillon. */
function enregistrerMaillon(obj) {
  obj = Object.assign({}, obj || {});
  SCHEMA.Maillons.champs.forEach(function (ch) { if (ch.serveur) delete obj[ch.cle]; });   // jamais depuis le formulaire
  var res = avecVerrou_(function () {
    var ss = classeur_();
    var ctx = contexte_(ss);
    if (!obj.id && !obj.dateCreation) obj.dateCreation = aujourdhuiIso_(ctx);
    if (obj.id) obj.dateCreation = lireEnregistrement_(ss, ctx, 'Maillons', obj.id).dateCreation;
    return ecrireEnregistrement_(ss, ctx, 'Maillons', obj, 'Saisie');
  });
  return reponse_(res.message, res.id);
}

/** Supprime un Maillon qui n'est encore parti chez personne (brouillon, programmé, arrêté avant le premier lot). */
function supprimerMaillon(id) {
  var res = avecVerrou_(function () {
    var ss = classeur_();
    var ctx = contexte_(ss);
    var m = lireEnregistrement_(ss, ctx, 'Maillons', id);
    if (Number(m.nbEnvoyes || 0) > 0 || m.statut === 'En cours' || m.statut === 'Terminé') {
      throw new Error('« ' + m.titre + ' » est déjà parti chez des adhérents : il reste dans l\'historique des envois.');
    }
    supprimerParIds_(ss, 'Maillons', [id]);
    journaliser_(ss, 'Suppression', 'Maillons', id, m.titre);
    return 'Maillon « ' + m.titre + ' » supprimé.';
  });
  return reponse_(res, id);
}

/** « M'envoyer un test » : le mail tel que les adhérents le recevront, à l'adresse du compte connecté seulement. */
function envoyerTestMaillon(obj) {
  obj = obj || {};
  var c = contenuMaillon_(obj);
  var adresse = Session.getEffectiveUser().getEmail();
  if (!adresse) throw new Error('Adresse du compte introuvable.');
  if (MailApp.getRemainingDailyQuota() < 1) throw new Error('Quota d\'envoi d\'e-mails atteint pour aujourd\'hui.');
  var opts = { to: adresse, subject: '[TEST] ' + String(obj.objet || obj.titre), name: 'Les Brunants', htmlBody: corpsMaillon_(obj, !!c.image) };
  if (c.pj) opts.attachments = [c.pj];
  if (c.image) opts.inlineImages = { maillon: c.image };
  MailApp.sendEmail(opts);
  journaliser_(classeur_(), 'E-mail', 'Maillons', obj.id || '', 'Test du Maillon « ' + obj.titre + ' » envoyé à ' + adresse);
  return { ok: true, message: 'Mail de test envoyé à ' + adresse + ' (vous seul).' };
}

/**
 * « Envoyer aux adhérents » : maintenant, ou à la date et l'heure choisies (quand = { date, heure }).
 * Le Maillon est enregistré tel qu'il est à l'écran juste avant.
 */
function lancerEnvoiMaillon(obj, quand) {
  obj = obj || {}; quand = quand || {};
  var id = enregistrerMaillon(obj).id;
  var res = avecVerrou_(function () {
    var ss = classeur_();
    var ctx = contexte_(ss);
    var m = lireEnregistrement_(ss, ctx, 'Maillons', id);
    if (m.statut !== 'Brouillon') throw new Error('« ' + m.titre + ' » est déjà ' + m.statut.toLowerCase() + '.');
    contenuMaillon_(m);
    if (!ctx.params.EMAIL_LISTE && !destinatairesMaillon_(ss, ctx).length) throw new Error('Aucun adhérent ne reçoit le Maillon par mail (case « Par Mail » et adresse e-mail).');
    var date = texteVersIso_(String(quand.date || ''));
    if (date) {
      var heure = heureNormalisee_(quand.heure) || HEURE_ENVOI_DEFAUT;
      if (date + ' ' + heure <= maintenantIso_(ctx)) throw new Error('La date et l\'heure d\'envoi sont déjà passées : laissez la date vide pour envoyer maintenant.');
      majChamps_(ss, ctx, 'Maillons', id, { statut: 'Programmé', dateProgrammee: date, heureProgrammee: heure, suivi: 'Programmé le ' + isoVersFr_(date) + ' à ' + heure });
      journaliser_(ss, 'Maillon', 'Maillons', id, '« ' + m.titre + ' » programmé le ' + isoVersFr_(date) + ' à ' + heure);
      return { id: id, message: '« ' + m.titre + ' » partira le ' + isoVersFr_(date) + ' à ' + heure + '.' };
    }
    return { id: id, message: demarrerEnvoiMaillon_(ss, ctx, m) };
  });
  return reponse_(res.message, res.id);
}

/** Premier envoi : liste de diffusion (un seul mail) ou liste des destinataires figée, puis premier lot. */
function demarrerEnvoiMaillon_(ss, ctx, m) {
  var c = contenuMaillon_(m);
  var sujet = String(m.objet || m.titre);
  var dest = destinatairesMaillon_(ss, ctx);
  if (ctx.params.EMAIL_LISTE) {
    var r = envoyerMail_([ctx.params.EMAIL_LISTE], sujet, corpsMaillon_(m, !!c.image), ss, c.pj ? [c.pj] : null, c.image ? { inlineImages: { maillon: c.image } } : {});
    majChamps_(ss, ctx, 'Maillons', m.id, { statut: 'Terminé', mode: 'Liste de diffusion', nbPrevus: dest.length, nbEnvoyes: dest.length, aEnvoyer: '', envoyesIds: '',
      suivi: 'Envoyé le ' + horodatageFr_(ctx) + ' à la liste de diffusion ' + ctx.params.EMAIL_LISTE + (ctx.params.MODE_ENTRAINEMENT ? ' (mode entraînement)' : '') });
    journaliser_(ss, 'Maillon', 'Maillons', m.id, '« ' + m.titre + ' » envoyé à la liste de diffusion — ' + r.message);
    return '« ' + m.titre + ' » envoyé à la liste de diffusion ' + ctx.params.EMAIL_LISTE + '. ' + r.message;
  }
  if (!dest.length) throw new Error('Aucun adhérent ne reçoit le Maillon par mail.');
  var ids = dest.map(function (a) { return a.id; });
  m.statut = 'En cours'; m.mode = 'Par lots'; m.nbPrevus = ids.length; m.nbEnvoyes = 0; m.nbLots = 0; m.aEnvoyer = ids.join(' '); m.envoyesIds = '';
  majChamps_(ss, ctx, 'Maillons', m.id, { statut: m.statut, mode: m.mode, nbPrevus: m.nbPrevus, nbEnvoyes: 0, nbLots: 0, aEnvoyer: m.aEnvoyer, envoyesIds: '',
    suivi: 'Envoi commencé le ' + horodatageFr_(ctx) + ' : ' + ids.length + ' destinataire(s)' });
  journaliser_(ss, 'Maillon', 'Maillons', m.id, '« ' + m.titre + ' » : envoi commencé, ' + ids.length + ' destinataire(s)');
  return envoyerLotMaillon_(ss, ctx, m);
}

/**
 * Un lot : autant de destinataires que le quota du jour le permet (moins la marge gardée pour les autres mails).
 * Une personne qui a décoché « Par Mail » (ou qui est partie) entre deux lots n'est plus servie ;
 * une adresse déjà servie (couple avec la même adresse) n'est pas servie deux fois.
 */
function envoyerLotMaillon_(ss, ctx, m) {
  var restants = String(m.aEnvoyer || '').split(/\s+/).filter(Boolean);
  var envoyes = String(m.envoyesIds || '').split(/\s+/).filter(Boolean);
  if (!restants.length) {
    majChamps_(ss, ctx, 'Maillons', m.id, { statut: 'Terminé', suivi: 'Terminé le ' + horodatageFr_(ctx) + ' — ' + envoyes.length + ' destinataire(s)' });
    return '« ' + m.titre + ' » : envoi terminé.';
  }
  var marge = Number(ctx.params.MAILLON_MARGE_QUOTA);
  if (isNaN(marge) || marge < 0) marge = 10;
  var place = Math.min(TAILLE_MAX_LOT_MAILLON, MailApp.getRemainingDailyQuota() - marge);
  if (place < 1) {
    majChamps_(ss, ctx, 'Maillons', m.id, { suivi: horodatageFr_(ctx) + ' — en attente du quota d\'envoi du jour : ' + envoyes.length + ' envoyé(s), ' + restants.length + ' restant(s). Reprise automatique.' });
    return '';
  }
  var parId = {};
  destinatairesMaillon_(ss, ctx).forEach(function (a) { parId[a.id] = a; });
  var adressesFaites = {};
  lireTable_(ss, 'Adherents', [], ctx).forEach(function (a) { if (envoyes.indexOf(a.id) >= 0 && a.email) adressesFaites[String(a.email).trim().toLowerCase()] = true; });
  var lot = [], ecartes = 0, traites = [];
  while (restants.length && lot.length < place) {
    var idA = restants.shift();
    traites.push(idA);
    var a = parId[idA];
    if (!a) { ecartes++; continue; }   // plus « Par Mail », parti, sans e-mail…
    var mail = String(a.email).trim().toLowerCase();
    if (adressesFaites[mail]) continue;   // même adresse que le conjoint : déjà servie
    adressesFaites[mail] = true;
    lot.push(String(a.email).trim());
  }
  var c = contenuMaillon_(m);
  var r = lot.length ? envoyerMail_(lot, String(m.objet || m.titre), corpsMaillon_(m, !!c.image), ss, c.pj ? [c.pj] : null, c.image ? { inlineImages: { maillon: c.image } } : {}) : { message: '' };
  envoyes = envoyes.concat(traites);
  var fini = !restants.length;
  var numLot = (Number(m.nbLots) || 0) + 1;
  var trace = horodatageFr_(ctx) + ' — lot ' + numLot + ' : ' + lot.length + ' envoyé(s)' + (ecartes ? ', ' + ecartes + ' écarté(s) (plus « Par Mail »)' : '') +
    (fini ? ' — terminé : ' + envoyes.length + ' destinataire(s) traités' : ', ' + restants.length + ' restant(s), reprise automatique') +
    (ctx.params.MODE_ENTRAINEMENT ? ' (mode entraînement)' : '');
  majChamps_(ss, ctx, 'Maillons', m.id, { statut: fini ? 'Terminé' : 'En cours', nbEnvoyes: envoyes.length, nbLots: numLot, aEnvoyer: restants.join(' '), envoyesIds: envoyes.join(' '), suivi: trace });
  journaliser_(ss, 'Maillon', 'Maillons', m.id, '« ' + m.titre + ' » ' + trace + (r.message ? ' — ' + r.message : ''));
  return '« ' + m.titre + ' » : ' + trace + '.';
}
var TAILLE_MAX_LOT_MAILLON = 90;   // destinataires au plus par lot (compte gratuit : ≈ 100 par jour)

/** « Arrêter l'envoi » (programmé ou en cours) et « Reprendre l'envoi ». */
function arreterEnvoiMaillon(id) {
  var res = avecVerrou_(function () {
    var ss = classeur_(), ctx = contexte_(ss);
    var m = lireEnregistrement_(ss, ctx, 'Maillons', id);
    if (['Programmé', 'En cours'].indexOf(m.statut) < 0) throw new Error('« ' + m.titre + ' » n\'est ni programmé ni en cours d\'envoi.');
    majChamps_(ss, ctx, 'Maillons', id, { statut: m.statut === 'Programmé' ? 'Brouillon' : 'Arrêté', suivi: (m.statut === 'Programmé' ? 'Programmation annulée le ' : 'Envoi arrêté le ') + horodatageFr_(ctx) + (m.nbEnvoyes ? ' — ' + m.nbEnvoyes + ' déjà envoyé(s)' : '') });
    journaliser_(ss, 'Maillon', 'Maillons', id, '« ' + m.titre + ' » : ' + (m.statut === 'Programmé' ? 'programmation annulée' : 'envoi arrêté'));
    return m.statut === 'Programmé' ? '« ' + m.titre + ' » : programmation annulée, il redevient un brouillon.' : '« ' + m.titre + ' » : envoi arrêté (' + (m.nbEnvoyes || 0) + ' déjà envoyé(s)).';
  });
  return reponse_(res, id);
}
function reprendreEnvoiMaillon(id) {
  var res = avecVerrou_(function () {
    var ss = classeur_(), ctx = contexte_(ss);
    var m = lireEnregistrement_(ss, ctx, 'Maillons', id);
    if (m.statut !== 'Arrêté') throw new Error('« ' + m.titre + ' » n\'est pas arrêté.');
    m.statut = 'En cours';
    majChamps_(ss, ctx, 'Maillons', id, { statut: 'En cours' });
    return envoyerLotMaillon_(ss, ctx, m);
  });
  return reponse_(res, id);
}
var EMPREINTE_AUTOMATISATIONS_GS = 'dc433a15';   // Fin du fichier Automatisations.gs : rien après cette ligne.
