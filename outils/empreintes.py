#!/usr/bin/env python3
"""
empreintes.py — marques de fin et empreintes des fichiers de l'outil (contrôle du copier-coller).

Pour chaque fichier de apps_script/ (sauf appsscript.json) :
  - calcule l'empreinte du contenu (MD5, 8 caractères) : fins de ligne et espaces de fin de ligne
    ignorés, lignes vides finales ignorées, marque de fin exclue ;
  - écrit en DERNIÈRE ligne une marque de fin qui contient le nom du fichier et son empreinte :
      .gs   : var EMPREINTE_IMPORT_GS = '1a2b3c4d';   // Fin du fichier Import.gs : rien après cette ligne.
      .html : <!-- Fin du fichier Js_Activites.html · empreinte 1a2b3c4d -->
  - recopie les empreintes attendues dans Code.gs (bloc EMPREINTES_FICHIERS_), lu par
    controleInstallation_() au lancement de setup().

Lancement : python3 outils/empreintes.py            (met à jour)
            python3 outils/empreintes.py --verifier (signale seulement, code 1 si à refaire)
Les générateurs (assistants, aperçu) l'appellent eux-mêmes avant de construire.
"""
import hashlib
import pathlib
import re
import sys

RACINE = pathlib.Path(__file__).resolve().parent.parent
GAS = RACINE / 'apps_script'
MARQUE_GS = re.compile(r"^var EMPREINTE_[A-Z0-9_]+ = '[0-9a-f]*';.*$")
MARQUE_HTML = re.compile(r'^<!-- Fin du fichier .* · empreinte [0-9a-f]* -->$')
DEBUT_BLOC = '// <empreintes> — tenu à jour par outils/empreintes.py : ne pas modifier à la main'
FIN_BLOC = '// </empreintes>'


def normaliser(texte):
    """Même règle que normaliserPourEmpreinte_() côté Apps Script."""
    lignes = [l.rstrip() for l in texte.replace('\r\n', '\n').replace('\r', '\n').split('\n')]
    return '\n'.join(lignes).rstrip('\n')


def sans_marque(texte):
    lignes = normaliser(texte).split('\n')
    while lignes and (MARQUE_GS.match(lignes[-1]) or MARQUE_HTML.match(lignes[-1])):
        lignes.pop()
    return '\n'.join(lignes).rstrip('\n')


def empreinte(corps):
    return hashlib.md5(corps.encode('utf-8')).hexdigest()[:8]


def nom_variable(fichier):
    return 'EMPREINTE_' + re.sub(r'[^A-Z0-9]', '_', fichier.upper())


def marque(fichier, emp):
    if fichier.endswith('.gs'):
        return f"var {nom_variable(fichier)} = '{emp}';   // Fin du fichier {fichier} : rien après cette ligne."
    return f'<!-- Fin du fichier {fichier} · empreinte {emp} -->'


def fichiers():
    return sorted(p for p in GAS.iterdir() if p.suffix in ('.gs', '.html'))


def bloc_manifeste(attendues):
    lignes = [DEBUT_BLOC, 'var EMPREINTES_FICHIERS_ = {']
    noms = sorted(attendues)
    for i, n in enumerate(noms):
        lignes.append(f"  '{n}': '{attendues[n]}'" + (',' if i < len(noms) - 1 else ''))
    lignes += ['};', FIN_BLOC]
    return '\n'.join(lignes)


def calculer():
    """Renvoie {fichier: (nouveau_texte, ancien_texte)} pour tous les fichiers."""
    resultat, attendues = {}, {}
    for p in fichiers():
        if p.name == 'Code.gs':
            continue
        ancien = p.read_text(encoding='utf-8')
        corps = sans_marque(ancien)
        emp = empreinte(corps)
        attendues[p.name] = emp
        resultat[p.name] = (corps + '\n' + marque(p.name, emp) + '\n', ancien)
    p = GAS / 'Code.gs'
    ancien = p.read_text(encoding='utf-8')
    corps = sans_marque(ancien)
    bloc = bloc_manifeste(attendues)
    motif = re.compile(re.escape(DEBUT_BLOC) + r'.*?' + re.escape(FIN_BLOC), re.S)
    if not motif.search(corps):
        raise SystemExit('Code.gs : bloc « <empreintes> » introuvable.')
    corps = motif.sub(lambda m: bloc, corps)
    resultat['Code.gs'] = (corps + '\n' + marque('Code.gs', empreinte(corps)) + '\n', ancien)
    return resultat


def main():
    verifier = '--verifier' in sys.argv
    a_refaire = [n for n, (nouveau, ancien) in calculer().items() if nouveau != ancien]
    if verifier:
        if a_refaire:
            print('Empreintes à mettre à jour : ' + ', '.join(a_refaire))
            sys.exit(1)
        print('Empreintes à jour.')
        return
    for n, (nouveau, ancien) in calculer().items():
        if nouveau != ancien:
            (GAS / n).write_text(nouveau, encoding='utf-8')
    print(f'Empreintes : {len(a_refaire)} fichier(s) mis à jour sur {len(fichiers())}.')


def mettre_a_jour():
    """Appelé par les générateurs avant de construire un livrable."""
    for n, (nouveau, ancien) in calculer().items():
        if nouveau != ancien:
            (GAS / n).write_text(nouveau, encoding='utf-8')


if __name__ == '__main__':
    main()
