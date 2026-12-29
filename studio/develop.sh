#!/bin/bash
set -euo pipefail
dir=${1:?Specify a working directory for intermediates}
shift
mkdir -p "$dir" public/art
for mark in public/marks/*.svg; do
  inkscape "$mark" --export-width=768 --export-filename="$dir/$(basename "$mark" .svg).png"
done
blender -b -t 4 --python-exit-code 1 -P studio/covers.py -- "$dir" 780 "$@"
for cover in "$dir"/out-*.png; do
  name=$(basename "$cover" .png)
  magick "$cover" -resize 720x -quality 90 "public/art/${name#out-}.webp"
done
