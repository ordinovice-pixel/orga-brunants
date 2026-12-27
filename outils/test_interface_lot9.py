#!/usr/bin/env python3
"""
test_interface_lot9.py — Lot 9 (réunion du 24/11/2026), dans le navigateur (aperçu local, données fictives) :
libellés des statuts, notes internes, case « envoyer à l'organisateur », aperçu et test du mail,
inscription par liste avec le conjoint en un clic, paiement de plusieurs échéances en une fois (Virement par défaut),
verrou sur l'échéancier, clôture, point des paiements, historique, report (activité visible dans ses deux années,
cases d'échéance présentes, budget par année), messages plus longs, sablier, formulaire adhérent (xxxxxx, tout par mail),
import du fichier « Coordonnées Prestataires » (exemple fictif au même format), paramètres.
Usage : python3 outils/test_interface_lot9.py <dossier_npm> [dossier_captures]
"""
import datetime
import io
import pathlib
import re
import sys
from playwright.sync_api import sync_playwright

RACINE = pathlib.Path(__file__).resolve().parent.parent
PAGE = (RACINE / 'Apercu_local_Brunants.html').as_uri()
NPM = pathlib.Path(sys.argv[1])
CAPTURES = pathlib.Path(sys.argv[2]) if len(sys.argv) > 2 else RACINE / 'captures'
CAPTURES.mkdir(parents=True, exist_ok=True)
CJ = (NPM / 'cj/package/dist/chart.umd.js').read_text()
DL = (NPM / 'dl/package/dist/chartjs-plugin-datalabels.min.js').read_text()
XL = (NPM / 'xl/package/dist/xlsx.full.min.js').read_text()
ok = ko = 0
erreurs = []


def verif(cond, libelle):
    global ok, ko
    if cond:
        ok += 1; print('  ✔', libelle)
    else:
        ko += 1; print('  ✘', libelle)


def route(r):
    u = r.request.url
    r.fulfill(status=200, content_type='application/javascript', body=XL if 'xlsx' in u else (CJ if 'Chart.js' in u else DL))


def iso(jours):
    return (datetime.date.today() + datetime.timedelta(days=jours)).isoformat()


def fichier_prestataires():
    """Même présentation que le fichier « Coordonnées Prestataires » du bureau, avec des entreprises inventées."""
    import openpyxl
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = 'Feuil1'
    ws.append([None] * 7 + ['Mise à jour le : ', datetime.datetime(2026, 10, 26)])
    ws.append(['COORDONNEES DES PRESTATAIRES BRUNANTS '])
    ws.append(['Prestataires', 'Objet/et Identifiant', 'Adresse', 'Ville', 'CP', 'Contact', 'Tél.', 'Portable', 'Mail'])
    ws.append(['AUTOCARS EXEMPLE', 'Sorties dans Paris et Province', '1 route Fictive ', 'VILLE-A', 91000, 'Paul', '01 00 00 00 01', None, 'contact@autocars.example'])
    ws.append(['ENCRES EXEMPLE', 'Cartouche imprimantes (SAS Exemple)', '2 avenue Fictive', 'VILLE-B', 44000, None, 'sans', None, 'https://www.encres.example'])
    ws.append(['CAMPINGS EXEMPLE', 'Location Mobil Home', '3 rue Imaginaire', 'Paris', 75010, 'Anne', '06 00 00 00 03', None, 'anne@campings.example'])
    ws.append(['ASSURANCE EXEMPLE', ' Assurance Locative Club\nN° Societaire : 0000000x ', 'CS0000', 'Niort', '79038 cedex9', None, None, None, None])
    ws.append(['TRAITEUR EXEMPLE', 'Repas et Buffet au club', '5 chemin Fictif', 'Ville-D', 91410, 'Lucie', '01 00 00 00 05', '06 00 00 00 05', None])
    b = io.BytesIO()
    wb.save(b)
    return b.getvalue()


