#!/usr/bin/env python3
"""Disegna le fiche del Magazzino in SVG (assets/magazzino/arte/fiche-<valore>.svg),
con gli stessi colori delle fiche 3D dei tavoli (COLORI_FICHE in assets/magazzino/scena3d.js):
bordo con gli intarsi, anello tratteggiato, disco centrale col valore, un filo di luce.

Uso: python3 scripts/genera_fiche.py"""
import math
import re
from pathlib import Path

RADICE = Path(__file__).resolve().parents[1]
USCITA = RADICE / 'assets' / 'magazzino' / 'arte'


def colori():
    """Legge COLORI_FICHE da scena3d.js, così le due versioni non si separano."""
    js = (RADICE / 'assets' / 'magazzino' / 'scena3d.js').read_text(encoding='utf-8')
    riga = re.search(r'COLORI_FICHE = \{(.*?)\};', js).group(1)
    return {int(v): (a, b) for v, a, b in re.findall(r"(\d+): \['(#[0-9a-fA-F]+)', '(#[0-9a-fA-F]+)'\]", riga)}


def fiche(valore, base, righe):
    c, R = 50, 48
    intarsi = []
    for i in range(8):
        a = i * 45
        intarsi.append(f'<rect x="44" y="2" width="12" height="15" rx="1.5" transform="rotate({a} 50 50)"/>')
    tacche = []
    for i in range(24):
        a = math.radians(i * 15 + 7.5)
        x1, y1 = c + 30 * math.cos(a), c + 30 * math.sin(a)
        x2, y2 = c + 33 * math.cos(a), c + 33 * math.sin(a)
        tacche.append(f'<line x1="{x1:.2f}" y1="{y1:.2f}" x2="{x2:.2f}" y2="{y2:.2f}"/>')
    testo = f'{valore // 1000}K' if valore >= 1000 else str(valore)
    misura = 22 if len(testo) <= 1 else 20 if len(testo) == 2 else 16
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100" role="img" aria-label="Fiche da {valore}">
<defs>
<radialGradient id="l" cx="35%" cy="28%" r="75%"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".22"/></radialGradient>
</defs>
<circle cx="50" cy="51.5" r="{R}" fill="#000" opacity=".25"/>
<circle cx="{c}" cy="{c}" r="{R}" fill="{base}"/>
<g fill="{righe}">{''.join(intarsi)}</g>
<circle cx="{c}" cy="{c}" r="{R - 0.6}" fill="none" stroke="#000" stroke-opacity=".25" stroke-width="1.2"/>
<circle cx="{c}" cy="{c}" r="34" fill="none" stroke="{righe}" stroke-width="2.2" stroke-dasharray="4.4 3.1"/>
<circle cx="{c}" cy="{c}" r="28.5" fill="{base}" stroke="#000" stroke-opacity=".18" stroke-width="1"/>
<g stroke="{righe}" stroke-width="1.4" stroke-opacity=".7">{''.join(tacche)}</g>
<text x="{c}" y="{c}" dy=".35em" text-anchor="middle" font-family="'Magazzino', 'Arial Black', Arial, sans-serif" font-weight="800" font-size="{misura}" fill="{righe}" letter-spacing="-.5">{testo}</text>
<circle cx="{c}" cy="{c}" r="{R}" fill="url(#l)"/>
</svg>
'''


def main():
    tavolozza = colori()
    tavolozza.setdefault(1000, ('#d8b45a', '#16120e'))   # la fiche "1K" dei 1.000 gettoni iniziali
    for v, (a, b) in sorted(tavolozza.items()):
        p = USCITA / f'fiche-{v}.svg'
        p.write_text(fiche(v, a, b), encoding='utf-8')
        print(p.relative_to(RADICE))


if __name__ == '__main__':
    main()
