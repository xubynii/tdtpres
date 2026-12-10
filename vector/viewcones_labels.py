"""s28, eighth review: remove the sky fill (the one embedded PNG strip at the top) so the dotted page shows through;
'North Shore mountains' much smaller (x .45), 'Queen Elizabeth Park' smaller (x .65), each about its own centre."""
import re, shutil, os
p = 'C:/Users/sinnie/OneDrive/Desktop/tdt-board/images/svg/b4-viewcones.svg'
bk = 'C:/Users/sinnie/OneDrive/Desktop/tdt-board/backup-v25-before-r8/b4-viewcones.svg'
if not os.path.exists(bk): shutil.copy(p, bk)
s = open(bk, encoding='utf-8').read()
n0 = len(s)
s, k = re.subn(r'<image x="0" y="0" width="777" height="132"[^>]*/>', '', s, count=1)
assert k == 1, 'sky image not found'
RX = re.compile(r'(<use data-text="[^"]*" xlink:href="#font_301_\d+" transform="matrix\()11\.97,0,0,-11\.97,([\d.]+),([\d.]+)(\)" fill="#202937" />)')
uses = RX.findall(s)
lines = {}
for pre, x, y, post in uses: lines.setdefault(y, []).append(float(x))
SC = {'316.2251': 0.45, '40.24759': 0.45}   # ninth review: the park label the same size as North Shore mountains
cen = {y: (min(xs) + max(xs) + 6) / 2 for y, xs in lines.items()}
print({y: (len(xs), round(cen[y], 1)) for y, xs in lines.items()})
def sub(m):
    pre, x, y, post = m.groups()
    k = SC.get(y)
    if not k: return m.group(0)
    c = cen[y]; nx = c + (float(x) - c) * k
    ny = float(y) if y == '316.2251' else 66.0   # ninth review: North Shore label lowered to the pin (about 13% down the page)
    return f'{pre}{11.97 * k:.4f},0,0,{-11.97 * k:.4f},{nx:.4f},{ny}{post}'
s, k = RX.subn(sub, s)
CL = '<clipPath id="clip_302">\n<path d="M335.23 43.92H456.42V30.27H335.23Z" />'
assert CL in s
s = s.replace(CL, '<clipPath id="clip_302">\n<path d="M300 76H500V30H300Z" />')   # the label's clip box follows it down
print('glyphs', k, 'bytes', n0, '->', len(s))
open(p, 'w', encoding='utf-8', newline='').write(s)