with sync_playwright() as p:
    nav = p.chromium.launch()
    page = nav.new_page(viewport={'width': 1440, 'height': 900}, accept_downloads=True)
    page.on('pageerror', lambda e: erreurs.append(str(e)))
    page.on('console', lambda m: erreurs.append(m.text) if m.type == 'error' else None)
    page.route('**/cdnjs.cloudflare.com/**', route)
    page.goto(PAGE)
    page.wait_for_selector('#chargement', state='hidden', timeout=15000)
    page.wait_for_timeout(800)

    def fin():
        page.wait_for_selector('#chargement', state='hidden', timeout=20000)
        page.wait_for_timeout(250)

    def oui():
        page.click('.modale [data-r="oui"]')

    def notif():
        n = page.locator('#notifications .notification')
        return n.nth(n.count() - 1).inner_text() if n.count() else ''

    def T():
        return page.evaluate('APP.d.tables')

    def aller(sec):
        page.click(f'.nav-item[data-section="{sec}"]'); page.wait_for_timeout(350)

    def capture(nom, sel=None):
        try:
            cible = page.locator(sel).first if sel else page
            if sel:
                cible.scroll_into_view_if_needed(timeout=3000)
            cible.screenshot(path=str(CAPTURES / nom), timeout=8000, animations='disabled')
        except Exception as e:   # une capture manquée n'invalide pas les vérifications
            print('    (capture ' + nom + ' non prise : ' + str(e).split('\n')[0][:80] + ')')

    def choisir_adherent(champ, a):
        page.fill(champ, f"{a['nom']} {a['prenom']} — {a['id']}")
        page.dispatch_event(champ, 'change')
        page.wait_for_timeout(120)

    print('\n1. Fiche activité : statuts, notes internes, envoi à l\'organisateur')
    verif(any(x in page.inner_text('.sidebar') for x in ('Lot 9', 'Lot 10', 'Lot 11', 'Lot 12')), 'version affichée : lot 9 (ou suivant)')
    aller('chantier-3')
    f = '#form-activite'
    opts = page.eval_on_selector_all(f + ' [data-champ="statut"] option', 'o => o.map(x => x.value + "|" + x.textContent)')
    verif("En préparation|En préparation (le mail n'est jamais envoyé)" in opts and
          'Ouvert aux inscriptions|Ouvert aux inscriptions (envoi immédiat, ou à la date programmée si elle est renseignée)' in opts,
          'statuts : « En préparation (le mail n\'est jamais envoyé) » / « Ouvert aux inscriptions (envoi immédiat, ou à la date programmée…) »')
    verif(page.is_checked(f + ' [data-champ="envoyerOrganisateur"]'), 'nouvelle activité : « Envoyer la fiche d\'inscription à l\'organisateur » cochée par défaut')
    verif(page.locator(f + ' [data-champ="notesInternes"]').count() == 1 and 'jamais' in page.inner_text('#panneau-fiche-activite'), 'champ « Notes internes du bureau » (jamais envoyé)')
    org = page.evaluate("T('Adherents').filter(function (a) { return !CALC.estArchive(a) && a.email; })[0]")
    page.fill(f + ' [data-champ="nom"]', 'Visite lot 9')
    page.select_option(f + ' [data-champ="categorie"]', '2. Sorties et spectacles')
    page.select_option(f + ' [data-champ="sousCategorie"]', index=1)
    page.fill(f + ' [data-champ="dateDebut"]', iso(45))
    page.fill(f + ' [data-champ="lieu"]', 'Chartres')
    choisir_adherent('#act-organisateur-saisie', org)
    page.fill(f + ' [data-champ="descriptif"]', 'Bonjour à tous,\nVisite de Chartres le matin, déjeuner au restaurant.')
    page.fill(f + ' [data-champ="notesInternes"]', 'NOTE INTERNE : rappeler le car pour le devis.')
    page.fill(f + ' [data-champ="prixParPersonne"]', '40'); page.fill(f + ' [data-champ="coutReelParPersonne"]', '60')
    page.fill(f + ' [data-champ="maxParticipants"]', '30')
    page.select_option(f + ' [data-champ="nbEcheances"]', '2')
    page.click('#act-apercu-mail'); page.wait_for_timeout(200)
    ap = page.inner_text('.modale')
    verif('Visite de Chartres le matin' in ap and 'NOTE INTERNE' not in ap and 'Objet : Visite lot 9' in ap, 'aperçu du mail : objet + descriptif, sans les notes internes')
    capture('l9_01_apercu_mail.png', '.modale')
    m0 = page.evaluate('FauxGAS.mails.length')
    oui(); fin()
    mails = page.evaluate('FauxGAS.mails')
    verif(len(mails) == m0 + 1 and mails[-1]['subject'] == '[TEST] Visite lot 9' and mails[-1]['to'] == page.evaluate('FauxGAS.utilisateur') and 'adresse des Brunants' not in notif().lower() or 'personne d' in notif(),
          '« M\'envoyer un test » : un seul mail, vers l\'adresse du compte des Brunants (' + notif()[:60] + '…)')
    capture('l9_02_fiche_activite.png', '#panneau-fiche-activite')
    page.click('#act-enregistrer'); fin()
    id_a = page.input_value('#act-selection')
    a = next(x for x in T()['Activites'] if x['id'] == id_a)
    verif(a['notesInternes'].startswith('NOTE INTERNE') and a['envoyerOrganisateur'] is True and 'drive/folders' in a['dossierDrive'], 'activité enregistrée : notes internes, case organisateur, dossier Drive créé')
    verif('Notes internes' in page.inner_text('#act-fiche-resume') and 'dossier sur le Drive' in page.inner_text('#act-fiche-resume'), 'résumé : notes internes (bureau) et lien vers le dossier de l\'activité')

    print('\n2. Inscription par liste, conjoint en un clic')
    couple = page.evaluate("""(function () {
      var a = T('Adherents').filter(function (x) { return !CALC.estArchive(x) && x.rattacheA && parId('Adherents', x.rattacheA) && !CALC.estArchive(parId('Adherents', x.rattacheA)); })[0];
      return [a, parId('Adherents', a.rattacheA)];
    })()""")
    autres = page.evaluate("T('Adherents').filter(function (x) { return !CALC.estArchive(x) && !x.rattacheA && !T('Adherents').some(function (y) { return y.rattacheA === x.id; }); }).slice(0, 2)")
    choisir_adherent('#ins-adherent-saisie', couple[0])
    verif(couple[0]['nom'] in page.inner_text('#ins-panier') and page.input_value('#ins-adherent-saisie') == '', 'la personne choisie s\'ajoute à la liste « À inscrire », le champ se vide')
    bouton_conj = page.locator('#ins-panier [data-panier="ajouter"]')
    verif(bouton_conj.count() == 1 and couple[1]['prenom'] in bouton_conj.inner_text(), 'proposition : « Inscrire aussi son conjoint : ' + bouton_conj.inner_text()[34:] + ' »')
    bouton_conj.click(); page.wait_for_timeout(100)
    for x in autres:
        choisir_adherent('#ins-adherent-saisie', x)
    verif(page.inner_text('#ins-inscrire') == 'Inscrire les 4 personnes', 'bouton : « Inscrire les 4 personnes »')
    capture('l9_03_inscription_liste.png', '#panneau-activite-selectionnee')
    page.click('#ins-panier [data-panier="retirer"] >> nth=3'); page.wait_for_timeout(100)
    verif(page.inner_text('#ins-inscrire') == 'Inscrire les 3 personnes', 'une personne retirée de la liste (×)')
    appels = page.evaluate("(function(){ window.__appels = []; var o = google.script.run; return 1; })()")
    page.click('#ins-inscrire'); fin()
    ins = [i for i in T()['Inscriptions'] if i['activiteId'] == id_a and i['statut'] == 'Inscrit']
    verif(len(ins) == 3 and 'en une fois' in notif(), '3 personnes inscrites en un seul enregistrement (' + notif()[:50] + ')')
    verif(page.inner_text('#ins-panier') == '' and page.inner_text('#ins-inscrire') == 'Inscrire', 'liste vidée après l\'inscription')
    verif(page.locator('#act-suivi input[type=checkbox]').count() == 6, 'suivi : 2 cases d\'échéance par inscrit, sans actualiser la page')

    print('\n3. Paiement : toutes les échéances de l\'inscrit, plusieurs en une fois')
    page.locator('#act-suivi input[data-ech="payer"]').first.click(); page.wait_for_timeout(200)
    cases = page.locator('.modale [data-montant]')
    verif(cases.count() == 2 and page.input_value('.modale [data-champ="mode"]') == 'Virement', 'fenêtre de paiement : les 2 échéances de l\'inscrit ; mode « Virement » par défaut')
    cases.nth(1).check(); page.dispatch_event('.modale form', 'change'); page.wait_for_timeout(100)
    verif('2 échéance(s) cochée(s) · total 40' in page.inner_text('#pay-total'), 'total recalculé : 2 échéances, 40 €')
    capture('l9_04_payer_plusieurs.png', '.modale')
    nb_rec = len(T()['Recettes'])
    oui(); fin()
    verif(len(T()['Recettes']) == nb_rec + 2 and 'en une fois' in notif(), 'un seul enregistrement : 2 recettes automatiques')
    verif(page.locator('#act-suivi .ech-payee').count() == 2, 'les 2 échéances apparaissent payées tout de suite')

    print('\n4. Verrou sur l\'échéancier')
    page.click('#act-modifier-selection')
    page.fill(f + ' [data-champ="prixParPersonne"]', '45')
    page.click('#act-enregistrer'); page.wait_for_timeout(250)
    verif(page.locator('.modale').count() == 1 and '3 inscrit(s)' in page.inner_text('.modale-titre'), 'coût modifié avec des inscrits : confirmation demandée')
    capture('l9_05_verrou_echeancier.png', '.modale')
    page.select_option('.modale [data-champ="choix"]', 'recalculer'); oui(); fin()
    du = sorted(i['montantDu'] for i in T()['Inscriptions'] if i['activiteId'] == id_a and i['statut'] == 'Inscrit')
    verif(du == [40, 45, 45] and 'recalculés' in notif(), 'recalcul : les 2 inscrits sans paiement passent à 45 €, celui qui a payé garde 40 €')

    print('\n5. Clôture, point des paiements, historique')
    page.click('#act-cloturer'); page.wait_for_timeout(200)
    verif('Clôture impossible' in notif() and 'reste' in notif(), 'clôture refusée : il reste des sommes dues (liste des personnes)')
    m0 = page.evaluate('FauxGAS.mails.length')
    page.click('#act-point-paiements'); oui(); fin()
    verif(page.evaluate('FauxGAS.mails.length') == m0 + 1 and 'Point des paiements' in page.evaluate('FauxGAS.mails[FauxGAS.mails.length - 1].subject'), 'point des paiements envoyé à l\'organisateur')
    page.click('#act-historique-bloc summary'); page.wait_for_timeout(150)
    h = page.inner_text('#act-historique')
    verif('Coût pour l' in h and '→' in h and 'Inscription' in h, 'historique : qui a modifié quoi et quand (coût 40 → 45, inscriptions…)')
    capture('l9_06_historique.png', '#act-historique-bloc')
    for i in ins:
        restes = [e['id'] for e in T()['Echeances'] if e['inscriptionId'] == i['id'] and not e['paye']]
        if restes:
            page.evaluate(f"SERVEUR.payerEcheances({restes!r}, APP.d.aujourdhui, 'Virement')")
    page.evaluate('chargerDonnees(false)'); fin()
    page.click('#act-cloturer'); oui(); fin()
    verif('récapitulatif' in page.inner_text('.modale-titre') and 'Solde' in page.inner_text('.modale'), 'tout payé : clôture, récapitulatif pour la trésorière')
    capture('l9_07_cloture.png', '.modale')
    page.click('.modale [data-r="non"]')
    verif(next(x for x in T()['Activites'] if x['id'] == id_a)['statut'] == 'Terminé', 'statut « Terminé »')

    print('\n6. Report : visible dans les deux années, cases d\'échéance présentes, budget par année')
    annee = int(iso(1)[:4])
    page.select_option('#annee-select', str(annee)); page.wait_for_timeout(400)
    page.click('#act-nouvelle')
    page.fill(f + ' [data-champ="nom"]', 'Sortie à reporter')
    page.select_option(f + ' [data-champ="categorie"]', '2. Sorties et spectacles')
    page.select_option(f + ' [data-champ="sousCategorie"]', index=1)
    page.fill(f + ' [data-champ="dateDebut"]', iso(1))
    page.fill(f + ' [data-champ="prixParPersonne"]', '30')
    page.select_option(f + ' [data-champ="nbEcheances"]', '2')
    page.uncheck(f + ' [data-champ="notification"]')
    page.click('#act-enregistrer'); fin()
    id_r = page.input_value('#act-selection')
    for x in autres:
        choisir_adherent('#ins-adherent-saisie', x)
    page.click('#ins-inscrire'); fin()
    e1 = page.locator('#act-suivi input[data-ech="payer"]').first
    e1.click(); oui(); fin()
    page.click('#act-reporter'); page.fill('.modale [data-champ="date"]', f'{annee + 1}' + iso(1)[4:]); oui(); fin()
    verif(page.evaluate('APP.annee') == annee + 1 and page.locator('#act-suivi input[type=checkbox]').count() == 4, f'après le report : année {annee + 1}, les 4 cases d\'échéance sont affichées')
    res = page.inner_text('#act-fiche-resume')
    verif('Budget de l\'activité par année' in res and f'{annee} (année de création)' in res and f'{annee + 1} (année du report)' in res and 'Total de l\'activité' in res,
          'budget par année : année de création, année du report, total')
    capture('l9_08_budget_par_annee.png', '#act-fiche-resume')
    page.select_option('#annee-select', str(annee)); page.wait_for_timeout(500)
    verif(id_r in page.eval_on_selector_all('#act-selection option', 'o => o.map(x => x.value)') and 'Reportée au' in page.inner_text('#liste-activites'),
          f'année {annee} (création, un paiement) : l\'activité reste dans la liste avec « Reportée au … »')
    page.select_option('#act-selection', id_r); page.wait_for_timeout(300)
    verif(page.locator('#act-suivi input[type=checkbox]').count() == 4, f'année {annee} : les cases d\'échéance des inscrits sont toujours là')
    capture('l9_09_reportee_liste.png', '#liste-activites')

    print('\n7. Messages plus visibles, sablier')
    page.evaluate("notifier('Avertissement de test', 'info')")
    page.wait_for_timeout(7000)
    verif('Avertissement de test' in page.inner_text('#notifications'), 'un avertissement bleu reste affiché plus de 7 secondes (25 s)')
    page.evaluate("afficherChargement('Enregistrement en cours…')")
    page.wait_for_timeout(2600)
    verif('patienter' in page.inner_text('#chargement-chrono') and page.locator('.chargement-barre').is_visible(), 'attente : barre animée + secondes écoulées « merci de patienter »')
    capture('l9_10_attente.png', '.chargement-boite')
    rejet = page.evaluate("appelServeur('chargerTout', [], {}).then(function(){return 'ok'}).catch(function(e){return e.message;}) && appelServeur('payerEcheance', ['X'], {}).then(function(){return 'ok'}).catch(function(e){return e.message;})")
    verif('déjà en cours' in rejet, 'double clic : une seconde action pendant l\'attente est ignorée')
    page.evaluate('masquerChargement(); masquerChargement();'); fin()

    print('\n8. Adhérents : formulaire de saisie')
    aller('chantier-1')
    ph = page.eval_on_selector_all('#form-adherent [data-champ]', 'e => Object.fromEntries(e.map(x => [x.getAttribute("data-champ"), x.getAttribute("placeholder") || ""]))')
    verif(all(ph[k].startswith('xx') for k in ('nom', 'prenom', 'adresse', 'codePostal', 'ville', 'email')) and 'MOREAU' not in str(ph), 'exemples fictifs remplacés par des croix (xxxxxx) : nom, prénom, adresse, code postal, ville, e-mail')
    verif(page.is_checked('#form-adherent [data-champ="toutParMail"]'), 'nouvelle fiche : « Recevoir toutes les communications par mail » cochée par défaut')
    capture('l9_11_formulaire_adherent.png', '#form-adherent')
    sans = page.evaluate("T('Adherents').filter(function (a) { return !CALC.estArchive(a) && !a.email; })[0]")
    if sans:
        page.evaluate(f"adhModifier(parId('Adherents', '{sans['id']}'))") if page.evaluate('typeof adhModifier') == 'function' else None
    verif(all(a['toutParMail'] for a in T()['Adherents'] if a['email']), 'données : toutes les fiches avec un e-mail ont la case cochée')

    print('\n9. Import du fichier « Coordonnées Prestataires » (exemple fictif, même présentation)')
    aller('administration')
    page.select_option('#imp-table', 'Prestataires')
    page.set_input_files('#imp-fichier', files=[{'name': 'Coordonnées Prestataires.xlsx', 'mimeType': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'buffer': fichier_prestataires()}])
    page.wait_for_selector('#imp-etape-2:not(.hidden)', timeout=10000)
    corr = page.eval_on_selector_all('#imp-correspondance select', 'e => Object.fromEntries(e.map(s => [s.getAttribute("data-cle"), s.selectedOptions[0].textContent]))')
    verif(page.input_value('#imp-ligne-entetes') == '3', 'ligne des en-têtes trouvée toute seule : ligne 3')
    verif(corr['raisonSociale'].endswith('Prestataires') and corr['objet'].endswith('Objet/et Identifiant') and corr['telephone'].endswith('Tél.') and corr['portable'].endswith('Portable')
          and corr['email'].endswith('Mail') and corr['codePostal'].endswith('CP'), 'colonnes reconnues : Prestataires, Objet/et Identifiant, Tél., Portable, Mail, CP')
    capture('l9_12_import_prestataires.png', '#imp-etape-2')
    page.click('#imp-verifier'); fin()
    stats = page.eval_on_selector_all('#imp-stats .kpi-value', 'e => e.map(x => x.textContent)')
    verif(stats[:1] == ['5'] and stats[3] == '0', '5 lignes lues, aucune rejetée (' + '/'.join(stats) + ')')
    page.check('input[name="imp-mode"][value="remplacer"]'); fin()
    page.click('#imp-importer'); oui(); page.wait_for_timeout(150); oui(); fin()
    pres = {x['raisonSociale']: x for x in T()['Prestataires']}
    verif(sorted(pres) == ['ASSURANCE EXEMPLE', 'AUTOCARS EXEMPLE', 'Autre', 'CAMPINGS EXEMPLE', 'ENCRES EXEMPLE', 'TRAITEUR EXEMPLE'], 'prestataires fictifs remplacés par ceux du fichier (+ « Autre »)')
    verif(pres['ENCRES EXEMPLE']['siteWeb'] == 'https://www.encres.example' and pres['ASSURANCE EXEMPLE']['ville'] == 'Niort Cedex 9' and pres['TRAITEUR EXEMPLE']['portable'] == '0600000005' or pres['TRAITEUR EXEMPLE']['portable'] == '06 00 00 00 05',
          'site web, cedex, portable bien rangés')
    verif(page.evaluate('APP.d.prestatairesReels && APP.d.prestatairesReels.nb') == 5 and 'Prestataires réels' in page.inner_text('#adm-info-reels'), 'Administration : « Prestataires réels … conservés par la réinitialisation »')
    aller('prestataires')
    liste = page.inner_text('#liste-prestataires')
    verif('OBJET' in liste.upper() and 'Location Mobil Home' in liste and 'AUTOCARS EXEMPLE' in liste, 'liste des prestataires : colonne « Objet »')
    capture('l9_13_liste_prestataires.png', '#liste-prestataires')

    print('\n10. Paramètres')
    aller('administration')
    verif(page.locator('[data-champ="JOURS_POINT_PAIEMENTS"]').count() == 1 and page.input_value('[data-champ="JOURS_POINT_PAIEMENTS"]') == '10', 'paramètre « Point des paiements : 10 jours avant l\'activité »')

    print('\n11. Téléphone (390 px)')
    tel = nav.new_page(viewport={'width': 390, 'height': 844})
    tel.route('**/cdnjs.cloudflare.com/**', route)
    tel.goto(PAGE); tel.wait_for_selector('#chargement', state='hidden', timeout=15000); tel.wait_for_timeout(600)
    tel.click('.menu-mobile') if tel.locator('.menu-mobile').count() else None
    tel.evaluate("allerA('chantier-3')"); tel.wait_for_timeout(400)
    largeur = tel.evaluate('document.documentElement.scrollWidth')
    verif(largeur <= 392, f'pas de défilement horizontal sur téléphone ({largeur} px)')
    tel.close()

    verif(not erreurs, 'aucune erreur JavaScript' + (' : ' + ' | '.join(erreurs[:3]) if erreurs else ''))
    nav.close()

print(f'\n{ok} vérification(s) réussie(s), {ko} échec(s).')
sys.exit(1 if ko else 0)
