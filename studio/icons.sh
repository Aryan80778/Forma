#!/bin/bash
set -euo pipefail
dir=${1:?Supply an absolute directory for the renders}
mkdir -p "$dir" public/categories
blender -b -t 3 --python-exit-code 1 -P studio/categories.py -- "$dir" 216
for cover in "$dir"/cat-*.png; do
  name=$(basename "$cover" .png)
  magick "$cover" -resize 168x -quality 95 "public/categories/${name#cat-}.webp"
done
