#!/usr/bin/env python3
"""
test_interface_lot9d.py — demandes du 08/12/2026, dans le navigateur (aperçu local, données fictives) :
règlement de la cotisation saisi avec une nouvelle fiche (mode en liste, Virement par défaut), renouvellement groupé
des adhésions, indicateur « Cotisations réglées », rappel par mail, alerte du tableau de bord après la date limite.
Usage : python3 outils/test_interface_lot9d.py <dossier_npm> [dossier_captures]
"""
import pathlib
import sys
from playwright.sync_api import sync_playwright

RACINE = pathlib.Path(__file__).resolve().parent.parent
PAGE = (RACINE / 'Apercu_local_Brunants.html').as_uri()
NPM = pathlib.Path(sys.argv[1])
CAPTURES = pathlib.Path(sys.argv[2]) if len(sys.argv) > 2 else RACINE / 'captures'
CAPTURES.mkdir(parents=True, exist_ok=True)
CJ = (NPM / 'cj/package/dist/chart.umd.js').read_text()
DL = (NPM / 'dl/package/dist/chartjs-plugin-datalabels.min.js').read_text()
ok = ko = 0
erreurs = []


def verif(cond, libelle):
    global ok, ko
    if cond:
        ok += 1; print('  ✔', libelle)
    else:
        ko += 1; print('  ✘', libelle)


def route(r):
    r.fulfill(status=200, content_type='application/javascript', body=CJ if 'Chart.js' in r.request.url else DL)


def net(s):
    return ' '.join((s or '').replace(' ', ' ').replace('\xa0', ' ').split())


