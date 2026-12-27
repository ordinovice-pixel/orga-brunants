#!/usr/bin/env python3
"""
test_interface_lot8.py — Lot 8 (réunion du 10/11/2026), dans le navigateur (aperçu local) :
fond moins blanc, fiche activité (libellés, annonce programmée, relance, pièce jointe, règle d'envoi),
fiche d'inscription disponible dès la création, report d'une activité et historique financier,
effectif en temps réel, téléphones lisibles, export CSV avec adresse séparée, lien vers les agendas Google,
catégories 7.5 Intendance / 7.8 Équipement du club. Données : fictives.
Usage : python3 outils/test_interface_lot8.py <dossier_npm> [dossier_captures]
"""
import datetime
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
    page = nav.new_page(viewport={'width': 1440, 'height': 900}, accept_downloads=True)
    page.on('pageerror', lambda e: erreurs.append(str(e)))
    page.on('console', lambda m: erreurs.append(m.text) if m.type == 'error' else None)
    page.route('**/cdnjs.cloudflare.com/**', route)
    page.goto(PAGE)
    page.wait_for_selector('#chargement', state='hidden', timeout=15000)
    page.wait_for_timeout(800)

    def fin():
        page.wait_for_selector('#chargement', state='hidden', timeout=15000)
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

    def nb_mails():
        return page.evaluate('FauxGAS.mails.length')

    print('\n1. Fond moins blanc')
    fond = page.evaluate("getComputedStyle(document.body).backgroundColor")
    panneau = page.evaluate("getComputedStyle(document.querySelector('.panel')).backgroundColor")
    verif(fond == 'rgb(236, 238, 239)' and panneau == 'rgb(247, 246, 242)', f'fond général {fond}, panneaux {panneau} (plus de blanc pur)')
    verif(any(x in page.inner_text('.sidebar') for x in ('Lot 8', 'Lot 9', 'Lot 10', 'Lot 11', 'Lot 12')), 'version affichée : lot 8 (ou suivant)')

    print('\n2. Fiche activité : libellés et annonce')
    aller('chantier-3')
    f = '#form-activite'
    lib = page.eval_on_selector_all(f + ' label', 'l => l.map(x => x.textContent.trim())')
    attendus = ['Budget prévu global (€)', "Coût pour l'adhérent (montant à saisir, €)", "Coût budgété pour l'association, par personne (automatique, €)",   # libellés du 05/12
                "Participation de l'association par personne (automatique)", 'Envoi programmé le', 'Relance unique le', 'Pièce jointe (fiche ou plaquette)']
    verif(all(a in lib for a in attendus) and not any('Prix par personne' in x for x in lib), 'libellés renommés et champs d\'annonce présents')
    verif('20 places × 60 € = 1 200 €' in page.inner_text('#panneau-fiche-activite'), 'exemple sous « Budget prévu global »')
    verif(page.input_value(f + ' [data-champ="dateRelance"]') == iso(10), 'relance proposée à J+10 pour une nouvelle activité')
    verif('aucun mail' in page.inner_text('#act-annonce-etat'), 'état : « En préparation : aucun mail ne part »')
    page.select_option(f + ' [data-champ="statut"]', 'Ouvert aux inscriptions'); page.dispatch_event(f + ' [data-champ="statut"]', 'change')
    verif("partira à l'enregistrement" in page.inner_text('#act-annonce-etat'), 'ouvert sans date : « l\'annonce partira à l\'enregistrement »')
    page.fill(f + ' [data-champ="dateEnvoi"]', iso(5)); page.dispatch_event(f + ' [data-champ="dateEnvoi"]', 'change')
    verif(page.input_value(f + ' [data-champ="heureEnvoi"]') == '09:00' and page.input_value(f + ' [data-champ="dateRelance"]') == iso(15),
          'date d\'envoi choisie : heure 09:00 proposée, relance recalée à envoi + 10 jours')
    verif('programmée' in page.inner_text('#act-annonce-etat'), 'état : « Annonce programmée le … »')
    page.fill(f + ' [data-champ="nom"]', 'Sortie lot 8')
    page.select_option(f + ' [data-champ="categorie"]', '2. Sorties et spectacles')
    page.select_option(f + ' [data-champ="sousCategorie"]', index=1)
    page.fill(f + ' [data-champ="dateDebut"]', iso(400))
    page.click('#act-enregistrer')
    verif('rédigez le texte du mail' in page.inner_text(f + ' .form-erreurs'), 'ouverte et annoncée sans descriptif : refusé (le descriptif est le texte du mail)')

    print('\n3. Création pour l\'année suivante, « En préparation » : aucun mail, fiche d\'inscription tout de suite')
    page.click('#act-annuler')
    annee_avant = page.evaluate('APP.annee')
    page.fill(f + ' [data-champ="nom"]', 'Programme suivant : ski')
    page.select_option(f + ' [data-champ="categorie"]', '1. Séjours et villégiatures')
    page.select_option(f + ' [data-champ="sousCategorie"]', index=1)
    page.fill(f + ' [data-champ="dateDebut"]', f'{annee_avant + 1}-01-20')
    page.fill(f + ' [data-champ="descriptif"]', 'Bonjour,\nSemaine de ski en janvier.\nInscriptions auprès de l\'organisateur.')
    page.fill(f + ' [data-champ="prixParPersonne"]', '300'); page.fill(f + ' [data-champ="coutReelParPersonne"]', '450')
    page.select_option(f + ' [data-champ="nbEcheances"]', '3')
    m0 = nb_mails()
    page.click('#act-enregistrer'); fin()
    id_ski = page.input_value('#act-selection')
    verif(nb_mails() == m0 and page.evaluate('APP.annee') == annee_avant + 1, f'aucun mail ; l\'année affichée passe à {annee_avant + 1}')
    verif(re.match(rf'ACT-{annee_avant + 1}-\d{{3}}', id_ski) and 'Programme suivant' in page.inner_text('#act-fiche-resume'), f'la nouvelle activité {id_ski} est sélectionnée')
    verif(page.is_enabled('#act-fiche-inscription') and not page.is_enabled('#act-notifier'), '« Générer la fiche d\'inscription » disponible ; « Envoyer l\'annonce » grisé (en préparation)')
    page.click('#act-fiche-inscription'); fin()
    verif('Google Doc' in page.inner_text('#act-fiche-liens'), 'fiche d\'inscription générée dès la création')
    verif('En préparation : aucun mail' in page.inner_text('#act-fiche-resume'), 'résumé : « En préparation : aucun mail envoyé »')

    print('\n4. Ouverture aux inscriptions : envoi à l\'enregistrement, mail = descriptif seul')
    page.click('#act-modifier-selection')
    page.select_option(f + ' [data-champ="statut"]', 'Ouvert aux inscriptions')
    page.click('#act-enregistrer'); fin()
    mails = page.evaluate('FauxGAS.mails')
    corps = mails[-1]['htmlBody'].split('</div>', 1)[1] if mails else ''
    verif(len(mails) == m0 + 1 and mails[-1]['subject'] == '[ENTRAÎNEMENT] Programme suivant : ski', 'un mail, sujet = nom de l\'activité')
    verif('Semaine de ski en janvier.<br>' in corps and '300' not in corps and 'Lieu' not in corps, 'corps du mail = descriptif seul')
    verif('Annonce envoyée le' in page.inner_text('#act-fiche-resume'), 'résumé : « Annonce envoyée le … »')
    page.click('#act-modifier-selection')
    verif('Annonce envoyée le' in page.inner_text('#act-annonce-etat'), 'fiche : état « Annonce envoyée le … »')
    page.fill(f + ' [data-champ="lieu"]', 'Les Saisies')
    page.click('#act-enregistrer'); fin()
    verif(nb_mails() == m0 + 1, 'modification de la fiche : aucun nouveau mail')

    print('\n5. Pièce jointe choisie sur le PC')
    page.click('#act-modifier-selection')
    page.set_input_files('#act-pj-fichier', files=[{'name': 'Plaquette ski.pdf', 'mimeType': 'application/pdf', 'buffer': b'%PDF-1.4 plaquette'}])
    fin()
    verif(re.match(r'https://drive\.google\.com/file/d/', page.input_value(f + ' [data-champ="pieceJointe"]') or ''), 'lien Drive du fichier mis dans la fiche')
    page.click('#act-enregistrer'); fin()
    verif('Ouvrir' in page.inner_text('#act-fiche-resume'), 'résumé : lien « 📎 Ouvrir » vers la pièce jointe')

    print('\n6. Report à une autre date et historique financier')
    adh = page.evaluate("T('Adherents').filter(function (a) { return ANNEE.effectif(a, anneeDe(APP.d.aujourdhui)); })[0]")
    page.fill('#ins-adherent-saisie', f"{adh['nom']} {adh['prenom']} — {adh['id']}")
    page.dispatch_event('#ins-adherent-saisie', 'change')
    page.click('#ins-inscrire'); fin()
    ech = [e for e in T()['Echeances'] if any(i['id'] == e['inscriptionId'] and i['activiteId'] == id_ski for i in T()['Inscriptions'])]
    page.evaluate(f"SERVEUR.payerEcheance('{ech[0]['id']}', APP.d.aujourdhui, 'Chèque')")
    page.evaluate('chargerDonnees(false)'); fin()
    resume = page.inner_text('#act-fiche-resume')
    verif(('Recettes et dépenses par année de paiement' in resume or 'Budget de l\'activité par année' in resume) and str(annee_avant) in resume, f'paiement de {annee_avant} pour une activité de {annee_avant + 1} : historique affiché pour information')
    avant = {e['id']: e['datePrevue'] for e in ech}
    page.click('#act-reporter')
    verif('Reporter' in page.inner_text('.modale-titre') and page.input_value('.modale [data-champ="date"]') == f'{annee_avant + 2}-01-20', 'fenêtre de report : nouvelle date proposée un an plus tard')
    page.fill('.modale [data-champ="date"]', f'{annee_avant + 1}-02-04')
    oui(); fin()
    a = next(x for x in T()['Activites'] if x['id'] == id_ski)
    ech2 = {e['id']: e for e in T()['Echeances'] if e['id'] in avant}
    verif(a['dateDebut'] == f'{annee_avant + 1}-02-04' and a['dateInitiale'] == f'{annee_avant + 1}-01-20' and 'reportée' in notif(), 'activité reportée au 04/02, date initiale gardée')
    verif(ech2[ech[0]['id']]['datePrevue'] == avant[ech[0]['id']] and all(ech2[k]['datePrevue'] > v for k, v in avant.items() if not ech2[k]['paye']),
          'échéance payée inchangée, échéances non payées décalées')
    verif('Reportée : date initiale' in page.inner_text('#act-fiche-resume'), 'résumé : « Reportée : date initiale le … »')

    print('\n7. Effectif en temps réel, téléphones, export CSV')
    page.select_option('#annee-select', str(annee_avant)); page.dispatch_event('#annee-select', 'change'); page.wait_for_timeout(300)
    aller('chantier-1')
    eff = int(page.inner_text('#adh-kpi-effectif').replace(' ', '').replace(' ', ''))
    verif(f'au {datetime.date.today().strftime("%d/%m/%Y")}' in page.inner_text('#adh-kpi-effectif-detail'), 'effectif daté du jour')
    nb_liste = int(page.inner_text('#liste-adherents .liste-compteur strong'))
    verif(nb_liste == eff and page.locator('#liste-adherents .badge-red:has-text("Décédé")').count() == 0, f'liste = effectif ({eff}), aucun décédé dans la liste')
    cible = page.evaluate("T('Adherents').filter(function (a) { return ANNEE.effectif(a, APP.annee) && !T('Inscriptions').some(function (i) { return i.adherentId === a.id; }); })[0].id")
    page.fill('#liste-adherents .liste-recherche', cible); page.wait_for_timeout(150)
    page.click(f'#liste-adherents input[data-action="desinscrire"][data-id="{cible}"]')
    page.select_option('.modale [data-champ="motifFin"]', 'Déménagement'); oui(); fin()
    eff2 = int(page.inner_text('#adh-kpi-effectif').replace(' ', '').replace(' ', ''))
    verif(eff2 == eff - 1 and page.locator(f'#liste-adherents tbody tr:has-text("{cible}")').count() == 0, f'désinscription : effectif {eff} → {eff2} tout de suite, la fiche quitte la liste')
    page.fill('#liste-adherents .liste-recherche', '')
    page.wait_for_timeout(150)
    tels = page.eval_on_selector_all('#liste-adherents tbody td span.nowrap', 'e => e.map(x => x.textContent)')
    tels = [t for t in tels if '📞' in t]
    verif(tels and all(re.search(r'\d{2} \d{2} \d{2} \d{2} \d{2}', t) for t in tels), 'téléphones affichés « 06 12 34 56 78 » : ' + (tels[0] if tels else '—'))
    with page.expect_download() as d:
        page.click('#liste-adherents .liste-export')
    lignes = pathlib.Path(d.value.path()).read_text(encoding='utf-8-sig').splitlines()
    ent = lignes[0].split(';')
    verif(all(x in ent for x in ['Adresse', "Complément d'adresse", 'Code postal', 'Ville']) and 'Adresse postale' not in ent, 'export CSV : adresse, complément, code postal et ville dans des colonnes séparées')
    i_tel = ent.index('Téléphone')
    verif(any(re.match(r'^"?0\d \d{2} \d{2} \d{2} \d{2}"?$', l.split(';')[i_tel]) for l in lignes[1:]), 'export CSV : téléphones au format lisible')
    page.locator('#chantier-1 .zone-indicateurs').screenshot(path=str(CAPTURES / 'l8_01_effectif.png'))

    print('\n8. Calendrier : lien vers les agendas Google')
    aller('chantier-4')
    lien = page.get_attribute('#cal-agendas-lien', 'href')
    param = page.evaluate('APP.d.parametres.LIEN_AGENDA')
    verif(lien == param and 'calendar.google.com' in lien and page.get_attribute('#cal-agendas-lien', 'target') == '_blank', 'bouton « Ouvrir les agendas Google » : ' + lien)
    verif('compte Google des Brunants' in page.inner_text('#cal-agendas'), 'message : se connecter au compte Google des Brunants')
    verif(page.locator('#cal-grille').count() == 1, 'vue mensuelle conservée')
    page.locator('#cal-agendas').screenshot(path=str(CAPTURES / 'l8_02_agendas.png'))
    aller('administration')
    verif(page.input_value('#form-parametres [data-champ="LIEN_AGENDA"]') == param, 'Administration : paramètre « Lien vers les agendas Google » modifiable')

    print('\n9. Catégories 7.5 Intendance et 7.8 Équipement du club')
    aller('chantier-2')
    page.click('#dep-nouvelle') if page.locator('#dep-nouvelle').count() else None
    page.select_option('#panneau-depense [data-champ="categorie"]', '7. Fonctionnement association')
    sc = page.eval_on_selector_all('#panneau-depense [data-champ="sousCategorie"] option', 'o => o.map(x => x.value)')
    verif('7.5 Intendance' in sc and '7.8 Équipement du club' in sc and '7.5 Local et logistique' not in sc, 'saisie d\'une dépense : 7.5 Intendance et 7.8 Équipement du club proposées')
    page.select_option('#panneau-depense [data-champ="sousCategorie"]', '7.8 Équipement du club')
    page.dispatch_event('#panneau-depense [data-champ="sousCategorie"]', 'change')
    verif('équipements durables' in page.inner_text('#panneau-depense'), '« Ce qu\'elle recouvre » de 7.8 affiché')

    page.click('.nav-item[data-section="chantier-3"]'); page.wait_for_timeout(300)
    page.locator('#panneau-fiche-activite').screenshot(path=str(CAPTURES / 'l8_03_fiche_activite.png'))
    verif(not erreurs, 'aucune erreur JavaScript' + ('' if not erreurs else ' : ' + ' | '.join(erreurs[:3])))
    nav.close()

print(f'\n{ok} vérification(s) réussie(s), {ko} échec(s).')
sys.exit(1 if ko else 0)
