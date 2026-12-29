"""Trace the transparent boundaries of our existing SVG decals into outlines for Blender."""
import sys,json
from pathlib import Path
import contourpy
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter1d

base=Path(sys.argv[1])
for image in base.glob('*.png'):
    if image.name.startswith(("gem-", "enamel-")):continue
    pixels=np.asarray(Image.open(image).convert('RGBA'))[:,:,3].astype(float)/255.
    height,width=pixels.shape
    outlines=contourpy.contour_generator(z=np.pad(pixels[::-1],1)).lines(.5)
    data=[]
    for outline in outlines:
        path=(outline[:-1]-.5-[width/2,height/2])/max(width,height)
        if len(path)<14:continue
        curve=gaussian_filter1d(path,1.45,mode='wrap',axis=0)
        data.append(np.around(curve[::3],6).tolist())
    image.with_suffix('.json').write_text(json.dumps(data))
