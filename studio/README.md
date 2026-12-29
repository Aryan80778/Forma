# Store artwork

All artwork is included in the project. No art tools are needed to run the shops.

## Forma by Satyam

The home page uses the 16 pairs in `public/home/original/`. One WebP holds the 3D surface with a blank keycap. One SVG holds only the printed logo at the same camera angle. Both assets have the same 1250 × 915 frame. The card and product sheet always reuse this pair. To use a complete custom cover instead, set the offer's optional `cover` field.

For offline regeneration, the commands below run from the repository root. Use Blender 4.3 with Cycles, ImageMagick 7, Python 3 and `oidnDenoise` from Open Image Denoise 2.3.3. Use a fresh working directory for each set. A Blender-only change to a product's camera or model must be reflected in `export_vectors()` in the same script.

```sh
work="$PWD/.studio/signature"
mkdir -p "$work"/{photos,topics,facts}
python3 studio/original.py
SAMPLES=24 blender -b -t 3 --python-exit-code 1 -P studio/original.py -- "$work/photos" 1250
bash studio/polish.sh "$work/photos" public/home/original 92
blender -b -t 1 --python-exit-code 1 -P studio/categories.py -- "$work/topics" 288 signature
bash studio/polish.sh "$work/topics" public/home/signature 96
SAMPLES=34 blender -b -t 1 --python-exit-code 1 -P studio/hardware.py -- "$work/facts" 208 calendar link ticket invite instant clock
bash studio/polish.sh "$work/facts" public/home/signature 94
```

For a single photo append a key such as `plus` to the Blender command after 1250. `studio/covers.py` holds the original lighting and surface recipes. The extra Music offer and the positioning of the coils for Gemini and Notion are in `original.py`. The original category geometry is in `categories.py`, including the new coral version of All. The individual product logos are independent of the store wordmark.

The hand-drawn small f in `public/home/signature/initial.svg` matches the first letter of `forma.svg`. The seller's name is text in `Wordmark` in `src/home/Home.tsx` and in the page titles. The white header is rendered in CSS. No 3D software is shipped with the customer page.

## Earlier Forma homepage artwork

These reference commands reproduce the older images and folded header used in earlier design rounds. The current homepage uses the original covers and separate SVGs described above.

To make the original full-resolution photographs from the local brand outlines, run the following from the repository root with the dependencies described below.

```sh
work="$PWD/.studio/home"
mkdir -p "$work"/{marks,prints,icons,sky}
for id in openai claude gemini spotify applemusic figma cursor perplexity notion firefly copilot youtube dropbox; do
  inkscape "public/marks/$id.svg" --export-width=768 --export-filename="$work/marks/$id.png"
done
python studio/relief.py "$work/marks"
OUTPUT="$work/prints" SAMPLES=16 blender -b -t 3 --python-exit-code 1 -P studio/storefront.py -- "$work/marks" 704
OUTPUT="$work/icons" SAMPLES=26 blender -b -t 3 --python-exit-code 1 -P studio/store_art.py -- "$work/marks" 260 link code invite
OUTPUT="$work/icons" SAMPLES=26 blender -b -t 3 --python-exit-code 1 -P studio/store_art.py -- "$work/marks" 616 tags
OUTPUT="$work/sky" SAMPLES=10 blender -b -t 3 --python-exit-code 1 -P studio/store_art.py -- "$work/marks" 1100 header
```

The transparent icons were exported at 174px wide and the tags at 500px with WebP quality 93. The opaque sets were denoised using Open Image Denoise in sRGB mode as in `porcelain.sh`. They use WebP quality 93 for the covers and 89 for the sky.

## Earlier interactive Forma

The shop uses the finished covers in `public/porcelain`. For offline regeneration only, use Blender 4.3, Inkscape, ImageMagick 7 and the Python and Open Image Denoise dependencies listed under Prism artwork below. Run from the project root. Append artwork keys such as `gemini notion` to limit the render.

