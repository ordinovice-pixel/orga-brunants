"""Contrôle de l'assistant de mise à jour (règle de Jeff, 21/12/2026) :
la case « Fait » n'est jamais cochée d'avance ni à la main ; on teste d'abord
le collage (« 🔎 Vérifier le collage »), et c'est ce test qui coche ou décoche.

Usage : python3 outils/test_assistant_mise_a_jour.py livrables/Assistant_mise_a_jour_LotX.html
"""
import json, pathlib, re, sys
from playwright.sync_api import sync_playwright

f = pathlib.Path(sys.argv[1]).resolve()
html = f.read_text(encoding='utf-8')
data = json.loads(re.search(r'<script type="application/json" id="donnees">(.*?)</script>', html, re.S).group(1).replace('<\\/', '</'))
ok = ko = 0
def verif(nom, cond):
    global ok, ko
    print(('OK   ' if cond else 'ÉCHEC ') + nom); ok += bool(cond); ko += (not cond)

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(permissions=['clipboard-read', 'clipboard-write'])
    pg = ctx.new_page(); err = []
    pg.on('pageerror', lambda e: err.append(str(e)))
    pg.goto(f.as_uri()); pg.wait_for_timeout(400)
    n = pg.locator('.carte').count()
    verif('une carte par fichier (%d)' % len(data), n == len(data))
    verif('aucune case « Fait » cochée à l\'ouverture', pg.locator('.carte input:checked').count() == 0)
    verif('chaque carte a « Vérifier le collage »', pg.locator('.carte details.verif textarea').count() == n)
    verif('cases « Fait » non cochables à la main', pg.locator('.carte input:disabled').count() == n)
    c = pg.locator('.carte').nth(0)
    c.locator('label.fait').click(force=True)
    verif('un clic sur « Fait » ne coche rien', not c.locator('input').is_checked())
    c.locator('button.copier').click(); pg.wait_for_timeout(300)
    verif('« Copier » ouvre « Vérifier le collage »', c.locator('details.verif').get_attribute('open') is not None)
    c.locator('textarea').fill(data[0]['contenu'][:-80])
    verif('collage incomplet : « Fait » reste décochée', not c.locator('input').is_checked())
    c.locator('textarea').fill(data[0]['contenu'])
    verif('collage identique : « Fait » se coche', c.locator('input').is_checked() and pg.inner_text('#compteur').startswith('1 /'))
    c.locator('textarea').fill('autre chose')
    verif('nouveau test faux : « Fait » se décoche', not c.locator('input').is_checked() and pg.inner_text('#compteur').startswith('0 /'))
    verif('aucune erreur JavaScript', not err)
    b.close()
print('%d réussi(s), %d échec(s)' % (ok, ko)); sys.exit(1 if ko else 0)
