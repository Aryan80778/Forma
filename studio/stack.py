"""Three enamel samples for the 'All' category, lit like the original set."""
import os
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from categories import group, keycap, material, photograph

def stack():
    mount = group((-55, -5, 0))
    for i, colour in enumerate(('fe5084', 'ffac27', '346aff')):
        tile = keycap(3.06, .52, .209, .69, material(colour, .24, .1, .32))
        tile.parent = group((0, 0, 42), (0, 0, (i - 1) * .81), mount)

photograph('stack', stack, 4.54)