```sh
bash studio/porcelain.sh "$PWD/.studio/porcelain"
```

`porcelain.py` combines the original sculpted surfaces in `covers.py` with a glazed rim and relief logos from `crystal.py`. The script writes 768 × 564 WebP images. No compositing runs in the storefront.

These commands rebuild the four small icons used for the empty bag, saved items, search and the demo confirmation. The lighting comes from `categories.py`.

```sh
mkdir -p .studio/states public/states
blender -b -t 3 --python-exit-code 1 -P studio/feedback.py -- "$PWD/.studio/states" 260
for name in bag saved success search; do
  magick ".studio/states/$name.png" -resize 216x -quality 91 "public/states/$name.webp"
done
```

## Earlier covers

The optional scripts use Blender 4.3 with Cycles, Inkscape and ImageMagick 7. From the project directory, use the following commands to regenerate the WebP images.

```sh
bash studio/develop.sh "$PWD/.studio/forma"
bash studio/icons.sh "$PWD/.studio/icons"
bash studio/make-light.sh "$PWD/.studio/sola"
WIDE=1 bash studio/make-light.sh "$PWD/.studio/sola"
```

The two cover scripts accept optional artwork keys after the working directory, such as `plus claude`. Forma uses rounded keycaps and modeled surfaces. Sola uses a separate paper sculpture and enamel medallion for each offer. The wider Sola camera centers the sculpture in the detail sheet. Clear cached PNG decals in the working directory after changing a source mark.

## Forma V2

The store ships with 16 finished covers. The editor combines any new mark with a pre-rendered glass base and its projection from `public/bases/planes.json`. Only the optional first command needs Blender and the denoiser below. Run from the repository root with Node 24 and the Chromium used by the Playwright tests.

```sh
bash studio/bases.sh "$PWD/.studio/blank"
node studio/bake.mjs
```

Both scripts accept a subset of keys, such as `plus claude`. The second runs the exact Card Studio compositor against the local vector marks and writes each finished WebP. Set CHROMIUM_PATH for a system Chromium. Keep the geometry and projection together when changing artwork.

## Prism artwork

Install NumPy, Pillow, SciPy and contourpy for the system Python. Make the Intel Open Image Denoise 2.3.3 executable `oidnDenoise` available on PATH. From the project directory run the command below. Append keys such as `plus claude` to render a subset.

```sh
bash studio/prism.sh "$PWD/.studio/prism"
```

`relief.py` traces logo outlines. `crystal.py` extrudes the marks and renders the glass blocks and sculpted backdrops using Cycles. The shell script denoises the images and writes one WebP file per offer into `public/crystal`. The store reuses each image at three sizes. The card colors in `src/prism.css` continue each scene behind the type.

## Brand marks

The vector marks are already in `public/marks/`. To regenerate those files from their original packages, run the following first.

```sh
npm install --prefix .studio @lobehub/icons-static-svg@1.107.0 simple-icons@16.41.0
node studio/marks.mjs .studio/node_modules
```

The studio library uses [Lobe Icons](https://icons.lobehub.com) and [Simple Icons](https://simpleicons.org/). Entries with a string key in `marks.mjs` use Lobe Icons. Entries with a zero use Simple Icons. Trademarks remain with their owners. The offers are fictional. No brand endorsement is implied. See `notices/` for licenses.

To add another bundled logo, save its standalone SVG under `public/marks` and add a name, ID, category and preferred finish in `src/maker/logos.ts`. Update the optional generator when the asset comes from one of the packages. Rebuild the compact silhouette index with `node studio/bake.mjs --index`. This command uses the same Chromium and Canvas rasterization as the cover exporter. The index stores a 24-pixel binary shape and an average color per asset. It enables local matching without downloading 48 original files on every upload.

Test one wide and one tightly cropped upload on mobile. Image matching is conservative. Automatic symbol isolation needs a visible gap. Uncertain cases should remain editable with the original image and the manual crop controls. The store requires no regenerating or editing of its offers when a new logo is only for the Studio.
