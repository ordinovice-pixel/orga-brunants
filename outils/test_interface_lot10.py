#!/usr/bin/env python3
"""
test_interface_lot10.py — Lot 10 (réunion du 09/12/2026), dans le navigateur (aperçu local, données fictives) :
synthèse de la diffusion des plaquettes (✎ lié aux envois programmés, Drive, Facebook, commentaire, ⚠️ même semaine),
exports Excel et PDF sur les listes, champs « Réponse souhaitée » et « Image dans le mail », boutons de la fiche
d'inscription, recettes prévues et « Solde en cours », mobil-home en couple, cotisation offerte, aide du justificatif.
Usage : python3 outils/test_interface_lot10.py <dossier_npm> [dossier_captures]
"""
import io
import pathlib
import sys
from playwright.sync_api import sync_playwright
from openpyxl import load_workbook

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
appels_cdn = []


def verif(cond, libelle):
    global ok, ko
    if cond:
        ok += 1; print('  ✔', libelle)
    else:
        ko += 1; print('  ✘', libelle)


def route(r):
    u = r.request.url
    appels_cdn.append(u)
    r.fulfill(status=200, content_type='application/javascript', body=XL if 'xlsx' in u else (CJ if 'Chart.js' in u else DL))


def net(s):
    return ' '.join((s or '').replace(' ', ' ').replace('\xa0', ' ').split())


def euros(s):
    s = net(s).replace('€', '').replace(' ', '').replace('−', '-').replace(',', '.')
    return float(s) if s not in ('', '-') else 0.0


