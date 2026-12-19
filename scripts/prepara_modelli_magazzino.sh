#!/usr/bin/env bash
# Scarica da Poly Haven (CC0) i modelli dell'osteria della Scopa e li converte in GLB leggeri:
# mesh quantizzate, texture WebP a 1024 px.
#
#   scripts/prepara_modelli_magazzino.sh [cartella di lavoro]
#   MODELLI="a b" USCITA=assets/magazzino/altro scripts/prepara_modelli_magazzino.sh   (altri modelli, altra cartella)
#
# Serve node e npm (installa @gltf-transform/cli e sharp nella cartella di lavoro).
# Con GT=/percorso/di/gltf-transform si usa un'installazione già pronta.
set -euo pipefail
LAVORO=${1:-$(mktemp -d)}
RADICE="$(cd "$(dirname "$0")/.." && pwd)"
USCITA="$RADICE/${USCITA:-assets/magazzino/osteria}"
MODELLI=${MODELLI:-"dining_table painted_wooden_chair_02 wine_barrel_01 wine_bottles_01 jug_01 brass_goblets lantern_chandelier_01"}
mkdir -p "$LAVORO" "$USCITA"
if [ -z "${GT:-}" ]; then
    (cd "$LAVORO" && npm init -y >/dev/null && npm install --silent @gltf-transform/cli sharp)
    GT="$LAVORO/node_modules/.bin/gltf-transform"
fi
for m in $MODELLI; do
    mkdir -p "$LAVORO/$m"
    python3 - "$m" "$LAVORO/$m" <<'PY'
import json, os, sys, urllib.request
opener = urllib.request.build_opener(); opener.addheaders = [('User-Agent', 'oakvx-site-build/1.0')]; urllib.request.install_opener(opener)
nome, cartella = sys.argv[1:3]
f = json.load(urllib.request.urlopen(f'https://api.polyhaven.com/files/{nome}'))['gltf']['1k']['gltf']
def scarica(url, dest):
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    urllib.request.urlretrieve(url, dest)
scarica(f['url'], os.path.join(cartella, f'{nome}.gltf'))
for rel, v in f['include'].items():
    scarica(v['url'], os.path.join(cartella, rel))
PY
    "$GT" optimize "$LAVORO/$m/$m.gltf" "$USCITA/$m.glb" --compress quantize --texture-compress webp --texture-size "${TEX:-1024}"
done
du -ch "$USCITA"/*.glb | tail -1
