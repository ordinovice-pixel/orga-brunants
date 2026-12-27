#!/usr/bin/env python3
"""
construire_assistant_mise_a_jour.py — Génère « Assistant_mise_a_jour_LotN.html » :
la liste des SEULS fichiers modifiés depuis le lot précédent, avec un bouton
« Copier le contenu » pour chacun, puis les étapes de fin (setup, nouvelle version).

Usage : python3 outils/construire_assistant_mise_a_jour.py <numéro du lot> <dossier apps_script du lot précédent>
"""
import filecmp
import json
import pathlib
import sys

RACINE = pathlib.Path(__file__).resolve().parent.parent
GAS = RACINE / 'apps_script'
LOT = sys.argv[1]
BASE = pathlib.Path(sys.argv[2])
# lot précédent : « 4b » vient après « 4 », « 5 » après « 4 » (ou « 4b » si on le précise en 3e argument)
LOTPREC = sys.argv[3] if len(sys.argv) > 3 else (LOT[:-1] if LOT[-1].isalpha() else str(int(LOT) - 1))
SORTIE = RACINE / f'Assistant_mise_a_jour_Lot{LOT}.html'

# Étapes propres à certains lots (insérées dans la partie « Quand les fichiers sont remplacés »)
ETAPES_LOT = {
    '12': {
        'setup': '''
        <div class="attention" style="margin-top:8px"><b>4 fichiers à recopier</b> (mise en service : Code.gs, Donnees.gs, Automatisations.gs, Import.gs). <b>Aucun écran ne change.</b> Lancez ensuite <code>setup</code> avec le compte des Brunants : le journal affiche « Contrôle des fichiers : 20 fichiers complets et à jour ». <code>setup</code> ne modifie aucune donnée.</div>''',
        'fin': '''
      <li><b>Notez le numéro de la version</b> que vous venez de publier (Déployer → Gérer les déploiements, ligne « Version ») : c'est le point de retour du code (voir <code>LISEZMOI_Lot12.md</code>, « Revenir en arrière »).</li>
      <li><b>Simulation</b> (ne modifie rien) : dans Apps Script, choisissez <b>verifierMiseEnService</b> à côté de « Débogage », puis <b>▷ Exécuter</b>. Le journal d'exécution liste ce qui sera conservé (Adherents, Prestataires, Categories, paramètres) et ce qui sera retiré, puis « Tout est prêt ». S'il affiche ⛔, ne lancez rien et prévenez Claude.</li>
      <li><b>Mise en service</b> (une seule fois) : choisissez <b>miseEnService</b>, puis <b>▷ Exécuter</b> (1 à 2 minutes). Attendez « Mise en service terminée » : les deux sauvegardes permanentes sont nommées dans le journal d'exécution.</li>
      <li>Dans l'outil : <b>⟳ Actualiser</b>, puis faites les contrôles du fichier <code>LISEZMOI_Lot12.md</code> (10 minutes) : nombre d'adhérents et de prestataires inchangé, rubriques Activités et Budget vides, journal remis à zéro, deux sauvegardes permanentes.</li>'''
    },
    '11': {
        'setup': '''
        <div class="attention" style="margin-top:8px"><b>9 fichiers à recopier</b> (le Maillon : fiche adhérent Par Mail / Par Papier / Rien envoyer, envoi du Maillon par mail, listing de publipostage). Lancez ensuite <code>setup</code> avec le compte des Brunants : le journal affiche « Contrôle des fichiers : 20 fichiers complets et à jour », la colonne « Maillon par papier » (renommée), les colonnes « Maillon par mail » et « Maillon : rien envoyer », « Onglet « Maillons » créé », un paramètre ajouté et « Adhérents : Maillon « Par Mail » coché pour N fiche(s) ; « Par Papier » gardé pour M fiche(s) ». Aucune réinitialisation : vos données ne sont pas touchées.</div>''',
        'fin': '''
      <li>Faites les contrôles du fichier <code>LISEZMOI_Lot11.md</code> (10 minutes) : la fiche d'un adhérent, puis un Maillon de test avec Patrice (« M'envoyer un test »), puis l'export du listing papier avec Guy.</li>'''
    },
    '10': {
        'setup': '''
        <div class="attention" style="margin-top:8px"><b>10 fichiers à recopier</b> (réunion du 09/12 : diffusion des plaquettes, fiche d'inscription, recettes prévues, exports, mobil-home, cotisation offerte). Lancez ensuite <code>setup</code> avec le compte des Brunants : le journal affiche « Contrôle des fichiers : 20 fichiers complets et à jour », les colonnes ajoutées dans les onglets Adherents, Activites, Budgets et MobilHome, « Budgets : 14 budget(s) existant(s) marqué(s) « Dépenses » » et « Catégories : sous-catégorie « 8.4 Placements et intérêts » ajoutée ». Aucune réinitialisation : vos données ne sont pas touchées.</div>''',
        'fin': '''
      <li>Faites les contrôles du fichier <code>LISEZMOI_Lot10.md</code> (15 minutes), en commençant par le tableau « Diffusion des plaquettes » avec Patrice.</li>'''
    },
    '9d': {
        'setup': '''
        <div class="attention" style="margin-top:8px"><b>7 fichiers à recopier</b> (demandes du 08/12 : cotisations). Lancez ensuite <code>setup</code> avec le compte des Brunants : le journal affiche « Contrôle des fichiers : 20 fichiers complets et à jour », « Onglet « Recettes » : colonne(s) ajoutée(s) : Année de cotisation » et « Paramètres : 2 paramètre(s) ajouté(s) ». Aucune réinitialisation : vos données ne sont pas touchées.</div>''',
        'fin': '''
      <li>Faites les contrôles du fichier <code>LISEZMOI_Lot9d.md</code> (10 minutes).</li>'''
    },
    '9c': {
        'setup': '''
        <div class="attention" style="margin-top:8px"><b>5 fichiers à recopier</b> (demandes du 05/12). Lancez ensuite <code>setup</code> avec le compte des Brunants : le journal affiche « Contrôle des fichiers : 20 fichiers complets et à jour » et « Onglet « Activites » : colonne « Coût réel pour l'association, par personne (€) » renommée « Coût budgété pour l'association, par personne (€) » ». Aucune réinitialisation : vos données ne sont pas touchées.</div>''',
        'fin': '''
      <li>Faites les contrôles du fichier <code>LISEZMOI_Lot9c.md</code> (5 minutes).</li>'''
    },
    '9b': {
        'setup': '''
        <div class="attention" style="margin-top:8px"><b>Correctif du 05/12 : un seul fichier, <code>Code.gs</code>.</b> Le contrôle de <code>setup</code> relisait les fichiers HTML avec une fonction de Google qui retire les commentaires : il ne voyait jamais leur marque de fin (message « marque de fin absente » pour les 15 fichiers .html). Vos fichiers HTML sont bons, ne les recopiez pas. Après avoir remplacé <code>Code.gs</code>, lancez <code>setup</code> : le journal doit afficher « Contrôle des fichiers : 20 fichiers complets et à jour », puis la suite de la mise à jour du lot 9 (colonnes ajoutées, paramètre, cases « tout par mail » cochées).</div>''',
        'fin': '''
      <li>Reprenez ensuite le fichier <code>LISEZMOI_Lot9.md</code> à l'étape 5 (nouvelle version du déploiement), puis l'étape 7 (import des vrais prestataires) et la checklist.</li>'''
    },
    '9': {
        'setup': '''
        <div class="attention" style="margin-top:8px"><b>Cette fois, les 20 fichiers sont à recopier</b> (tous ont reçu une « marque de fin » pour le contrôle automatique). Lancez ensuite <code>setup</code> connecté au <b>compte Google des Brunants</b>. Nouveau : <code>setup</code> <b>vérifie d'abord les 20 fichiers</b> ; si un fichier est absent, incomplet ou collé au mauvais endroit, il s'arrête avec la liste des fichiers à recopier, sans rien modifier dans le classeur. Recopiez-les et relancez. Quand tout est bon, le journal affiche : « colonne(s) ajoutée(s) : Notes internes du bureau… » (onglet Activites), « Objet / identifiant, Portable » (onglet Prestataires), « Paramètres : 1 paramètre(s) ajouté(s) », et « Adhérents : « Recevoir toutes les communications par mail » coché pour N fiche(s) avec une adresse e-mail (sauvegarde faite juste avant) ». Pour revoir le contrôle seul : exécutez <code>verifierFichiers</code>.</div>''',
        'fin': '''
      <li><b>Vrais prestataires</b> : 9. Administration → 📥 Assistant d'import → table <b>Prestataires</b> → choisissez <code>Coordonnées Prestataires.xlsx</code> (dossier « Projet nouvelle Organisation ») → les colonnes sont reconnues toutes seules (en-têtes en ligne 3) → <b>Contrôler</b> (18 lignes valides) → mode <b>Remplacer</b> → double confirmation. Les 13 prestataires fictifs sont remplacés ; Administration affiche ensuite « 🔒 Prestataires réels ».</li>
      <li>Faites la <b>checklist</b> du fichier <code>LISEZMOI_Lot9.md</code> (la même que le document Word du bureau). Aucune réinitialisation n'est nécessaire : vos vrais adhérents ne sont pas touchés.</li>'''
    },
    '8': {
        'setup': '''
        <div class="attention" style="margin-top:8px">Lancez <code>setup</code> en étant connecté au <b>compte Google des Brunants</b> : c'est lui qui enverra les annonces programmées. Dans le journal, vous devez voir : « colonne(s) ajoutée(s) : Envoi de l'annonce programmé le… » (onglet Activites), « colonne « Prix par personne (€) » renommée « Coût pour l'adhérent (€) » » (et les autres libellés), « Catégories : « 7.5 Local et logistique » renommée « 7.5 Intendance » », « sous-catégorie « 7.8 Équipement du club » ajoutée », « Activités : … marquée(s) « déjà annoncée(s) » » et « Annonces programmées et relances des activités vérifiées tous les quarts d'heure ». Si Google demande une autorisation, acceptez-la.</div>''',
        'fin': '''
      <li>Faites la <b>checklist</b> du fichier <code>LISEZMOI_Lot8.md</code>, puis prévenez le bureau des changements (liste « Ce qui change pour le bureau » du même fichier). Aucune réinitialisation n'est nécessaire : vos vrais adhérents ne sont pas touchés.</li>'''
    },
    '6c': {
        'setup': '''
        <div class="attention" style="margin-top:8px">Dans le journal, vous devez voir : « Paramètres : nombre de sauvegardes conservées passé de 12 à 24 », « Catégories : sous-catégorie « 8.3 Dons » ajoutée » et « Catégories : descriptif de 7.2 mis à jour ». Aucune nouvelle autorisation n'est demandée.</div>''',
        'fin': '''
      <li>Suivez ensuite, dans <code>LISEZMOI_Lot6c.md</code>, la partie <b>« Importer vos vrais adhérents »</b>. <b>Ne lancez pas l'import avant d'avoir installé cette mise à jour</b> : c'est elle qui protège vos adhérents réels.</li>'''
    },
    '6b': {
        'setup': '''
        <div class="attention" style="margin-top:8px">Dans le journal, vous devez voir « colonne(s) ajoutée(s) : Ce qu'elle recouvre » (onglet Categories), puis l'avertissement <b>« ⚠️ ATTENTION : les catégories du classeur sont encore les anciennes… »</b>. C'est normal : l'étape suivante le règle. Aucune nouvelle autorisation n'est demandée.</div>''',
        'fin': '''
      <li><b>Indispensable</b> : <b>9. Administration → Outils → ↻ Réinitialiser les données d'entraînement</b>. Cela charge les 8 catégories du bureau et reclasse toutes les activités, recettes, dépenses et budgets d'entraînement. Déroulez ensuite les tests du fichier <code>LISEZMOI_Lot6b.md</code>.</li>'''
    },
    '6': {
        'setup': '''
        <div class="attention" style="margin-top:8px">Le lot 6 n'ajoute aucune colonne au classeur et ne demande aucune nouvelle autorisation : le journal affiche simplement « Installation terminée ».</div>''',
        'fin': '''
      <li>Ouvrez <b>9. Administration</b> : deux nouveaux panneaux apparaissent en bas, <b>📥 Assistant d'import des vraies données</b> et <b>🗄️ Sauvegardes et restauration</b>. Déroulez ensuite les tests du fichier <code>LISEZMOI_Lot6.md</code>.</li>'''
    },
    '5': {
        'setup': '''
        <div class="attention" style="margin-top:8px">Dans le journal, vous devez voir : « colonne(s) ajoutée(s) : Dates des échéances… » (onglet Activites) et « ID recette de remboursement » (onglet Echeances). Aucune nouvelle autorisation n'est demandée.</div>''',
        'fin': '''
      <li><i>Conseillé</i> : <b>9. Administration → Outils → ↻ Réinitialiser les données d'entraînement</b>. Le remboursement fictif devient alors une recette négative (nouvelle règle), et l'activité « Repas de fin d'année 2026 » reçoit des dates d'échéances personnalisées pour l'exemple. Sans réinitialisation, tout fonctionne : l'ancien remboursement reste une dépense.</li>'''
    },
    '4c': {
        'setup': '',
        'fin': '''
      <li><b>Relancez le test d'import</b> : 9. Administration → 🧪 Tester l'import des adhérents. Résultat attendu : <b>398 fiches importées sur 398, 0 refusée</b>. Vous pouvez mettre à la corbeille l'ancienne copie de test (dossier Outil_Brunants/Tests_import).</li>'''
    },
    '4b': {
        'setup': '''
        <div class="attention" style="margin-top:8px">Dans le journal, vous devez voir : « Onglet « Adherents » : colonne « Souhaite recevoir le Maillon » renommée « Souhaite recevoir le Maillon papier » » et
          « colonne(s) ajoutée(s) : Année entrée JMB, Date sortie JMB, Recevoir toutes les communications par mail ». Les 3 nouvelles colonnes sont ajoutées <b>à la fin</b> de l'onglet <code>Adherents</code> : c'est normal, l'outil retrouve les colonnes par leur titre.</div>''',
        'fin': '''
      <li><i>Facultatif</i> : <b>9. Administration → Outils → ↻ Réinitialiser les données d'entraînement</b> pour que le jeu d'essai remplisse aussi « Année entrée JMB », « Date sortie JMB » et « Recevoir toutes les communications par mail ». Sans cela, ces champs restent vides sur les fiches existantes (rien d'autre ne change).</li>'''
    },
    '4': {
        'setup': '''
        <div class="attention" style="margin-top:8px">🔐 <b>Nouvelle autorisation demandée</b> : le lot 4 crée des Google Docs (fiches d'inscription).
          Une fenêtre « Autorisation requise » s'ouvre : <b>Examiner les autorisations</b> → choisir le compte des Brunants →
          si Google affiche « Google n'a pas validé cette application » : <b>Paramètres avancés</b> → <b>Accéder à … (non sécurisé)</b> →
          <b>Autoriser</b>. Puis relancez <b>▷ Exécuter</b> sur <code>setup</code> si le journal ne montre pas « Installation terminée ».</div>''',
        'fin': '''
      <li><b>Rechargez les données d'entraînement</b> (indispensable au lot 4 : les échéances, les campings des locations et les recettes automatiques
        n'existaient pas dans les données du lot 3) : dans l'outil, <b>9. Administration → Outils → ↻ Réinitialiser les données d'entraînement</b>,
        puis confirmez deux fois. Une sauvegarde complète est faite juste avant. Comptez environ une minute.</li>
      <li>Chaque membre du bureau qui ouvre l'outil devra lui aussi <b>autoriser</b> une fois l'accès à Google Docs.</li>'''
    }
}

