#!/bin/bash
set -euo pipefail
dir=${1:?Supply an absolute path for intermediate textures}
shift
mkdir -p "$dir" public/medals public/categories
for mark in public/marks/*.svg; do
  destination="$dir/$(basename "$mark" .svg).png"
  if [[ ! -e "$destination" ]]; then inkscape "$mark" --export-width=768 --export-filename="$destination"; fi
done
if [[ "${WIDE:-0}" == 1 ]]; then
  mkdir -p public/detail
  blender -b -t 4 --python-exit-code 1 -P studio/medals.py -- "$dir" 880 "$@"
  for cover in "$dir"/detail-*.png; do
    name=$(basename "$cover" .png)
    magick "$cover" -resize 840x -quality 90 "public/detail/${name#detail-}.webp"
  done
  exit
fi
blender -b -t 4 --python-exit-code 1 -P studio/medals.py -- "$dir" 640 "$@"
for cover in "$dir"/medal-*.png; do
  name=$(basename "$cover" .png)
  magick "$cover" -resize 600x -quality 89 "public/medals/${name#medal-}.webp"
done
