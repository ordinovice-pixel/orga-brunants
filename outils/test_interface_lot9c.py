#!/usr/bin/env python3
"""
test_interface_lot9c.py — demandes du 05/12/2026, dans le navigateur (aperçu local, données fictives) :
coût budgété automatique (budget global ÷ places), libellés « montant à saisir » / « automatique », sommes globales
(inscrits et prévu), alignement du formulaire d'inscription, saisie groupée des paiements de plusieurs inscrits,
indicateur « payé par les adhérents · dépenses », indicateur des sommes réglées l'année précédente.
Usage : python3 outils/test_interface_lot9c.py <dossier_npm> [dossier_captures]
"""
import datetime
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


def iso(jours):
    return (datetime.date.today() + datetime.timedelta(days=jours)).isoformat()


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
        page.wait_for_timeout(250)

    def T():
        return page.evaluate('APP.d.tables')

    def txt_(s):
        return s.replace('\u202f', ' ').replace('\xa0', ' ')

    def notif():
        n = page.locator('#notifications .notification')
        return n.nth(n.count() - 1).inner_text() if n.count() else ''

    def capture(nom, sel):
        try:
            el = page.locator(sel).first
            el.scroll_into_view_if_needed(timeout=3000)
            el.screenshot(path=str(CAPTURES / nom), timeout=8000, animations='disabled')
        except Exception as e:
            print('    (capture ' + nom + ' non prise : ' + str(e).split('\n')[0][:80] + ')')

    def choisir(a):
        page.fill('#ins-adherent-saisie', f"{a['nom']} {a['prenom']} — {a['id']}")
        page.dispatch_event('#ins-adherent-saisie', 'change')
        page.wait_for_timeout(100)

    page.click('[data-section="chantier-3"]'); page.wait_for_timeout(400)
    f = '#form-activite'
    lab = lambda champ: page.evaluate(f"document.querySelector('{f} [data-champ=\"{champ}\"]').closest('.form-group').querySelector('.form-label').textContent")

    print('\n1. Fiche activité : coût budgété automatique')
    verif(lab('prixParPersonne') == "Coût pour l'adhérent (montant à saisir, €)", 'libellé « Coût pour l\'adhérent (montant à saisir, €) »')
    verif(lab('coutReelParPersonne') == "Coût budgété pour l'association, par personne (automatique, €)", 'libellé « Coût budgété pour l\'association, par personne (automatique, €) »')
    page.fill(f + ' [data-champ="nom"]', 'Sortie budget 05/12')
    page.select_option(f + ' [data-champ="categorie"]', '2. Sorties et spectacles')
    page.select_option(f + ' [data-champ="sousCategorie"]', index=1)
    page.fill(f + ' [data-champ="dateDebut"]', iso(30))
    page.select_option(f + ' [data-champ="nbEcheances"]', '2')
    page.fill(f + ' [data-champ="maxParticipants"]', '20')
    page.fill(f + ' [data-champ="budgetPrevu"]', '1200')
    page.fill(f + ' [data-champ="prixParPersonne"]', '40')
    cout = f + ' [data-champ="coutReelParPersonne"]'
    verif(page.input_value(cout) == '60' and page.evaluate(f"document.querySelector('{cout}').readOnly"), 'budget 1 200 € et 20 places : coût budgété 60 € calculé, champ verrouillé')
    verif(txt_(page.input_value('#act-participation')).startswith('20 €') and '33 %' in txt_(page.input_value('#act-participation')), 'participation de l\'association : ' + page.input_value('#act-participation'))
    verif('Pour 20 place(s) : 800 € payés par les adhérents / 400 € pour l\'association' in txt_(page.inner_text('#act-totaux-prevus')), 'sommes prévues : ' + page.inner_text('#act-totaux-prevus'))
    verif('1 200 € ÷ 20 place' in txt_(page.inner_text('#act-cout-budgete-aide')), 'aide : ' + page.inner_text('#act-cout-budgete-aide'))
    capture('l9c_01_couts.png', f + ' [data-champ="prixParPersonne"]' + ' >> xpath=ancestor::div[contains(@class,"form-row-3")]')
    page.fill(f + ' [data-champ="budgetPrevu"]', '')
    verif(not page.evaluate(f"document.querySelector('{cout}').readOnly") and page.input_value(cout) == '', 'budget effacé : champ de nouveau saisissable (vide)')
    page.fill(cout, '55')
    verif(txt_(page.input_value('#act-participation')).startswith('15 €'), 'coût saisi à la main (55 €) : participation 15 €')
    page.fill(f + ' [data-champ="budgetPrevu"]', '1200')
    verif(page.input_value(cout) == '60', 'budget remis : recalcul automatique (60 €)')
    page.uncheck(f + ' [data-champ="notification"]')
    page.click('#act-enregistrer'); fin()
    id_a = page.input_value('#act-selection')
    a = next(x for x in T()['Activites'] if x['id'] == id_a)
    verif(a['coutReelParPersonne'] == 60 and a['participationEuro'] == 20, 'enregistré : 60 €/pers., participation 20 €')

    print('\n2. Sommes globales et indicateurs de l\'activité')
    res = page.inner_text('#act-fiche-resume')
    verif('Inscrits (0)' in res and 'Prévu (20 places)' in res and '800 € / 400 €' in res.replace(' ', ' ').replace('\xa0', ' '), 'carte « Coût adhérent · part asso / pers. » : inscrits (0) et prévu (20 places) 800 € / 400 €')
    verif('PAYÉ PAR LES ADHÉRENTS · DÉPENSES' in res.upper(), 'nouvel indicateur « Payé par les adhérents · dépenses »')

    print('\n3. Formulaire « Inscrire des membres » aligné')
    boites = page.evaluate("""['#ins-adherent-saisie', '#ins-montant', '#ins-inscrire'].map(s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.top, r.bottom]; })""")
    verif(abs(boites[0][0] - boites[1][0]) < 1.5, f'les deux champs commencent à la même hauteur ({boites[0][0]:.0f} / {boites[1][0]:.0f} px)')
    verif(abs(boites[2][0] - boites[1][0]) < 3, f'le bouton « Inscrire » est sur la ligne des champs ({boites[2][0]:.0f} px)')
    capture('l9c_02_inscription_alignee.png', '#form-inscription')
    autres = page.evaluate("T('Adherents').filter(function (x) { return !CALC.estArchive(x); }).slice(60, 63)")
    for x in autres:
        choisir(x)
    page.click('#ins-inscrire'); fin()
    res = page.inner_text('#act-fiche-resume').replace(' ', ' ').replace('\xa0', ' ')
    verif('Inscrits (3)' in res and '120 € / 60 €' in res, 'après 3 inscriptions : inscrits (3) 120 € / 60 €')
    capture('l9c_03_cartes_activite.png', '#act-fiche-resume .kpi-grid')

    print('\n4. Cocher les paiements de plusieurs inscrits, un seul enregistrement')
    page.click('#act-saisie-groupee'); page.wait_for_timeout(200)
    verif(page.locator('#act-barre-paiements').is_visible() and page.input_value('#act-groupe-mode') == 'Virement', 'saisie groupée : barre visible, date du jour, mode « Virement »')
    cases = page.locator('#act-suivi input[data-ech="payer"]')
    cases.nth(0).click(); page.wait_for_timeout(120)
    verif(page.locator('.modale').count() == 0, 'cocher une échéance n\'ouvre plus de fenêtre : elle est mise de côté')
    page.locator('#act-suivi input[data-ech="payer"]').nth(2).click(); page.wait_for_timeout(120)   # 1re échéance du 2e inscrit
    page.locator('#act-suivi input[data-ech="payer"]').nth(4).click(); page.wait_for_timeout(120)   # 1re échéance du 3e inscrit
    txt = page.inner_text('#act-barre-texte')
    verif('3 échéance(s) cochée(s)' in txt and 'pour 3 inscrit(s)' in txt and 'total 60 €' in txt_(txt), 'barre : ' + txt)
    page.locator('#act-suivi input[data-ech="payer"]').nth(4).click(); page.wait_for_timeout(120)
    verif('2 échéance(s) cochée(s)' in page.inner_text('#act-barre-texte') and page.locator('#act-suivi .ech-cochee').count() == 2, 'une case recliquée est retirée (2 restent, surlignées)')
    capture('l9c_04_saisie_groupee.png', '#panneau-activite-selectionnee')
    nb = len(T()['Recettes'])
    page.click('#act-groupe-enregistrer'); fin()
    verif(len(T()['Recettes']) == nb + 2 and 'en une fois' in notif(), 'un seul enregistrement : 2 recettes automatiques, pour 2 inscrits différents')
    verif(page.locator('#act-suivi .ech-payee').count() == 2 and page.inner_text('#act-groupe-enregistrer') == 'Enregistrer les paiements', 'échéances payées, barre remise à zéro')
    page.fill('#act-groupe-date', iso(3))
    page.locator('#act-suivi input[data-ech="payer"]').nth(0).click(); page.wait_for_timeout(100)
    page.click('#act-groupe-enregistrer'); page.wait_for_timeout(200)
    verif('futur' in notif(), 'date dans le futur refusée')
    page.click('#act-groupe-annuler'); page.wait_for_timeout(200)
    verif(not page.locator('#act-barre-paiements').is_visible() and page.locator('#act-suivi .ech-cochee').count() == 0, '« Annuler » : saisie groupée quittée, rien d\'enregistré')

    print('\n5. Payé par les adhérents · dépenses ; année précédente')
    page.evaluate(f"""() => {{ SERVEUR.enregistrer('Depenses', {{ date: APP.d.aujourdhui, libelle: 'Acompte car', montant: 300, categorie: '2. Sorties et spectacles',
        sousCategorie: parId('Activites', '{id_a}').sousCategorie, activiteId: '{id_a}' }}); }}""")
    page.evaluate('chargerDonnees(false)'); fin()
    page.select_option('#act-selection', id_a); page.wait_for_timeout(300)
    res = page.inner_text('#act-fiche-resume').replace(' ', ' ').replace('\xa0', ' ')
    verif('40 € · 300 €' in res and 'solde -260 €' in res.replace('−', '-') and '25 % du budget prévu' in res, 'payé par les adhérents 40 € · dépenses 300 € · solde −260 € · 25 % du budget prévu dépensé')
    an = int(iso(0)[:4])
    page.click('#act-reporter'); page.fill('.modale [data-champ="date"]', f'{an + 1}-03-15'); page.click('.modale [data-r="oui"]'); fin()
    res = page.inner_text('#act-fiche-resume').replace(' ', ' ').replace('\xa0', ' ')
    verif(f'DÉJÀ RÉGLÉ EN {an}' in res.upper() and f'avant {an + 1}' in res and '40 € · 300 €' in res, f'activité à cheval sur 2 années : indicateur « Déjà réglé en {an} » (encaissé 40 € · dépensé 300 €)')
    capture('l9c_05_annee_precedente.png', '#act-fiche-resume .kpi-grid')

    print('\n6. Téléphone (390 px)')
    tel = nav.new_page(viewport={'width': 390, 'height': 844})
    tel.route('**/cdnjs.cloudflare.com/**', route)
    tel.goto(PAGE); tel.wait_for_selector('#chargement', state='hidden', timeout=15000); tel.wait_for_timeout(600)
    tel.evaluate("allerA('chantier-3')"); tel.wait_for_timeout(400)
    verif(tel.evaluate('document.documentElement.scrollWidth') <= 392, 'pas de défilement horizontal')
    boites = tel.evaluate("""['#ins-adherent-saisie', '#ins-montant'].map(s => document.querySelector(s).getBoundingClientRect().width)""")
    verif(min(boites) > 250, 'formulaire d\'inscription en une colonne sur téléphone')
    tel.close()

    verif(not erreurs, 'aucune erreur JavaScript' + (' : ' + ' | '.join(erreurs[:3]) if erreurs else ''))
    nav.close()

print(f'\n{ok} vérification(s) réussie(s), {ko} échec(s).')
sys.exit(1 if ko else 0)
