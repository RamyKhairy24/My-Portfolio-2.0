"""Traces the RK logo PNG into crisp SVG vectors (public/brand/rk-mark.svg, rk-logo.svg).
Usage: python scripts/trace-logo.py "<path to ramy_khairy_logo_transparent.png>" """
import sys
import numpy as np
import potrace
from PIL import Image

SRC = sys.argv[1]
im = Image.open(SRC).convert('RGBA')
original_alpha = np.array(im.split()[3])
px = im.load()
# remove the underline pieces that touch the K stem (same cleanup as the PNG mark)
for y in range(1176, 1187):
    for x in range(0, 778):
        px[x, y] = (0, 0, 0, 0)
alpha = np.array(im.split()[3])


def trace(region, pad=20, source=None):
    x0, y0, x1, y1 = region
    a = (alpha if source is None else source)[y0:y1, x0:x1] > 127
    m = 4  # empty margin so no shape touches the bitmap edge
    a = np.pad(a, m, constant_values=False)
    bm = potrace.Bitmap(~a)  # potracer treats False as ink
    pad -= m
    plist = bm.trace(turdsize=4, alphamax=1.0, opticurve=True, opttolerance=0.2)
    parts = []
    for curve in plist:
        sp = curve.start_point
        d = [f'M{sp.x + pad:.1f} {sp.y + pad:.1f}']
        for seg in curve.segments:
            if seg.is_corner:
                d.append(f'L{seg.c.x + pad:.1f} {seg.c.y + pad:.1f}L{seg.end_point.x + pad:.1f} {seg.end_point.y + pad:.1f}')
            else:
                d.append(
                    f'C{seg.c1.x + pad:.1f} {seg.c1.y + pad:.1f} {seg.c2.x + pad:.1f} {seg.c2.y + pad:.1f} {seg.end_point.x + pad:.1f} {seg.end_point.y + pad:.1f}'
                )
        d.append('Z')
        parts.append(''.join(d))
    w, h = x1 - x0 + 2 * pad, y1 - y0 + 2 * pad
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}">'
        f'<path fill="#000" fill-rule="evenodd" d="{"".join(parts)}"/></svg>\n'
    )


def bbox(y0, y1, source=None):
    rows = (alpha if source is None else source)[y0:y1]
    cols = np.where(rows.max(axis=0) > 20)[0]
    return int(cols.min()), int(cols.max()) + 1


# monogram only (letters), rows 508-1205; columns from the letter area above the underline
mx0, _ = bbox(508, 1150)
# right edge: include the K's leg (rows down to 1205) but not the right-hand underline (x >= 1230)
cols = np.where(alpha[508:1205, :1230].max(axis=0) > 20)[0]
mx1 = int(cols.max()) + 1
open('public/brand/rk-mark.svg', 'w').write(trace((mx0, 508, mx1, 1205)))
# full logo: monogram + underline + name
fx0, fx1 = bbox(508, 1378, original_alpha)
open('public/brand/rk-logo.svg', 'w').write(trace((fx0 - 10, 498, fx1 + 10, 1388), pad=0, source=original_alpha))
print('mark', mx0, mx1, 'logo', fx0, fx1)
