#!/usr/bin/env bash
# Final colour and alpha export for the Blender stills. Requires OIDN 2 and ImageMagick 7.
set -euo pipefail
input=$1
target=$2
quality=${3:-93}
mkdir -p "$target" "$input/work"
for file in "$input"/*.png; do
  test -f "$file" || continue
  name=$(basename "$file" .png)
  dest="$target/$name.webp"
  if [[ -s "$dest" && "$dest" -nt "$file" ]]; then continue; fi
  prefix="$input/work/$name"
  magick "$file" -alpha off -endian LSB -depth 32 "$prefix-raw.pfm"
  oidnDenoise -d cpu --threads 2 --ldr "$prefix-raw.pfm" --srgb -o "$prefix-final.pfm" > /dev/null
  magick "$prefix-final.pfm" -set colorspace sRGB \( "$file" -alpha extract \) \
    -compose CopyOpacity -composite -depth 8 -quality "$quality" "$dest"
  chmod 0644 "$dest"
  echo "Ready $dest"
done