with sync_playwright() as p:
    nav = p.chromium.launch()
    page = nav.new_page(viewport={'width': 1440, 'height': 900})
    page.on('pageerror', lambda e: erreurs.append(str(e)))
    page.on('console', lambda m: erreurs.append(m.text) if m.type == 'error' else None)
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

    def capture(nom, sel):
        try:
            el = page.locator(sel).first
            el.scroll_into_view_if_needed(timeout=3000)
            el.screenshot(path=str(CAPTURES / nom), timeout=8000, animations='disabled')
        except Exception as e:
            print('    (capture ' + nom + ' non prise : ' + str(e).split('\n')[0][:80] + ')')

    auj = page.evaluate('APP.d.aujourdhui')
    an = int(auj[:4])
    page.click('.nav-item[data-section="chantier-1"]'); page.wait_for_timeout(400)
    f = '#form-adherent '

    print('\n1. Bloc « Cotisation réglée » d\'une nouvelle fiche')
    verif(page.is_visible('#adh-bloc-reglement') and page.is_checked('#adh-reg-coche'), 'nouvelle fiche : bloc visible, case cochée par défaut')
    modes = page.evaluate("Array.from(document.querySelectorAll('#adh-reg-mode option')).map(o => o.text)")
    verif(page.input_value('#adh-reg-mode') == 'Virement' and 'Chèque' in modes and 'Espèces' in modes, 'mode de paiement en liste, « Virement » sélectionné (' + ', '.join(modes) + ')')
    verif(page.input_value('#adh-reg-date') == auj and page.input_value('#adh-reg-annee') == str(an), 'date du jour et année ' + str(an) + ' proposées')
    verif('15' in net(page.inner_text('#adh-reg-aide')) and '8.2' in page.inner_text('#adh-reg-aide'), 'aide : « une recette de 15 € … 8.2 Adhésion »')
    page.fill(f + '[data-champ="cotisation"]', '25'); page.dispatch_event(f + '[data-champ="cotisation"]', 'input')
    verif('25' in net(page.inner_text('#adh-reg-aide')), 'le montant de l\'aide suit la cotisation saisie (25 €)')
    page.select_option(f + '[data-champ="civilite"]', 'Mme'); page.dispatch_event(f + '[data-champ="civilite"]', 'change')
    page.fill(f + '[data-champ="nom"]', 'Reglante'); page.fill(f + '[data-champ="prenom"]', 'Rose')
    page.fill(f + '[data-champ="codePostal"]', '91160'); page.fill(f + '[data-champ="ville"]', 'Saulx-les-Chartreux')
    page.select_option('#adh-reg-mode', 'Chèque')
    capture('lot9d-reglement.png', '#adh-bloc-reglement')
    nb_rec = page.evaluate('APP.d.tables.Recettes.length')
    page.click('#adh-enregistrer'); fin()
    m = notif()
    rose = page.evaluate("APP.d.tables.Adherents.find(a => a.prenom === 'Rose' && a.nom === 'RELGANTE' || a.prenom === 'Rose')")
    recs = page.evaluate("id => APP.d.tables.Recettes.filter(r => r.adherentId === id)", rose['id'])
    verif(len(recs) == 1 and page.evaluate('APP.d.tables.Recettes.length') == nb_rec + 1, 'fiche et recette créées ensemble (« ' + m[:110] + ' »)')
    r = recs[0] if recs else {}
    verif(r.get('montant') == 25 and r.get('modePaiement') == 'Chèque' and str(r.get('sousCategorie', '')).startswith('8.2') and r.get('anneeCotisation') == an,
          'recette : 25 €, Chèque, 8.2 Adhésion, cotisation ' + str(an))
    verif(page.is_visible('#adh-bloc-reglement') and page.input_value('#adh-reg-mode') == 'Virement', 'formulaire remis à zéro : bloc prêt pour la fiche suivante, Virement')
    page.evaluate("id => adhModifier(parId('Adherents', id))", rose['id']); page.wait_for_timeout(300)
    verif(not page.is_visible('#adh-bloc-reglement'), 'modification d\'une fiche existante : pas de bloc de règlement')
    page.click('#adh-annuler'); page.wait_for_timeout(200)
    page.uncheck('#adh-reg-coche'); page.dispatch_event('#adh-reg-coche', 'change')
    verif(not page.is_visible('#adh-reg-champs') and 'Renouvellement' in page.inner_text('#adh-reg-aide'), 'case décochée : champs masqués, renvoi vers le renouvellement')
    page.select_option(f + '[data-champ="civilite"]', 'M.'); page.dispatch_event(f + '[data-champ="civilite"]', 'change')
    page.fill(f + '[data-champ="nom"]', 'Plustard'); page.fill(f + '[data-champ="prenom"]', 'Paul')
    page.click('#adh-enregistrer'); fin()
    paul = page.evaluate("APP.d.tables.Adherents.find(a => a.prenom === 'Paul' && a.nom === 'PLUSTARD')")
    verif(paul and not page.evaluate("id => APP.d.tables.Recettes.some(r => r.adherentId === id)", paul['id']), 'case décochée : fiche créée sans recette')

    print('\n2. Indicateur « Cotisations réglées »')
    kpi = net(page.inner_text('#adh-kpi-cotis'))
    co = page.evaluate(f'cotisationsAnnee({an})')
    verif(kpi == f"{co['reglees']} / {co['reglees'] + co['aRegler']}" and co['reglees'] >= 1, f'indicateur {kpi} (réglées / à régler)')
    verif('encaissés' in page.inner_text('#adh-kpi-cotis-detail'), 'détail : montant encaissé et nombre à régler')

    print('\n3. Renouvellement groupé')
    page.select_option('#ren-annee', str(an + 1)); page.dispatch_event('#ren-annee', 'change'); page.wait_for_timeout(300)
    lignes = page.locator('#ren-tbody tr').count()
    co1 = page.evaluate(f'cotisationsAnnee({an + 1})')
    verif(lignes == co1['aRegler'] and co1['reglees'] == 0, f'année {an + 1} : {lignes} personnes à régler, aucune réglée')
    verif(page.is_hidden('#ren-barre'), 'barre masquée tant que rien n\'est coché')
    page.fill('#ren-recherche', 'Reglante'); page.wait_for_timeout(250)
    page.locator('#ren-tbody input[data-ren]').first.check(); page.wait_for_timeout(200)
    verif(page.is_visible('#ren-barre') and '1 adhérent(s) coché(s)' in net(page.inner_text('#ren-barre-texte')) and '25' in net(page.inner_text('#ren-barre-texte')),
          'une case cochée : barre « 1 adhérent(s) coché(s) … total 25 € »')
    verif(page.input_value('#ren-mode') == 'Virement' and page.input_value('#ren-date') == auj, 'barre : date du jour, mode Virement par défaut')
    page.fill('#ren-recherche', ''); page.wait_for_timeout(200)
    # un couple : le bouton « + conjoint »
    couple = page.evaluate("""() => { const l = cotisationsAnnee(%d).lignes; for (const x of l) { const c = actConjoint(x.a);
        if (c && !x.recette && !x.exonere && l.some(y => y.a.id === c.id && !y.recette && !y.exonere) && x.a.nom !== 'RELGANTE') return [x.a.id, c.id, x.a.nom]; } return null; }""" % (an + 1))
    if couple:
        page.fill('#ren-recherche', couple[2]); page.wait_for_timeout(250)
        page.locator(f'#ren-tbody input[data-ren="{couple[0]}"]').check(); page.wait_for_timeout(200)
        btn = page.locator(f'#ren-tbody [data-ren-conjoint="{couple[1]}"]')
        verif(btn.count() == 1, 'case d\'une personne en couple : bouton « + conjoint » proposé')
        btn.click(); page.wait_for_timeout(200)
        verif(page.evaluate('ADH.ren.ids.length') == 3, 'clic : le conjoint est coché aussi (3 personnes cochées)')
        page.fill('#ren-recherche', ''); page.wait_for_timeout(200)
    page.select_option('#ren-type', 'Sympathisant'); page.dispatch_event('#ren-type', 'change'); page.wait_for_timeout(250)
    nb_sym = page.locator('#ren-tbody input[data-ren]').count()
    page.click('#ren-tout'); page.wait_for_timeout(250)
    n_coches = page.evaluate('ADH.ren.ids.length')
    deja = 3 if couple else 1
    verif(n_coches >= nb_sym and n_coches <= nb_sym + deja,
          f'« Cocher les personnes affichées » : les {nb_sym} sympathisants à régler cochés en plus ({n_coches} au total)')
    page.select_option('#ren-type', ''); page.dispatch_event('#ren-type', 'change'); page.wait_for_timeout(200)
    capture('lot9d-renouvellement.png', '#panneau-renouvellement')
    attendu = page.evaluate("ids => ids.reduce((s, id) => s + Number(parId('Adherents', id).cotisation || 0), 0)", page.evaluate('ADH.ren.ids'))
    nb_rec = page.evaluate('APP.d.tables.Recettes.length')
    page.click('#ren-enregistrer'); fin()
    m = notif()
    nouvelles = page.evaluate(f"APP.d.tables.Recettes.filter(r => r.anneeCotisation === {an + 1})")
    verif(len(nouvelles) == n_coches and page.evaluate('APP.d.tables.Recettes.length') == nb_rec + n_coches, f'{n_coches} recettes créées en une fois (« {m[:90]} »)')
    verif(abs(sum(x['montant'] for x in nouvelles) - attendu) < 0.01 and all(x['modePaiement'] == 'Virement' for x in nouvelles), f'total {attendu} € = cotisations des fiches, mode Virement')
    verif(page.evaluate('ADH.ren.ids.length') == 0 and page.is_hidden('#ren-barre'), 'après l\'enregistrement : plus rien de coché, barre masquée')
    page.select_option('#ren-filtre', 'reglee'); page.dispatch_event('#ren-filtre', 'change'); page.wait_for_timeout(250)
    verif(page.locator('#ren-tbody tr').count() == n_coches and 'Réglée' in page.inner_text('#ren-tbody'), 'filtre « Réglées » : les personnes renouvelées, marquées ✅ avec date, mode et n° de recette')
    page.select_option('#ren-filtre', 'aregler'); page.dispatch_event('#ren-filtre', 'change'); page.wait_for_timeout(200)
    verif(page.locator('#ren-tbody tr').count() == co1['aRegler'] - n_coches, 'filtre « À régler » : il reste ' + str(co1['aRegler'] - n_coches) + ' personne(s)')
    page.locator('#ren-tbody input[data-ren]').first.check(); page.wait_for_timeout(150)
    page.fill('#ren-date', str(an + 1) + '-01-15')
    page.click('#ren-enregistrer'); page.wait_for_timeout(300)
    verif('futur' in notif(), 'date de règlement dans le futur refusée')
    page.fill('#ren-date', auj); page.click('#ren-annuler')

    print('\n4. Rappel par mail')
    m0 = page.evaluate('FauxGAS.mails.length')
    page.click('#ren-rappel'); page.wait_for_timeout(300)
    intro = net(page.inner_text('.modale'))
    verif('copie cachée' in intro and page.input_value('.modale [data-champ="sujet"]') == f'Cotisation {an + 1} aux Brunants', 'fenêtre de rappel : nombre de destinataires, objet proposé')
    verif('pas encore réglée' in page.input_value('.modale [data-champ="texte"]'), 'texte proposé, modifiable avant l\'envoi')
    capture('lot9d-rappel.png', '.modale')
    page.click('.modale [data-r="oui"]'); fin()
    mails = page.evaluate('FauxGAS.mails')[m0:]
    verif(len(mails) == 1 and 'Cotisation' in mails[0]['subject'] and 'Rappel' in notif(), 'rappel envoyé (mode entraînement : un seul message, vers l\'adresse de test)')

    print('\n5. Tableau de bord : alerte après la date limite')
    page.evaluate("APP.d.parametres.COTISATION_DATE_LIMITE = '01/01'; APP._cache = {}")
    page.click('.nav-item[data-section="dashboard"]'); page.wait_for_timeout(500)
    al = net(page.inner_text('#tdb-alertes'))
    verif(f'cotisation(s) {an} non réglée(s)' in al, 'date limite dépassée : alerte « … cotisation(s) ' + str(an) + ' non réglée(s) après le 01/01/' + str(an) + ' »')
    page.locator('#tdb-alertes .alert-item').filter(has_text='non réglée').locator('[data-alerte]').first.click(); page.wait_for_timeout(500)
    verif(page.evaluate("APP.rubrique") == 'chantier-1' and page.input_value('#ren-filtre') == 'aregler', '« Voir » : rubrique Adhérents, panneau de renouvellement filtré sur « À régler »')
    page.evaluate("APP.d.parametres.COTISATION_DATE_LIMITE = '31/12'; APP._cache = {}")
    page.click('.nav-item[data-section="dashboard"]'); page.wait_for_timeout(300)
    page.evaluate('tdbRendreAlertes()'); page.wait_for_timeout(200)
    al2 = net(page.inner_text('#tdb-alertes'))
    verif(f'cotisation(s) {an} non réglée(s)' not in al2 or auj[5:] == '12-31', 'avant la date limite : pas d\'alerte' + ('' if f'cotisation(s) {an} non réglée(s)' not in al2 else ' — ' + al2[:200]))

    print('\n6. Téléphone')
    page.set_viewport_size({'width': 390, 'height': 844})
    page.click('.nav-item[data-section="chantier-1"]') if page.is_visible('.nav-item[data-section="chantier-1"]') else page.evaluate("allerA('chantier-1')")
    page.wait_for_timeout(400)
    larg = page.evaluate("document.getElementById('panneau-renouvellement').scrollWidth <= document.getElementById('panneau-renouvellement').clientWidth + 2")
    verif(larg, 'panneau de renouvellement sans débordement horizontal sur téléphone')

    verif(not erreurs, 'aucune erreur JavaScript' + (' : ' + ' | '.join(erreurs[:3]) if erreurs else ''))
    nav.close()

print(f'\n{ok} vérification(s) réussie(s), {ko} échec(s).')
sys.exit(1 if ko else 0)
