#!/usr/bin/env python3
"""
test_interface_lot11.py — Lot 11 (le Maillon, 21/12/2026), dans le navigateur (aperçu local, données fictives) :
bloc « Comment souhaite recevoir le Maillon » de la fiche adhérent, filtre de la liste, envoi du Maillon par mail
(fichiers rangés dans le dossier Maillon, aperçu, test, lots, arrêt, reprise, brouillon), listing de publipostage
du Maillon papier (une ligne par foyer, exports Excel et CSV).
Usage : python3 outils/test_interface_lot11.py <dossier_npm> [dossier_captures]
"""
import csv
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


def verif(cond, libelle):
    global ok, ko
    if cond:
        ok += 1; print('  ✔', libelle)
    else:
        ko += 1; print('  ✘', libelle)


def route(r):
    u = r.request.url
    r.fulfill(status=200, content_type='application/javascript', body=XL if 'xlsx' in u else (CJ if 'Chart.js' in u else DL))


def net(s):
    return ' '.join((s or '').replace('\u202f', ' ').replace('\xa0', ' ').split())


with sync_playwright() as p:
    nav = p.chromium.launch()
    contexte = nav.new_context(viewport={'width': 1440, 'height': 900}, accept_downloads=True)
    page = contexte.new_page()
    page.on('pageerror', lambda e: erreurs.append(str(e)))
    page.on('console', lambda m: erreurs.append(m.text) if m.type == 'error' else None)
    page.route('**/cdnjs.cloudflare.com/**', route)
    page.goto(PAGE)
    page.wait_for_selector('#chargement', state='hidden', timeout=15000)
    page.wait_for_timeout(700)

    def fin():
        page.wait_for_selector('#chargement', state='hidden', timeout=20000)
        page.wait_for_timeout(300)

    def T():
        return page.evaluate('APP.d.tables')

    def capture(nom, sel):
        try:
            el = page.locator(sel).first
            el.scroll_into_view_if_needed(timeout=3000)
            el.screenshot(path=str(CAPTURES / nom), timeout=8000, animations='disabled')
        except Exception as e:
            print('    (capture ' + nom + ' non prise : ' + str(e).split('\n')[0][:80] + ')')

    def oui():
        page.wait_for_selector('.modale [data-r="oui"]')
        page.click('.modale [data-r="oui"]')

    page.click('.nav-item[data-section="chantier-1"]'); page.wait_for_timeout(500)
    f = '#form-adherent '

    print('\n1. Fiche adhérent : bloc Maillon')
    ordre = page.evaluate("""(() => { const g = [...document.querySelectorAll('#form-adherent .form-group > .form-label')].map(x => x.textContent.trim());
        return [g.indexOf('Communications'), g.indexOf('Maillon'), g.indexOf("Fin d'adhésion")]; })()""")
    verif(ordre[0] < ordre[1] < ordre[2] and ordre[1] == ordre[2] - 1, 'groupe « Maillon » juste au-dessus de « Fin d\'adhésion »')
    verif('Comment souhaite recevoir le Maillon' in page.inner_text('#adh-groupe-maillon') and
          page.eval_on_selector_all('#adh-groupe-maillon label.case', 'e => e.map(x => x.textContent.trim())') == ['Par Mail', 'Par Papier', 'Rien envoyer'],
          'libellé et cases sur une ligne : Par Mail · Par Papier · Rien envoyer')
    verif('Maillon' not in page.inner_text('#form-adherent .form-group:has(> .form-label:text-is("Communications"))'), 'la case Maillon n\'est plus dans « Communications »')
    verif(page.is_checked(f + '[data-champ="maillonMail"]') and not page.is_checked(f + '[data-champ="recoitMaillon"]') and not page.is_checked(f + '[data-champ="maillonRien"]'),
          'nouvelle fiche : « Par Mail » coché par défaut')
    verif('pas d\'adresse e-mail' in page.inner_text('#adh-maillon-aide'), 'aide : « Par Mail » sans adresse e-mail signalé')
    page.check(f + '[data-champ="recoitMaillon"]')
    verif(page.is_checked(f + '[data-champ="maillonMail"]') and page.is_checked(f + '[data-champ="recoitMaillon"]'), 'Mail et Papier ensemble')
    page.check(f + '[data-champ="maillonRien"]')
    verif(not page.is_checked(f + '[data-champ="maillonMail"]') and not page.is_checked(f + '[data-champ="recoitMaillon"]'), '« Rien envoyer » décoche Mail et Papier')
    page.check(f + '[data-champ="maillonMail"]')
    verif(not page.is_checked(f + '[data-champ="maillonRien"]'), 'recocher « Par Mail » décoche « Rien envoyer »')
    page.check(f + '[data-champ="neRienEnvoyer"]')
    verif(page.is_checked(f + '[data-champ="maillonRien"]') and not page.is_checked(f + '[data-champ="maillonMail"]'), '« Ne plus rien envoyer » coche aussi « Rien envoyer » pour le Maillon')
    page.uncheck(f + '[data-champ="neRienEnvoyer"]')
    page.check(f + '[data-champ="maillonMail"]'); page.check(f + '[data-champ="recoitMaillon"]')
    page.select_option(f + '[data-champ="civilite"]', 'Mme'); page.dispatch_event(f + '[data-champ="civilite"]', 'change')
    page.fill(f + '[data-champ="nom"]', 'Plume'); page.fill(f + '[data-champ="prenom"]', 'Odile')
    page.fill(f + '[data-champ="email"]', 'odile.plume@example.com')
    page.fill(f + '[data-champ="adresse"]', '3 rue des Tilleuls'); page.fill(f + '[data-champ="codePostal"]', '91160'); page.fill(f + '[data-champ="ville"]', 'Saulx-les-Chartreux')
    page.dispatch_event(f + '[data-champ="email"]', 'input')
    verif(page.inner_text('#adh-maillon-aide').strip() == '', 'adresse et e-mail remplis : plus d\'alerte')
    capture('l11_01_fiche_maillon.png', '#adh-groupe-maillon')
    page.uncheck('#adh-reg-coche') if page.is_checked('#adh-reg-coche') else None
    page.click('#adh-enregistrer'); fin()
    odile = next((a for a in T()['Adherents'] if a['nom'] == 'PLUME'), None)
    verif(odile and odile['maillonMail'] is True and odile['recoitMaillon'] is True and odile['maillonRien'] is False, 'enregistré : Mail + Papier')
    page.evaluate(f"adhModifier(parId('Adherents', '{odile['id']}'))"); page.wait_for_timeout(200)
    verif(page.is_checked(f + '[data-champ="maillonMail"]') and page.is_checked(f + '[data-champ="recoitMaillon"]'), 'la fiche rouverte montre les bonnes cases')
    page.click('#adh-annuler')
    valeurs = page.evaluate("[...document.querySelectorAll('#liste-adherents select.liste-filtre')].map(s => [...s.options].map(o => o.value)).flat()")
    verif(all(v in valeurs for v in ('Mail + Papier', 'Mail', 'Mail — sans e-mail')), 'liste des adhérents : filtre Maillon (Mail, Mail + Papier, Mail — sans e-mail…)')

    print('\n2. Listing de publipostage du Maillon papier')
    couple = page.evaluate("""(() => { const a = T('Adherents').find(x => !CALC.estArchive(x) && actConjoint(x) && !CALC.estArchive(actConjoint(x)) && x.nom === actConjoint(x).nom && x.civilite && actConjoint(x).civilite);
        return a ? [a.id, actConjoint(a).id, a.nom] : null; })()""")
    for i, ida in enumerate(couple):
        if i == 2:
            break
        page.evaluate(f"""(() => {{ const a = Object.assign({{}}, parId('Adherents', '{ida}'), {{ recoitMaillon: true, maillonRien: false, neRienEnvoyer: false,
            adresse: '12 allée des Mésanges', complementAdresse: '', codePostal: '91160', ville: 'Saulx-les-Chartreux' }}); return appelServeur('enregistrer', ['Adherents', a]); }})()""")
        fin()
    foyers = page.evaluate('maiFoyers()')
    papier = page.evaluate("T('Adherents').filter(a => !CALC.estArchive(a) && a.recoitMaillon && !a.maillonRien && !a.neRienEnvoyer).length")
    lc = next((x for x in foyers if couple[0] in x['ids']), None)
    verif(lc and lc['nb'] == 2 and lc['destinataire'] in ('M. et Mme ' + couple[2], 'Mme et M. ' + couple[2]) and sum(x['nb'] for x in foyers) == papier,
          f"un couple à la même adresse = une ligne « {lc['destinataire'] if lc else '?'} » ; {len(foyers)} foyers pour {papier} adhérents « Par Papier »")
    verif(any(odile['id'] in x['ids'] and x['destinataire'] == 'Mme Odile PLUME' for x in foyers), 'personne seule : « Mme Odile PLUME »')
    archive = page.evaluate("T('Adherents').filter(a => CALC.estArchive(a) && a.recoitMaillon).map(a => a.id)")
    verif(not any(i in x['ids'] for x in foyers for i in archive), 'les archives (décès, désinscrits) n\'y sont pas')
    verif(page.locator('#liste-publipostage tbody tr').count() == min(25, len(foyers)) and str(len(foyers)) in page.inner_text('#pub-badge'), 'liste et badge : ' + page.inner_text('#pub-badge'))
    with page.expect_download() as dl:
        page.click('#liste-publipostage .liste-export-xlsx')
    verif(dl.value.suggested_filename.startswith('publipostage_maillon_') and dl.value.suggested_filename.endswith('.xlsx'), 'Excel : ' + dl.value.suggested_filename)
    rows = list(load_workbook(io.BytesIO(pathlib.Path(dl.value.path()).read_bytes())).active.iter_rows(values_only=True))
    verif(list(rows[3][:10]) == ['Destinataire', 'Civilité', 'Nom', 'Prénom(s)', 'Adresse', "Complément d'adresse", 'Code postal', 'Ville', 'Personnes', 'N° adhérent(s)'] and len(rows) - 4 == len(foyers),
          'colonnes prêtes pour le publipostage Word (Destinataire, Civilité, Nom, Prénom(s), Adresse, Complément, Code postal, Ville…), une ligne par foyer')
    ligne = next(r for r in rows[4:] if r[0] == lc['destinataire'])
    verif(ligne[6] == '91160' and ligne[8] == 2, 'code postal gardé en texte (91160), 2 personnes')
    with page.expect_download() as dl:
        page.click('#liste-publipostage .liste-export')
    texte = pathlib.Path(dl.value.path()).read_bytes().decode('utf-8-sig')
    lignes_csv = list(csv.reader(io.StringIO(texte), delimiter=';'))
    verif(dl.value.suggested_filename.endswith('.csv') and lignes_csv[0][:4] == ['Destinataire', 'Civilité', 'Nom', 'Prénom(s)'] and len(lignes_csv) - 1 == len(foyers), 'CSV : mêmes colonnes et mêmes lignes')
    capture('l11_04_publipostage.png', '#panneau-publipostage')

    print('\n3. Envoyer le Maillon par mail')
    nb_dest = page.evaluate('maiDestinataires().length')
    verif(str(nb_dest) + ' adhérent(s)' in page.inner_text('#mai-destinataires') and 'par lots' in page.inner_text('#mai-mode'), f'{nb_dest} destinataires annoncés, envoi par lots expliqué')
    fm = '#form-maillon '
    page.click('#mai-envoyer'); page.wait_for_timeout(200)
    verif('numéro' in page.inner_text('#form-maillon').lower() and page.locator('#form-maillon .champ-erreur, #form-maillon .form-erreurs').count() > 0, 'titre et texte obligatoires')
    page.fill(fm + '[data-champ="titre"]', 'Le Maillon n° 112 — janvier 2027')
    page.fill(fm + '[data-champ="texte"]', 'Bonjour à toutes et à tous,\n\nVoici le nouveau Maillon.\n\nBonne lecture,\nLe bureau')
    page.set_input_files('#mai-pj-fichier', files=[{'name': 'Maillon 112.pdf', 'mimeType': 'application/pdf', 'buffer': b'%PDF-1.4 maillon fictif'}]); fin()
    url_pdf = page.input_value(fm + '[data-champ="pieceJointe"]')
    verif(url_pdf.startswith('https://drive.google.com/') and 'Maillon du Drive' in page.inner_text('#notifications'), 'PDF choisi sur le PC : rangé dans le dossier Maillon, lien rempli')
    page.set_input_files('#mai-pj-fichier', files=[{'name': 'Maillon 112.pdf', 'mimeType': 'application/pdf', 'buffer': b'%PDF-1.4 maillon fictif'}]); fin()
    verif(page.input_value(fm + '[data-champ="pieceJointe"]') == url_pdf and 'pas de doublon' in page.inner_text('#notifications'), 'même PDF rechoisi : fichier existant réutilisé (pas de doublon)')
    page.set_input_files('#mai-img-fichier', files=[{'name': 'Couverture 112.png', 'mimeType': 'image/png', 'buffer': b'\x89PNG fictif'}]); fin()
    verif(page.input_value(fm + '[data-champ="imageMail"]').startswith('https://drive.google.com/'), 'image de couverture rangée, lien rempli')
    capture('l11_02_maillon_form.png', '#panneau-maillon')
    page.click('#mai-apercu'); page.wait_for_selector('.modale .apercu-mail')
    ap = net(page.inner_text('.modale'))
    verif('Le Maillon n° 112' in ap and 'Voici le nouveau Maillon' in ap and 'image' in ap and 'Pièce jointe' in ap, 'aperçu : objet, texte, image, pièce jointe')
    page.click('.modale [data-r="non"]'); page.wait_for_timeout(200)
    page.click('#mai-brouillon'); fin()
    brouillon = T()['Maillons'][0]
    verif(brouillon['statut'] == 'Brouillon' and page.input_value(fm + '[data-champ="id"]') == brouillon['id'], 'brouillon enregistré : ' + brouillon['id'])
    page.click('#mai-envoyer'); page.wait_for_selector('.modale')
    conf = net(page.inner_text('.modale'))
    verif(str(nb_dest) in conf and 'lots' in conf and 'entraînement' in conf, 'confirmation : nombre de destinataires, lots, mode entraînement')
    oui(); fin()
    m = next(x for x in T()['Maillons'] if x['id'] == brouillon['id'])
    verif(m['statut'] == 'En cours' and m['nbEnvoyes'] == 90 and m['nbPrevus'] == nb_dest, f"premier lot parti : {m['nbEnvoyes']} / {m['nbPrevus']}")
    verif(page.input_value(fm + '[data-champ="titre"]') == '', 'le formulaire est vidé pour le prochain Maillon')
    rangee = net(page.inner_text('#liste-maillons tbody'))
    verif('En cours' in rangee and f"90 / {nb_dest}" in rangee and 'lot 1' in rangee, 'historique : « En cours », 90 / ' + str(nb_dest) + ', suivi du lot')
    page.click('#liste-maillons [data-action="arreter"]'); oui(); fin()
    verif(next(x for x in T()['Maillons'] if x['id'] == m['id'])['statut'] == 'Arrêté', '⏸️ arrêter l\'envoi')
    page.click('#liste-maillons [data-action="reprendre"]'); fin()
    m = next(x for x in T()['Maillons'] if x['id'] == m['id'])
    verif(m['nbEnvoyes'] > 90 and 'lot 2' in m['suivi'], '▶️ reprendre : lot 2 (' + m['suivi'][:60] + '…)')
    capture('l11_03_maillon_historique.png', '#liste-maillons')
    page.click('#liste-maillons [data-action="modifier"]'); page.wait_for_timeout(200)
    verif('ne peut plus être modifié' in page.inner_text('#notifications'), 'un Maillon parti ne se modifie plus')
    page.click('#liste-maillons [data-action="copier"]'); page.wait_for_timeout(200)
    verif(page.input_value(fm + '[data-champ="texte"]').startswith('Bonjour à toutes') and page.input_value(fm + '[data-champ="id"]') == '', '📋 reprendre le texte pour un nouveau Maillon')
    page.fill(fm + '[data-champ="titre"]', 'Brouillon à jeter'); page.click('#mai-brouillon'); fin()
    nb = len(T()['Maillons'])
    page.fill('#liste-maillons .liste-recherche', 'Brouillon à jeter'); page.wait_for_timeout(200)
    page.click('#liste-maillons [data-action="supprimer"]'); oui(); fin()
    verif(len(T()['Maillons']) == nb - 1, 'un brouillon se supprime')

    verif(not [e for e in erreurs if 'favicon' not in e], 'aucune erreur JavaScript' + (' : ' + ' | '.join(erreurs[:3]) if erreurs else ''))
    nav.close()

print(f'\n{ok} vérification(s) réussie(s), {ko} échec(s).')
sys.exit(1 if ko else 0)