ORDRE = ['appsscript.json', 'Code.gs', 'Donnees.gs', 'DonneesFictives.gs', 'Automatisations.gs', 'Import.gs',
         'Index.html', 'Styles.html', 'Logo.html', 'Js_Commun.html', 'Js_TableauDeBord.html', 'Js_Adherents.html',
         'Js_Budget.html', 'Js_Activites.html', 'Js_Prestataires.html', 'Js_Calendrier.html', 'Js_Procedures.html',
         'Js_AG.html', 'Js_NAS.html', 'Js_Administration.html', 'Js_Import.html']


def main():
    sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
    import empreintes
    empreintes.mettre_a_jour()   # marques de fin et empreintes à jour avant de construire
    donnees = []
    for fichier in ORDRE:
        ancien = BASE / fichier
        nouveau = GAS / fichier
        if ancien.exists() and filecmp.cmp(ancien, nouveau, shallow=False):
            continue
        texte = nouveau.read_text(encoding='utf-8')
        typ = 'Manifeste' if fichier.endswith('.json') else ('Script' if fichier.endswith('.gs') else 'HTML')
        nom = fichier if typ == 'Manifeste' else fichier.rsplit('.', 1)[0]
        if ancien.exists():
            consigne = (f'Cliquez sur <b>{fichier}</b> dans la liste des fichiers, sélectionnez tout son contenu '
                        f'(<kbd>Ctrl</kbd>+<kbd>A</kbd>), puis collez (<kbd>Ctrl</kbd>+<kbd>V</kbd>) pour le remplacer.')
        else:
            consigne = (f'Nouveau fichier : <b>+</b> à côté de « Fichiers » → <b>{typ}</b> → tapez <code>{nom}</code> '
                        f'→ <kbd>Entrée</kbd>, puis <kbd>Ctrl</kbd>+<kbd>A</kbd> et <kbd>Ctrl</kbd>+<kbd>V</kbd>.')
        donnees.append({'fichier': fichier, 'affiche': fichier, 'type': typ, 'consigne': consigne, 'contenu': texte,
                        'lignes': texte.count('\n') + (0 if texte.endswith('\n') else 1),
                        'taille': max(1, round(len(texte.encode('utf-8')) / 1024))})
    json_securise = json.dumps(donnees, ensure_ascii=False).replace('</', '<\\/')
    extra = ETAPES_LOT.get(LOT, {})
    # depuis le lot 12 (mise en service), setup ne charge plus jamais de données d'entraînement
    num = int(''.join(ch for ch in LOT if ch.isdigit()) or 0)
    phrase = ("Il vérifie les fichiers et met les onglets à jour sans toucher aux données (l'outil est en service : aucune donnée d'entraînement n'est chargée)."
              if num >= 12 else "Il charge les nouvelles données d'entraînement dans les onglets encore vides, sans toucher au reste.")
    page = (MODELE.replace('__PHRASE_SETUP__', phrase).replace('__EXTRA_SETUP__', extra.get('setup', '')).replace('__EXTRA_FIN__', extra.get('fin', ''))
            .replace('__DONNEES__', json_securise).replace('__NB__', str(len(donnees)))
            .replace('__LOT__', LOT).replace('__LOTPREC__', LOTPREC))
    SORTIE.write_text(page, encoding='utf-8')
    print(f'{SORTIE.name} : {len(donnees)} fichier(s) modifié(s) : ' + ', '.join(d['fichier'] for d in donnees))


