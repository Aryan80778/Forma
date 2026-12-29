// Run from the project root with Node and ImageMagick 7. The site only loads
// the WebP for its layout. No canvas, script, or animation runs for this texture.
import { execFileSync } from 'node:child_process'

const palette = [
  [255,247,237], [255,208,146], [255,162,113], [255,100,111],
  [255,106,159], [219,94,206], [158,91,232], [237,211,255],
]
const white = [255,255,255]
const clamp = t => Math.min(1, Math.max(0, t))
const smooth = x => { const t = clamp(x); return t*t*(3-2*t) }
const bell = (t,w) => Math.exp(-t*t/(w*w))
const mix = (a,b,t) => a.map((n,i) => n + (b[i]-n)*t)
function color(t) {
  const point = clamp(t) * (palette.length-1)
  const i = Math.min(palette.length-2, Math.floor(point))
  return mix(palette[i], palette[i+1], point-i)
}

// Two sweeps leave a quiet zone behind desktop search. One on the phone
// leaves the wordmark on a warm white field. Sample several times per CSS px.
function render(name, width, height, wide) {
  const pixels = Buffer.alloc(width*height*3)
  let seed = 481
  for (let j=0; j<height; j++) {
    const y = j / height
    for (let i=0; i<width; i++) {
      const x = i/width
      const u = wide ? (x-.5)*2.25 : x-.5
      const d = wide
        ? y - .02 + (Math.abs(u)-.53)*3.48 + .34*Math.sin(11.5*u-1.42)
        : y - .18 + u*1.75 + .31*Math.sin(u*9.5-.54)
      const envelope = wide ? .58 * (.16+.84*bell(d,.98)) : .71 * smooth((x-.2)*2.56)
      const intensity = envelope * smooth((1.05-y)*1.7)
      const hue = .425+d*.33+.28*(x-.58)
      const phase = ((d/.295+.4)%1+1)%1
      const edge = bell(phase-.93,.05)*.28 + bell(phase-.98,.015)*.25
      const light = clamp(.45+.545*(1-phase)**1.85-.16*bell(phase-.72,.13)+.12*bell(phase-.015,.025)-edge)
      const grain = ((seed = seed*16807%2147483647)/2147483647-.5)*5
      const dye = (light*.8+.24) * intensity * (.55+.45*bell(d,1.03))
      const base = mix([255,253,251], color(hue), dye)
      const sheen = mix(base, white, .22*edge+.15*bell(phase-.68,.09))
      const rgb = mix(sheen, white, smooth((y-.28)*1.43)*.88)
      for (let k=0; k<3; k++)
        pixels[3*(j*width+i)+k] = Math.min(255,Math.round(rgb[k]+grain*intensity))
    }
  }
  execFileSync('magick', ['-size', width+'x'+height, '-depth','8','rgb:-',
    '-quality','92','public/home/'+name+'.webp'], { input: pixels })
}
render('ribbon', 1368, 384, false)
render('ribbon-wide', 2880, 310, true)
