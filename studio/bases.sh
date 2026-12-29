#!/bin/bash
# Bake the glass once. The browser composites logos locally at the stored angle.
set -euo pipefail
dir=${1:?Supply an absolute scratch directory}
shift
mkdir -p "$dir" public/bases
export FORMA_BASE=1
if [[ "${EXPORT_ONLY:-0}" != 1 ]]; then
  blender -b -t 4 --python-exit-code 1 -P studio/crystal.py -- "$dir" 720 "$@"
fi
for cover in "$dir"/gem-*.png; do
  name=$(basename "$cover" .png)
  target="public/bases/${name#gem-}.webp"
  if [[ "$target" -nt "$cover" ]]; then continue; fi
  magick "$cover" -alpha off -endian LSB -depth 32 "$dir/$name-noisy.pfm"
  oidnDenoise -d cpu --threads 3 --ldr "$dir/$name-noisy.pfm" --srgb -o "$dir/$name-pass.pfm" > /dev/null
  magick "$dir/$name-pass.pfm" -set colorspace sRGB -depth 8 -quality 95 "$target"
done
python - "$dir" <<'PY'
from pathlib import Path
import json, sys
out=Path('public/bases/planes.json')
planes=json.loads(out.read_text()) if out.is_file() else {}
for path in Path(sys.argv[1]).glob('*.json'):
    if Path('public/bases/'+path.stem+'.webp').is_file():
        planes[path.stem]=json.loads(path.read_text())
out.write_text(json.dumps(planes,sort_keys=True,separators=(',',':'))+'\n')
PY
