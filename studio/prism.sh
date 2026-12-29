#!/bin/bash
# Renders are already present in public/crystal. This script is only for changing artwork.
set -euo pipefail
dir=${1:?Supply an absolute directory for scratch files}
shift
mkdir -p "$dir" public/crystal
if [[ "${EXPORT_ONLY:-0}" != 1 ]]; then
  for mark in public/marks/*.svg; do
    inkscape "$mark" --export-width=768 --export-filename="$dir/$(basename "$mark" .svg).png"
  done
  python studio/relief.py "$dir"
  blender -b -t 4 --python-exit-code 1 -P studio/crystal.py -- "$dir" 610 "$@"
fi
for cover in "$dir"/gem-*.png; do
  name=$(basename "$cover" .png)
  target="public/crystal/${name#gem-}.webp"
  if [[ "$target" -nt "$cover" ]]; then continue; fi
  magick "$cover" -alpha off -endian LSB -depth 32 "$dir/$name-noisy.pfm"
  oidnDenoise -d cpu --threads 3 --ldr "$dir/$name-noisy.pfm" --srgb -o "$dir/$name-pass.pfm" > /dev/null
  magick "$dir/$name-pass.pfm" -set colorspace sRGB -depth 8 -quality 93 "$target"
  printf '%s\n' "$target"
done
