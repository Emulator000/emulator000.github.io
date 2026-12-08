"""Draws the favicon: "DC" in Besley, as outlines on the dark tile. Run: python3 scripts/favicon.py"""
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen

font = instancer.instantiateVariableFont(TTFont('public/fonts/besley-latin.woff2'), {'wght': 700})
cmap, glyphs, hmtx = font.getBestCmap(), font.getGlyphSet(), font['hmtx']
upm = font['head'].unitsPerEm

# Measure the pair, then fit it into the 64 tile with an even margin.
bounds = BoundsPen(glyphs)
x = 0
for ch in 'DC':
    glyphs[cmap[ord(ch)]].draw(TransformPen(bounds, (1, 0, 0, -1, x, 0)))
    x += hmtx[cmap[ord(ch)]][0] - 40
x0, y0, x1, y1 = bounds.bounds
scale = 40 / max(x1 - x0, y1 - y0)
dx = 32 - (x0 + x1) / 2 * scale
dy = 32 - (y0 + y1) / 2 * scale

paths = []
x = 0
for ch, fill in (('D', '#F0B055'), ('C', '#F0B055')):
    pen = SVGPathPen(glyphs, ntos=lambda v: f'{v:.1f}'.rstrip('0').rstrip('.'))
    glyphs[cmap[ord(ch)]].draw(TransformPen(pen, (scale, 0, 0, -scale, dx + x * scale, dy)))
    paths.append(f'<path fill="{fill}" d="{pen.getCommands()}"/>')
    x += hmtx[cmap[ord(ch)]][0] - 40

svg = (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">'
    '<rect width="64" height="64" rx="14" fill="#1D1C22"/>' + ''.join(paths) + '</svg>\n'
)
open('public/favicon.svg', 'w').write(svg)
print(len(svg), 'bytes')
