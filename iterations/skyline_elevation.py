"""Elevation of the Downtown Vancouver skyline, seen from the south (Queen Elizabeth Park side), for the Rossi page.
Data: City of Vancouver open data, building footprints 2009 (roof and base elevations, metres above sea level),
limited to the Downtown local area. Each building is drawn from its ground to its roof elevation across its
east-west extent; nearer (more southern) buildings are drawn over farther ones. No vertical exaggeration.
    python -I skyline_elevation.py   -> ../images/skyline-elev.png (transparent cut-out) + skyline-elev.json (numbers used)
"""
import json, math, os
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
COV = r'C:\Users\sinnie\OneDrive\Desktop\downtown-axo\data\cov'
OUT = os.path.join(os.path.dirname(HERE), 'images', 'skyline-elev.png')
PX = 0.9          # pixels per metre in the PNG
SS = 3            # supersampling
INK, PAPER = (23, 36, 44, 255), (255, 255, 255, 255)
MIN_H = 6         # ignore sheds and kiosks (height above ground, m)


def rings(geom):
    if geom['type'] == 'Polygon':
        return [geom['coordinates'][0]]
    if geom['type'] == 'MultiPolygon':
        return [p[0] for p in geom['coordinates']]
    return []


def inside(pt, ring):
    x, y = pt; c = False; j = len(ring) - 1
    for i in range(len(ring)):
        xi, yi = ring[i][:2]; xj, yj = ring[j][:2]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi + 1e-15) + xi:
            c = not c
        j = i
    return c


areas = json.load(open(os.path.join(COV, 'local-area-boundary.geojson'), encoding='utf-8'))['features']
dt = [r for f in areas if (f['properties'].get('name') or '').lower() == 'downtown' for r in rings(f['geometry'])]
assert dt, 'Downtown local area not found'
lat0 = 49.28; kx, ky = 111320 * math.cos(math.radians(lat0)), 110540

blds = json.load(open(os.path.join(COV, 'building-footprints-2009.geojson'), encoding='utf-8'))['features']
items = []
for f in blds:
    p = f['properties']; g = p.get('geo_point_2d') or {}
    if p.get('topelev_m') is None or p.get('baseelev_m') is None or (p.get('hgt_agl') or 0) < MIN_H:
        continue
    if not any(inside((g['lon'], g['lat']), r) for r in dt):
        continue
    for ring in rings(f['geometry']):
        xs = [pt[0] * kx for pt in ring]; ys = [pt[1] * ky for pt in ring]
        items.append((min(xs), max(xs), sum(ys) / len(ys), p['baseelev_m'], p['topelev_m']))

x0 = min(i[0] for i in items); x1 = max(i[1] for i in items)
z0 = min(i[3] for i in items); z1 = max(i[4] for i in items)
W, H = int((x1 - x0) * PX * SS) + 8, int((z1 - z0 + 4) * PX * SS) + 8
im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); dr = ImageDraw.Draw(im)
lw = max(1, round(0.9 * SS))
# far (north, larger y) first, near (south) last: seen from the south
for a, b, y, base, top in sorted(items, key=lambda i: -i[2]):
    X0 = (a - x0) * PX * SS + 4; X1 = (b - x0) * PX * SS + 4
    Y0 = (z1 - top) * PX * SS + 4; Y1 = (z1 - base) * PX * SS + 4
    dr.rectangle([X0, Y0, X1, Y1], fill=PAPER, outline=INK, width=lw)
dr.line([(0, H - 4), (W, H - 4)], fill=INK, width=lw * 2)
im = im.resize((W // SS, H // SS), Image.LANCZOS)
im.save(OUT, optimize=True)
# the same elevation as vector SVG (one rect per building, same order, same ink), ../images/svg/skyline-elev.svg
sw, sh = W / SS, H / SS
svg = ['<svg xmlns="http://www.w3.org/2000/svg" width="%.1f" height="%.1f" viewBox="0 0 %.1f %.1f">' % (sw, sh, sw, sh),
       '<g fill="#fff" stroke="#17242c" stroke-width="0.9" stroke-linejoin="miter">']
for a, b, y, base, top in sorted(items, key=lambda i: -i[2]):
    X0 = (a - x0) * PX + 4 / SS; X1 = (b - x0) * PX + 4 / SS
    Y0 = (z1 - top) * PX + 4 / SS; Y1 = (z1 - base) * PX + 4 / SS
    svg.append('<rect x="%.2f" y="%.2f" width="%.2f" height="%.2f"/>' % (X0, Y0, max(X1 - X0, 0.3), max(Y1 - Y0, 0.3)))
svg.append('</g><path d="M0 %.2fH%.2f" stroke="#17242c" stroke-width="1.8"/></svg>' % (sh - 4 / SS, sw))
svg_out = os.path.join(os.path.dirname(HERE), 'images', 'svg', 'skyline-elev.svg')
os.makedirs(os.path.dirname(svg_out), exist_ok=True)
open(svg_out, 'w', encoding='utf-8').write('\n'.join(svg))
print(svg_out, len(items), 'rects')
tall = sorted(items, key=lambda i: -(i[4] - i[3]))[:3]
json.dump({'buildings': len(items), 'width_m': round(x1 - x0), 'roof_max_m_asl': round(z1, 1),
           'tallest_above_ground_m': [round(t[4] - t[3], 1) for t in tall], 'px_per_m': PX},
          open(os.path.join(HERE, 'skyline-elev.json'), 'w'), indent=1)
print(OUT, im.size, len(items), 'buildings', round(x1 - x0), 'm wide, roofs to', round(z1, 1), 'm asl')
