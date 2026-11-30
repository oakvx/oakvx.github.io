#!/usr/bin/env python3
"""Impacchetta le regole della Scopa (assets/magazzino/carte.js e scopa.js) per la Edge Function
supabase/functions/scopa: così server e sito usano le stesse funzioni. Da rilanciare se cambiano le regole."""
from pathlib import Path
R = Path(__file__).resolve().parent.parent
carte = (R / 'assets/magazzino/carte.js').read_text(encoding='utf-8')
scopa = (R / 'assets/magazzino/scopa.js').read_text(encoding='utf-8')
# solo le regole: la parte della pagina (dopo il segnaposto) non serve al server
scopa = scopa.split('    /* ---------------------------------------------------------------- pagina */')[0] + '})();\n'
carte = '\n'.join(l for l in carte.splitlines())
out = f"""// GENERATO da scripts/genera_scopa_server.py: non modificare a mano.
// deno-lint-ignore-file
const window: any = {{}};
{carte}
{scopa}
export const carte = window.OAKVX.carte;
export const scopa = window.OAKVX.scopa;
"""
(R / 'supabase/functions/scopa/regole.ts').write_text(out, encoding='utf-8')
print('scritto supabase/functions/scopa/regole.ts')
