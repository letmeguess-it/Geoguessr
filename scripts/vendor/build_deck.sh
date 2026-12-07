#!/bin/sh
# Rebuilds site/deck.min.js (the deck.gl layers the globe uses, as the browser global window.deck) and its licence file.
# The website has no build step: this runs once, by hand, when deck.gl is upgraded, and both outputs are committed.
# Needs Node 18+ and network access to npm. Run from the repository root:  sh scripts/vendor/build_deck.sh
set -eu
V=9.4.2
ROOT=$(pwd); T=$(mktemp -d)
cp scripts/vendor/deck_entry.js "$T/entry.js"
cd "$T"
npm init -y >/dev/null
npm i --silent "@deck.gl/core@$V" "@deck.gl/layers@$V" "@deck.gl/maplibre@$V" esbuild@0
npx esbuild entry.js --bundle --minify --format=iife --global-name=deck --target=es2020 --legal-comments=none \
  --metafile=meta.json --outfile="$ROOT/site/deck.min.js"
# one licence text per bundled package
node -e '
const fs = require("fs"), m = require("./meta.json"), seen = new Map();
for (const f of Object.keys(m.inputs)) { const x = f.match(/node_modules\/((?:@[^/]+\/)?[^/]+)/); if (x) seen.set(x[1], 1); }
let out = "deck.min.js bundles these packages (built by scripts/vendor/build_deck.sh). Their licences follow.\n" +
  "Packages marked MIT that ship no licence file of their own (the vis.gl packages: @deck.gl, @luma.gl, @loaders.gl, @math.gl, @probe.gl) are under this MIT licence, copyright vis.gl contributors:\n\n" +
  "Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the \"Software\"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:\n\n" +
  "The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.\n\n" +
  "THE SOFTWARE IS PROVIDED \"AS IS\", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.\n";
for (const p of [...seen.keys()].sort()) {
  const d = "node_modules/" + p, j = require("./" + d + "/package.json");
  const lf = fs.readdirSync(d).find((n) => /^(licen[cs]e|copying)/i.test(n));
  out += "\n==== " + p + "@" + j.version + " (" + j.license + ") ====\n" + (lf ? fs.readFileSync(d + "/" + lf, "utf8").trim() : "Licence: " + j.license + " (no licence file in the package; see the MIT text at the top)") + "\n";
  const nf = fs.readdirSync(d).find((n) => /^notice/i.test(n)); if (nf) out += "\n" + fs.readFileSync(d + "/" + nf, "utf8").trim() + "\n";
}
fs.writeFileSync(process.argv[1], out);' "$ROOT/site/deck.min.LICENSE.txt"
cd "$ROOT"; rm -rf "$T"
ls -l site/deck.min.js site/deck.min.LICENSE.txt