MODELE = r'''<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Mise à jour Brunants — Lot __LOT__</title>
<style>
  :root { --primary:#1A5276; --secondary:#2E86C1; --accent:#F39C12; --green:#27AE60; --red:#C0392B;
          --dark:#1C2833; --mid:#5D6D7E; --border:#DEE2E6; --bg:#F8F9FA; }
  * { box-sizing:border-box; }
  body { margin:0; font-family:Calibri,'Segoe UI',Arial,sans-serif; font-size:16px; line-height:1.5; color:var(--dark); background:var(--bg); }
  header { background:var(--primary); color:#fff; padding:18px 24px; border-bottom:4px solid var(--accent); }
  header h1 { margin:0; font-size:24px; }
  header p { margin:4px 0 0; opacity:.85; }
  main { max-width:980px; margin:0 auto; padding:20px 16px 60px; }
  .bloc { background:#fff; border-left:4px solid var(--secondary); border-radius:6px; padding:14px 20px; margin-bottom:18px; box-shadow:0 1px 3px rgba(0,0,0,.06); }
  .bloc h2 { margin:0 0 6px; font-size:18px; color:var(--primary); }
  .bloc ol { margin:6px 0; padding-left:22px; }
  .bloc li { margin:5px 0; }
  .bloc.fin { border-left-color:var(--green); background:#E8F8F5; }
  .bloc.fin h2 { color:#1E8449; }
  .attention { background:#FEF5E7; border-left:4px solid var(--accent); border-radius:6px; padding:10px 16px; margin-bottom:18px; }
  .progression { position:sticky; top:0; z-index:5; background:#fff; border:1px solid var(--border); border-radius:8px; padding:10px 16px; margin-bottom:16px; display:flex; align-items:center; gap:14px; box-shadow:0 2px 6px rgba(0,0,0,.06); }
  .barre { flex:1; height:10px; background:#EEF0F2; border-radius:5px; overflow:hidden; }
  .barre div { height:100%; width:0; background:var(--green); transition:width .2s; }
  .carte { background:#fff; border-radius:8px; box-shadow:0 1px 3px rgba(0,0,0,.08); margin-bottom:12px; border-left:4px solid var(--accent); padding:14px 18px; display:grid; grid-template-columns:44px 1fr auto; gap:6px 14px; align-items:start; }
  .carte.fait { border-left-color:var(--green); opacity:.72; }
  .num { width:36px; height:36px; border-radius:50%; background:var(--primary); color:#fff; display:flex; align-items:center; justify-content:center; font-weight:700; }
  .carte.fait .num { background:var(--green); }
  .titre code { font-size:19px; font-weight:700; color:var(--primary); }
  .type { display:inline-block; font-size:14px; font-weight:700; padding:1px 9px; border-radius:10px; margin-left:8px; vertical-align:middle; }
  .type.Script { background:#D6EAF8; color:var(--primary); }
  .type.HTML { background:#E8F8F5; color:#1E8449; }
  .type.Manifeste { background:#F4ECF7; color:#7D3C98; }
  .info { color:var(--mid); font-size:14px; }
  .consigne { grid-column:2 / 4; font-size:15px; }
  .actions { display:flex; flex-direction:column; gap:8px; align-items:flex-end; }
  button.copier { font:inherit; font-size:15px; font-weight:700; padding:9px 16px; border:none; border-radius:6px; background:var(--primary); color:#fff; cursor:pointer; white-space:nowrap; }
  button.copier:hover { background:#144766; }
  button.copier.ok { background:var(--green); }
  label.fait { font-size:15px; display:flex; gap:6px; align-items:center; cursor:help; white-space:nowrap; }
  label.fait input:disabled { cursor:help; }
  .carte.fait label.fait { color:var(--green); font-weight:700; }
  label.fait input { width:18px; height:18px; }
  code { background:#F2F3F4; padding:1px 6px; border-radius:4px; font-family:Consolas,monospace; font-size:15px; }
  kbd { background:#fff; border:1px solid #BFC5CA; border-bottom-width:2px; border-radius:4px; padding:0 5px; font-family:inherit; font-size:14px; }
  details.verif { grid-column:2 / 4; font-size:15px; }
  details.verif summary { cursor:pointer; font-weight:700; color:var(--primary); }
  details.verif textarea { width:100%; height:90px; margin-top:6px; font-family:Consolas,monospace; font-size:13px; border:1px solid #BFC5CA; border-radius:6px; padding:6px; }
  .resultat { margin-top:6px; padding:8px 10px; border-radius:6px; display:none; white-space:pre-wrap; }
  .resultat.ok { display:block; background:#E9F7EF; border-left:4px solid var(--green); }
  .resultat.ko { display:block; background:#FDEDEC; border-left:4px solid #C0392B; }
  .resultat code { white-space:pre-wrap; word-break:break-all; }
  .fin-attendue { color:var(--mid); font-size:14px; }
  @media (max-width:640px) { .carte { grid-template-columns:36px 1fr; } .actions { grid-column:1 / 3; flex-direction:row; justify-content:space-between; } .consigne { grid-column:1 / 3; } }
</style>
</head>
<body>
<header>
  <h1>Mise à jour de l'outil Les Brunants — lot __LOTPREC__ → lot __LOT__</h1>
  <p>Seuls les __NB__ fichiers modifiés sont à recopier. Les autres ne changent pas.</p>
</header>
<main>
  <div class="bloc">
    <h2>Avant de commencer</h2>
    <ol>
      <li>Ouvrez le classeur <b>Brunants_Donnees</b>, puis <b>Extensions → Apps Script</b>, avec le compte des Brunants.</li>
      <li>Conseillé : dans l'outil, cliquez sur <b>💾 Sauvegarder maintenant</b>, pour pouvoir revenir en arrière.</li>
    </ol>
  </div>
  <div class="attention">Pour chaque carte :
    <ol style="margin:6px 0 0">
      <li><b>📋 Copier le contenu</b> ici ;</li>
      <li>dans Apps Script, cliquez sur le fichier du même nom, puis <b>cliquez dans la zone de code</b> (le curseur doit clignoter dans le code : un clic sur le nom du fichier ne suffit pas) ; <kbd>Ctrl</kbd>+<kbd>A</kbd>, <kbd>Ctrl</kbd>+<kbd>V</kbd> ;</li>
      <li><b>contrôle</b> : toujours dans le code, <kbd>Ctrl</kbd>+<kbd>A</kbd>, <kbd>Ctrl</kbd>+<kbd>C</kbd>, puis collez dans <b>🔎 Vérifier le collage</b> de la carte (il s'ouvre tout seul après « Copier le contenu »). L'assistant compare avec l'original, ligne par ligne.</li>
    </ol>
    <div style="margin-top:6px"><b>La case « Fait » ne se coche pas à la main</b> : elle reste décochée tant que le collage n'a pas été testé, et se coche <b>toute seule</b> quand le contrôle répond « ✔ Identique à l'original ». Si un nouveau test trouve une différence, elle se décoche.</div>
    <div style="margin-top:6px">Contrôle rapide : <kbd>Ctrl</kbd>+<kbd>Fin</kbd> dans le fichier ; la dernière ligne doit être celle indiquée sur la carte (elle porte le <b>nom du fichier</b> et son empreinte). Et de toute façon, <b>setup vérifie tous les fichiers avant de démarrer</b> : s'il en manque un, s'il est incomplet, collé à la place d'un autre ou resté dans une ancienne version, il s'arrête sans rien modifier et donne la liste des fichiers à recopier.</div></div>
  <div class="progression"><strong id="compteur">0 / __NB__</strong><div class="barre"><div id="barre"></div></div><span class="info">fichiers remplacés</span></div>
  <div id="liste"></div>
  <div class="bloc fin">
    <h2>Quand les __NB__ fichiers sont remplacés</h2>
    <ol>
      <li>Cliquez sur 💾 <b>Enregistrer le projet</b> : plus aucun point orange à côté des noms.</li>
      <li><b>Exécutez <code>setup</code></b> :
        <ul>
          <li>cliquez sur <b>Code.gs</b> dans la liste des fichiers (le bouton « Exécuter » n'apparaît que sur un fichier <code>.gs</code>) ;</li>
          <li>dans la liste déroulante à côté de « Débogage », choisissez <b>setup</b> — <u>ni</u> <code>doGet</code>, <u>ni</u> <code>menuSetup</code> ;</li>
          <li>cliquez sur <b>▷ Exécuter</b> et attendez « Installation terminée » dans le journal d'exécution (30 secondes à 1 minute).</li>
        </ul>
        __PHRASE_SETUP____EXTRA_SETUP__</li>
      <li><b>Publiez la nouvelle version</b> du déploiement <b>existant</b> : <b>Déployer → Gérer les déploiements</b> → sélectionnez le déploiement actif → icône ✏️ (modifier) → <b>Version : Nouvelle version</b> → <b>Déployer</b>.
        <br>⚠️ N'utilisez <u>pas</u> « Nouveau déploiement » : cela créerait une deuxième adresse. L'adresse de l'outil ne doit jamais changer.</li>
      <li>Rechargez l'outil dans le navigateur (<kbd>F5</kbd>) : le bas de la barre latérale doit afficher « Lot __LOT__ ».</li>__EXTRA_FIN__
    </ol>
  </div>
</main>
<script type="application/json" id="donnees">__DONNEES__</script>
<script>
(function () {
  var fichiers = JSON.parse(document.getElementById('donnees').textContent);
  // la case « Fait » n'est cochée que par un contrôle réussi (jamais à la main) : clé propre à cette règle
  var CLE = 'brunants-mise-a-jour-lot__LOT__-verifie';
  var faits = {};
  try { faits = JSON.parse(localStorage.getItem(CLE) || '{}'); } catch (e) { faits = {}; }
  function sauver() { try { localStorage.setItem(CLE, JSON.stringify(faits)); } catch (e) {} }
  var liste = document.getElementById('liste');
  fichiers.forEach(function (f, i) {
    var c = document.createElement('div');
    c.className = 'carte';
    c.innerHTML = '<div class="num">' + (i + 1) + '</div>' +
      '<div><span class="titre"><code></code></span><span class="type ' + f.type + '">' + f.type + '</span>' +
      '<div class="info">' + f.lignes + ' ligne(s) · ' + f.taille + ' Ko</div>' +
      '<div class="fin-attendue">Dernière ligne (<kbd>Ctrl</kbd>+<kbd>Fin</kbd>) : <code></code></div></div>' +
      '<div class="actions"><button class="copier" type="button">📋 Copier le contenu</button>' +
      '<label class="fait" title="Se coche toute seule quand « Vérifier le collage » répond « Identique à l\'original »"><input type="checkbox" disabled> Fait</label></div>' +
      '<div class="consigne">' + f.consigne + '</div>' +
      '<details class="verif"><summary>🔎 Vérifier le collage</summary>' +
      '<div>Dans Apps Script, dans le code de <b></b> : <kbd>Ctrl</kbd>+<kbd>A</kbd>, <kbd>Ctrl</kbd>+<kbd>C</kbd>, puis collez ci-dessous (<kbd>Ctrl</kbd>+<kbd>V</kbd>).</div>' +
      '<textarea spellcheck="false" placeholder="Collez ici le contenu copié depuis Apps Script"></textarea><div class="resultat"></div></details>';
    c.querySelector('code').textContent = f.affiche;
    c.querySelector('.fin-attendue code').textContent = derniereLigne(f.contenu);
    c.querySelector('details.verif b').textContent = f.affiche;
    var zone = c.querySelector('details.verif textarea'), res = c.querySelector('.resultat');
    zone.addEventListener('input', function () {
      var r = comparer(f, zone.value);
      res.className = 'resultat ' + (r.ok ? 'ok' : 'ko');
      res.innerHTML = r.html;
      if (r.ok && !coche.checked) { coche.checked = true; faits[f.fichier] = true; sauver(); c.classList.add('fait'); maj(); }
      if (!r.ok && coche.checked) { coche.checked = false; faits[f.fichier] = false; sauver(); c.classList.remove('fait'); maj(); }
    });
    var bouton = c.querySelector('button'), coche = c.querySelector('input');
    coche.checked = !!faits[f.fichier];
    c.classList.toggle('fait', coche.checked);
    // pas de coche à la main : seul le contrôle du collage coche ou décoche « Fait »
    bouton.addEventListener('click', function () {
      copier(f.contenu).then(function () {
        bouton.textContent = '✔ Copié — collez dans ' + f.affiche; bouton.classList.add('ok');
        setTimeout(function () { bouton.textContent = '📋 Copier le contenu'; bouton.classList.remove('ok'); }, 4000);
        c.querySelector('details.verif').open = true;   // étape suivante : tester le collage
      }, function () { alert('La copie automatique a échoué. Ouvrez ' + f.fichier + ' (dossier apps_script) avec le Bloc-notes, puis Ctrl+A et Ctrl+C.'); });
    });
    liste.appendChild(c);
  });
  /* ---- Contrôle d'intégrité du collage ---- */
  // fins de ligne Windows / Mac, espaces de fin de ligne et lignes vides finales ignorés
  function norm(t) { return String(t).replace(/\r\n?/g, '\n').split('\n').map(function (l) { return l.replace(/\s+$/, ''); }).join('\n').replace(/\n+$/, ''); }
  function derniereLigne(t) { var l = norm(t).split('\n'); return l[l.length - 1]; }
  function esc(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function court(t) { t = String(t); return t.length > 140 ? t.slice(0, 140) + '…' : t; }
  function comparer(f, colle) {
    var a = norm(f.contenu), b = norm(colle);
    if (!b) return { ok: false, html: 'Rien n\'a été collé.' };
    var la = a.split('\n'), lb = b.split('\n');
    if (a === b) return { ok: true, html: '✔ <b>Identique à l\'original</b> : ' + la.length + ' lignes, de la première à la dernière. ' + esc(f.affiche) + ' est bien collé.' };
    var autre = fichiers.filter(function (g) { return g !== f && norm(g.contenu) === b; })[0];
    if (autre) return { ok: false, html: '✘ Ce n\'est pas le bon fichier : ce que vous avez collé est le contenu de <b>' + esc(autre.affiche) + '</b>.\nRecopiez la carte « ' + esc(f.affiche) + ' » et collez-la dans ' + esc(f.affiche) + '. Vérifiez aussi ' + esc(autre.affiche) + '.' };
    var i = 0;
    while (i < la.length && i < lb.length && la[i] === lb[i]) i++;
    if (i === lb.length && lb.length < la.length) return { ok: false, html: '✘ <b>Collage incomplet</b> : le fichier s\'arrête à la ligne ' + lb.length + ' sur ' + la.length + '.\nDernière ligne attendue : <code>' + esc(court(la[la.length - 1])) + '</code>' };
    if (i === la.length && lb.length > la.length) return { ok: false, html: '✘ <b>Lignes en trop</b> après la fin du fichier (' + lb.length + ' lignes au lieu de ' + la.length + ') : l\'ancien contenu n\'a sans doute pas été entièrement remplacé (le <kbd>Ctrl</kbd>+<kbd>A</kbd> n\'a pas tout sélectionné).\nLigne ' + (i + 1) + ' en trop : <code>' + esc(court(lb[i])) + '</code>' };
    return { ok: false, html: '✘ <b>Différence à la ligne ' + (i + 1) + '</b> (' + lb.length + ' lignes collées, ' + la.length + ' attendues).' +
      '\nAttendu : <code>' + esc(court(la[i] === undefined ? '(fin du fichier)' : la[i])) + '</code>\nTrouvé : <code>' + esc(court(lb[i] === undefined ? '(fin du fichier)' : lb[i])) + '</code>' +
      (i === 0 ? '\nDès la première ligne : ce fichier contient sans doute encore l\'ancienne version, ou un autre contenu.' : '') };
  }

  function copier(t) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(t).catch(function () { return ancien(t); });
    return ancien(t);
  }
  function ancien(t) {
    return new Promise(function (ok, ko) {
      var z = document.createElement('textarea'); z.value = t; z.setAttribute('readonly', '');
      z.style.position = 'fixed'; z.style.top = '-1000px'; document.body.appendChild(z); z.select();
      var r = false; try { r = document.execCommand('copy'); } catch (e) {}
      z.remove(); r ? ok() : ko();
    });
  }
  function maj() {
    var n = fichiers.filter(function (f) { return faits[f.fichier]; }).length;
    document.getElementById('compteur').textContent = n + ' / ' + fichiers.length;
    document.getElementById('barre').style.width = (100 * n / fichiers.length) + '%';
  }
  maj();
})();
</script>
</body>
</html>
'''

if __name__ == '__main__':
    main()
