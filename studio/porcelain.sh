#!/bin/bash
# Optional offline art build. The store only requests the finished WebP covers.
set -euo pipefail
dir=${1:?Specify an absolute scratch directory for Blender}
shift
mkdir -p "$dir/marks" public/porcelain
if [[ "${REUSE_MARKS:-0}" != 1 ]]; then
  for id in openai claude gemini spotify figma cursor perplexity notion firefly copilot youtube replit dropbox; do
    inkscape "public/marks/$id.svg" --export-width=768 --export-filename="$dir/marks/$id.png"
  done
  python studio/relief.py "$dir/marks"
fi
if [[ "${EXPORT_ONLY:-0}" != 1 ]]; then
  blender -b -t 3 --python-exit-code 1 -P studio/porcelain.py -- "$dir/marks" 768 "$@"
fi
for photo in "$dir"/marks/enamel-*.png; do
  name=$(basename "$photo" .png)
  target="public/porcelain/${name#enamel-}.webp"
  if [[ "$target" -nt "$photo" ]]; then continue; fi
  magick "$photo" -alpha off -endian LSB -depth 32 "$dir/noisy.pfm"
  oidnDenoise -d cpu --threads 2 --ldr "$dir/noisy.pfm" --srgb -o "$dir/clean.pfm" > /dev/null
  magick "$dir/clean.pfm" -set colorspace sRGB -depth 8 -quality 92 "$target"
  printf 'Exported %s\n' "$target"
done
