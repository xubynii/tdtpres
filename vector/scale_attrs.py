"""Give every images/svg file an intrinsic size 4x its point size (viewBox unchanged) so the slides' max-height caps
scale it exactly like the high-resolution PNGs did.   python -X utf8 -I scale_attrs.py"""
import os, re
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'images', 'svg')
for f in os.listdir(D):
    if not f.endswith('.svg'): continue
    p = os.path.join(D, f); s = open(p, encoding='utf8').read()
    m = re.search(r'<svg[^>]*viewBox="([^"]+)"', s); vb = [float(v) for v in m.group(1).split()]
    head_end = s.find('>', s.find('<svg')) + 1; head = s[:head_end]
    head = re.sub(r'\swidth="[^"]*"', ' width="%g"' % (vb[2] * 4), head, count=1)
    head = re.sub(r'\sheight="[^"]*"', ' height="%g"' % (vb[3] * 4), head, count=1)
    open(p, 'w', encoding='utf8').write(head + s[head_end:]); print(f, head[head.find('width'):head_end][:80])