with sync_playwright() as p:
    nav = p.chromium.launch()
    contexte = nav.new_context(viewport={'width': 1440, 'height': 900}, accept_downloads=True)
    page = contexte.new_page()
    page.on('pageerror', lambda e: erreurs.append(str(e)))
    page.on('console', lambda m: erreurs.append(m.text) if m.type == 'error' else None)
    popups = []
    contexte.on('page', lambda pg: popups.append(pg))
    page.route('**/cdnjs.cloudflare.com/**', route)
    page.goto(PAGE)
    page.wait_for_selector('#chargement', state='hidden', timeout=15000)
    page.wait_for_timeout(700)

    def fin():
        page.wait_for_selector('#chargement', state='hidden', timeout=20000)
        page.wait_for_timeout(300)

    def notif():
        n = page.locator('#notifications .notification')
        return net(n.nth(n.count() - 1).inner_text()) if n.count() else ''

    def T():
        return page.evaluate('APP.d.tables')

    def capture(nom, sel):
        try:
            el = page.locator(sel).first
            el.scroll_into_view_if_needed(timeout=3000)
            el.screenshot(path=str(CAPTURES / nom), timeout=8000, animations='disabled')
        except Exception as e:
            print('    (capture ' + nom + ' non prise : ' + str(e).split('\n')[0][:80] + ')')

    def fermer_popups():
        for pg in popups:
            try:
                pg.close()
            except Exception:
                pass
        popups.clear()

    auj = page.evaluate('APP.d.aujourdhui')
    an = int(auj[:4])

    print('\n1. Activités : nouveaux champs et boutons de la fiche d\'inscription')
    page.click('.nav-item[data-section="chantier-3"]'); page.wait_for_timeout(500)
    fa = '#form-activite '
    verif(page.locator(fa + '[data-champ="reponseAvant"]').count() == 1 and page.locator(fa + '[data-champ="imageMail"]').count() == 1, 'formulaire : « Réponse souhaitée avant le » et « Image dans le corps du mail »')
    verif(page.locator('#act-img-choisir').count() == 1 and 'JPG ou PNG' in page.text_content('#act-img-bloc'), 'bouton « Choisir sur le PC » pour l\'image (JPG ou PNG)')
    verif('avec l\'annonce' in page.inner_text('#form-activite'), 'case « Envoyer la fiche d\'inscription à l\'organisateur (avec l\'annonce) »')
    verif(page.locator('#act-fiche-envoyer').count() == 1 and 'état à jour' in page.inner_text('#act-fiche-envoyer'), 'bouton « Envoyer l\'état à jour à l\'organisateur »')

    print('\n2. Synthèse de la diffusion des plaquettes')
    acts = page.evaluate('actActivitesAnnee(APP.annee).map(a => a.id)')
    lignes = page.locator('#liste-diffusion tbody tr')
    verif(lignes.count() == len(acts) and len(acts) > 5, f'une ligne par activité de l\'année ({len(acts)})')
    titres = page.eval_on_selector_all('#liste-diffusion thead tr:first-child th', 'e => e.map(x => x.childNodes[0].textContent.trim())')
    verif(titres[:9] == ['Activité', 'Date de l\'événement', 'Réponse avant le', 'Envoi', 'Relance', 'MAJ Drive', 'Facebook', 'Terminé', 'Commentaires'], 'colonnes du tableau de Patrice : ' + ' | '.join(titres[:9]))
    dates = page.evaluate('APP.listes.diffusion.affichees.map(a => a.dateDebut)')
    verif(dates == sorted(dates), 'triée par date de l\'événement')
    # deux activités de fin d'année, pas encore annoncées (données de test)
    jour = page.evaluate(f"(() => {{ const d = ajouterJoursClient(APP.d.aujourdhui, 10); return d.slice(0, 4) === String(APP.annee) ? d : APP.annee + '-12-30'; }})()")
    for nom in ('Sortie de test diffusion', 'Autre sortie de test'):
        page.evaluate(f"""appelServeur('enregistrerActivite', [{{ nom: '{nom}', categorie: '2. Sorties et spectacles', dateDebut: '{jour}', statut: 'En préparation', notification: false, nbEcheances: '1', dateRelance: '' }}])""")
        fin()
    cible = page.evaluate("T('Activites').find(a => a.nom === 'Sortie de test diffusion').id")
    acts = page.evaluate('actActivitesAnnee(APP.annee).map(a => a.id)')
    nom_cible = page.evaluate(f"parId('Activites', '{cible}').nom")
    debut = page.evaluate(f"parId('Activites', '{cible}').dateDebut")
    envoi = page.evaluate(f"ajouterJoursClient(APP.d.aujourdhui, 2)")
    relance = page.evaluate(f"ajouterJoursClient(APP.d.aujourdhui, 9)")
    page.fill('#liste-diffusion .liste-recherche', nom_cible); page.wait_for_timeout(150)
    page.click('#liste-diffusion button[data-action="modifier"]')
    page.wait_for_selector('.modale')
    verif('Diffusion — ' + nom_cible in page.inner_text('.modale-titre'), '✎ ouvre la fenêtre de la ligne : ' + page.inner_text('.modale-titre'))
    page.fill('.modale [data-champ="reponseAvant"]', 'immédiate')
    page.fill('.modale [data-champ="dateEnvoi"]', envoi)
    if relance < debut:
        page.fill('.modale [data-champ="dateRelance"]', relance)
    page.check('.modale [data-champ="diffDrive"]')
    page.fill('.modale [data-champ="diffCommentaire"]', 'Option car 50 places')
    capture('l10_02_diffusion_modale.png', '.modale')
    page.click('.modale [data-r="oui"]')
    fin()
    a = page.evaluate(f"parId('Activites', '{cible}')")
    verif(a['dateEnvoi'] == envoi and a['notification'] is True and a['diffDrive'] is True and a['diffCommentaire'] == 'Option car 50 places' and a['reponseAvant'] == 'immédiate',
          'enregistré : envoi programmé (notification activée), Drive coché, commentaire, réponse « immédiate »')
    ligne = net(page.inner_text('#liste-diffusion tbody tr.ligne-surlignee')) if page.locator('#liste-diffusion tbody tr.ligne-surlignee').count() else net(page.inner_text('#liste-diffusion tbody'))
    verif('prévu le' in ligne and 'Option car 50 places' in ligne and 'immédiate' in ligne, 'la ligne montre « prévu le … », la réponse et le commentaire')
    verif(page.inner_text('#diff-maj').strip() == 'Mise à jour du ' + page.evaluate(f"fmtDate('{auj}')"), 'en-tête : « ' + page.inner_text('#diff-maj') + ' »')
    # date passée refusée dans la fenêtre
    page.click('#liste-diffusion button[data-action="modifier"]')
    page.wait_for_selector('.modale')
    page.fill('.modale [data-champ="dateEnvoi"]', page.evaluate("ajouterJoursClient(APP.d.aujourdhui, -3)"))
    page.click('.modale [data-r="oui"]'); page.wait_for_timeout(200)
    verif('autre moyen' in page.inner_text('.modale .form-erreurs'), 'date d\'envoi passée : « renseignez plutôt envoyée par un autre moyen »')
    page.click('.modale [data-r="non"]'); page.wait_for_timeout(200)
    page.fill('#liste-diffusion .liste-recherche', ''); page.wait_for_timeout(150)
    # ⚠️ deux plaquettes la même semaine
    autre = page.evaluate("T('Activites').find(a => a.nom === 'Autre sortie de test').id")
    if autre:
        page.evaluate(f"appelServeur('majDiffusion', ['{autre}', {{ dateEnvoi: '{envoi}' }}])")
        fin()
        badges = page.locator('#liste-diffusion tbody .badge', has_text='même semaine').count()
        verif(badges >= 2, f'⚠️ « même semaine » sur les deux plaquettes envoyées la même semaine ({badges})')
    else:
        verif(False, 'jeu fictif : une seconde activité à venir sans annonce')
    capture('l10_01_diffusion.png', '#panneau-diffusion')

    print('\n3. Exports Excel et PDF')
    with page.expect_download() as dl:
        page.click('#liste-diffusion .liste-export-xlsx')
    fichier = dl.value
    verif(fichier.suggested_filename.startswith('diffusion_plaquettes_') and fichier.suggested_filename.endswith('.xlsx'), 'Excel : ' + fichier.suggested_filename)
    verif(any('xlsx/0.18.5/xlsx.full.min.js' in u for u in appels_cdn), 'SheetJS chargé à la demande depuis cdnjs')
    wb = load_workbook(io.BytesIO(pathlib.Path(fichier.path()).read_bytes()))
    ws = wb.active
    lignes_xl = list(ws.iter_rows(values_only=True))
    verif(str(lignes_xl[0][0]).startswith('Diffusion des plaquettes d\'activité ' + str(an)) and 'Mise à jour du' in str(lignes_xl[1][0]), 'titre et « Mise à jour du … » en tête du fichier')
    verif(list(lignes_xl[3][:9]) == titres[:9] and len(lignes_xl) - 4 == len(acts), f'en-têtes et {len(acts)} lignes')
    xl_cible = next(l for l in lignes_xl[4:] if l[0] == nom_cible)
    verif(xl_cible[5] == 'Oui' and xl_cible[8] == 'Option car 50 places' and hasattr(xl_cible[1], 'year'), 'contenu : Drive « Oui », commentaire, date de l\'événement en vraie date Excel')
    page.click('#liste-diffusion .liste-export-pdf'); page.wait_for_timeout(600)
    html = page.evaluate('APP.dernierExportPdf') or ''
    verif('Diffusion des plaquettes d' in html and 'MAJ Drive' in html and 'Option car 50 places' in html and 'landscape' in html, 'PDF / imprimer : page prête (titre, colonnes, A4 paysage)')
    verif(len(popups) == 1, 'la page s\'ouvre dans un nouvel onglet pour l\'impression')
    fermer_popups()
    # sur les autres listes : adhérents (Excel demandé au CR)
    page.click('.nav-item[data-section="chantier-1"]'); page.wait_for_timeout(500)
    verif(page.locator('#liste-adherents .liste-export-xlsx').count() == 1 and page.locator('#liste-adherents .liste-export-pdf').count() == 1, 'Adhérents : boutons CSV, Excel, PDF / imprimer')
    nb_adh = int(page.inner_text('#liste-adherents .liste-compteur strong'))
    with page.expect_download() as dl:
        page.click('#liste-adherents .liste-export-xlsx')
    wsa = load_workbook(io.BytesIO(pathlib.Path(dl.value.path()).read_bytes())).active
    rows = list(wsa.iter_rows(values_only=True))
    verif(rows[0][0] == 'Liste des adhérents' and len(rows) - 4 == nb_adh, f'Excel des adhérents : {nb_adh} lignes (la liste filtrée), titre « Liste des adhérents »')
    nb_listes = page.evaluate("document.querySelectorAll('.liste-export-xlsx').length")
    verif(nb_listes == page.evaluate("document.querySelectorAll('.liste-export').length") and nb_listes >= 12, f'Excel et PDF sur toutes les listes ({nb_listes})')
    capture('l10_03_exports.png', '#liste-adherents .liste-barre')

    print('\n4. Cotisation offerte cette année')
    f = '#form-adherent '
    page.check('#adh-reg-offerte')
    verif(not page.is_checked('#adh-reg-coche') and 'offerte' in page.inner_text('#adh-reg-aide') and str(an + 1) in page.inner_text('#adh-reg-aide'), 'case « offerte » : « réglée » décochée, aide « à régler en ' + str(an + 1) + ' »')
    page.check('#adh-reg-coche')
    verif(not page.is_checked('#adh-reg-offerte'), 'l\'une ou l\'autre : cocher « réglée » décoche « offerte »')
    page.check('#adh-reg-offerte')
    page.select_option(f + '[data-champ="civilite"]', 'M.'); page.dispatch_event(f + '[data-champ="civilite"]', 'change')
    page.fill(f + '[data-champ="nom"]', 'Decembre'); page.fill(f + '[data-champ="prenom"]', 'Paul')
    page.fill(f + '[data-champ="codePostal"]', '91160'); page.fill(f + '[data-champ="ville"]', 'Saulx-les-Chartreux')
    capture('l10_04_offerte.png', '#adh-bloc-reglement')
    nb_rec = len(T()['Recettes'])
    page.click('#adh-enregistrer'); fin()
    paul = next((x for x in T()['Adherents'] if x['nom'] == 'DECEMBRE' or x['nom'] == 'Decembre'), None)
    verif(paul and paul.get('cotisationOfferte') == an and len(T()['Recettes']) == nb_rec, 'fiche créée, cotisation ' + str(an) + ' offerte, aucune recette')
    statut = page.evaluate(f"cotisationsAnnee({an}).lignes.find(l => l.a.id === '{paul['id'] if paul else ''}')")
    verif(statut and statut['offerte'] and statut['exonere'], 'renouvellement ' + str(an) + ' : « Offerte » (ni réglée, ni à régler)')

    print('\n5. Budget & Compta : recettes prévues, solde en cours, justificatif')
    page.click('.nav-item[data-section="chantier-2"]'); page.wait_for_timeout(600)
    rec = page.evaluate('CALC.somme(CALC.recettesAnnee(APP.annee))')
    dep = page.evaluate('CALC.somme(CALC.depensesAnnee(APP.annee))')
    verif(abs(euros(page.inner_text('#bud-kpi-encours')) - round(rec - dep)) <= 1, f"Solde en cours = recettes − dépenses : {net(page.inner_text('#bud-kpi-encours'))}")
    verif('recettes' in page.inner_text('#bud-kpi-encours-detail'), 'détail : ' + net(page.inner_text('#bud-kpi-encours-detail')))
    lignes_r = page.locator('#bud-suivi-recettes tr')
    verif(lignes_r.count() >= 9 and 'second solde' in page.inner_text('#bud-suivi-recettes').lower(), f'tableau « Recettes prévues et réalisées » : {lignes_r.count() - 1} catégories + total (second solde)')
    sr = page.evaluate('CALC.suiviRecettes(APP.annee).total')
    verif(abs(sr['ecart'] - (sr['realise'] - sr['prevu'])) < 0.01 and ('Second solde' in page.inner_text('#bud-solde-recettes') or 'non saisies' in page.inner_text('#bud-solde-recettes')), 'second solde = réalisé − prévu : ' + page.inner_text('#bud-solde-recettes'))
    capture('l10_05_recettes_prevues.png', '#panneau-suivi-recettes')
    champs_r = page.eval_on_selector_all('#bud-form-recettes [data-budget-recette]', 'e => e.map(x => x.getAttribute("data-budget-recette"))')
    verif('1. Séjours et villégiatures' in champs_r and '8. Subvention et Adhésions' in champs_r, f'saisie des recettes prévues pour toutes les catégories de recettes ({len(champs_r)})')
    page.fill('#bud-form-recettes [data-budget-recette="2. Sorties et spectacles"]', '7777')
    page.dispatch_event('#bud-form-recettes [data-budget-recette="2. Sorties et spectacles"]', 'input')
    page.click('#bud-enregistrer'); fin()
    b = [x for x in T()['Budgets'] if x['annee'] == an and x['categorie'] == '2. Sorties et spectacles']
    verif(any(x.get('sens') == 'Recettes' and x['montant'] == 7777 for x in b) and any(x.get('sens') != 'Recettes' for x in b), 'recettes prévues enregistrées à part du budget des dépenses')
    verif(page.evaluate("CALC.suiviRecettes(APP.annee).lignes.find(l => l.categorie === '2. Sorties et spectacles').prevu") == 7777, 'le suivi des recettes se met à jour')
    capture('l10_06_saisie_recettes.png', '#panneau-budgets')
    page.click('#rec-nouvelle') if page.locator('#rec-nouvelle').count() else None
    page.wait_for_timeout(200)
    verif('Copier le lien' in page.inner_text('#form-recette .lien-justif-form'), 'justificatif : aide « Partager → Copier le lien »')

    print('\n6. Mobil-home : couple de titulaires')
    page.click('.nav-item[data-section="chantier-3"]'); page.wait_for_timeout(500)
    couple = page.evaluate("""(() => {
      const loue = new Set(T('MobilHome').filter(m => Number(m.annee) === APP.annee).flatMap(m => [m.adherentId, m.conjointId]));
      const a = T('Adherents').find(x => x.type === 'Titulaire' && !CALC.estArchive(x) && !loue.has(x.id) && actConjoint(x) && actConjoint(x).type === 'Titulaire' && !loue.has(actConjoint(x).id) && x.dateInscription < APP.annee + '-01-01');
      return a ? { id: a.id, nom: a.nom, prenom: a.prenom, conj: actConjoint(a).prenom } : null; })()""")
    fm = '#form-mobilhome '
    if couple:
        page.click('#mh-nouvelle'); page.wait_for_timeout(200)
        page.fill('#mh-adherent-saisie', f"{couple['nom']} {couple['prenom']} — {couple['id']}")
        page.dispatch_event('#mh-adherent-saisie', 'change')
        page.select_option(fm + '[data-champ="campingId"]', index=1)
        page.fill(fm + '[data-champ="semaine"]', f'{an}-07-11')
        page.fill(fm + '[data-champ="coutLocation"]', '350')
        page.dispatch_event(fm + '[data-champ="coutLocation"]', 'change')
        verif(page.is_enabled('#mh-conjoint-case') and couple['conj'] in page.inner_text('#mh-conjoint-libelle'), 'case « ' + net(page.inner_text('#mh-conjoint-libelle')) + ' »')
        page.check('#mh-conjoint-case'); page.wait_for_timeout(150)
        info = net(page.inner_text('#mh-info-aide'))
        verif('120' in info and couple['conj'] in info, 'aide prévue pour le couple : « ' + info[:90] + '… »')
        capture('l10_07_mobilhome_couple.png', '#panneau-mobilhome')
        page.click('#mh-enregistrer'); fin()
        m = page.evaluate(f"T('MobilHome').filter(m => m.adherentId === '{couple['id']}').pop()")
        verif(m and m['aideAsso'] == 120 and m['aideConjoint'] == 60 and m['conjointId'], 'location enregistrée : 120 € dont 60 € pour le conjoint')
        verif(couple['conj'] in net(page.inner_text('#liste-mobilhome tbody')), 'liste : « titulaire + conjoint »')
    else:
        verif(False, 'jeu fictif : un couple de titulaires sans location')

    verif(not [e for e in erreurs if 'favicon' not in e], 'aucune erreur JavaScript' + (' : ' + ' | '.join(erreurs[:3]) if erreurs else ''))
    nav.close()

print(f'\n{ok} vérification(s) réussie(s), {ko} échec(s).')
sys.exit(1 if ko else 0)
