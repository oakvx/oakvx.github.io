#!/usr/bin/env bash
# Rigenera three.core.min.js e three.module.min.js in gioco/vendor/three/ dai file non minificati
# (il pacchetto npm di three non li contiene più). Da rilanciare quando si aggiorna three.
# Serve npx (scarica esbuild al volo).
set -euo pipefail
V="$(cd "$(dirname "$0")/.." && pwd)/gioco/vendor/three"
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
E=(npx --yes esbuild@0.25 --minify --format=esm --legal-comments=inline --target=es2020)
"${E[@]}" "$V/three.core.js" --outfile="$V/three.core.min.js" --log-level=warning
sed "s#'./three.core.js'#'./three.core.min.js'#g" "$V/three.module.js" > "$T/three.module.js"
"${E[@]}" "$T/three.module.js" --outfile="$V/three.module.min.js" --log-level=warning
ls -l "$V"/*.min.js
