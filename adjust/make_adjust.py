"""Build adjust.html (the adjustment page) from the board's current index.html: same pages, plus the editing layer.
    python make_adjust.py     -> ../adjust.html  (published as index.html of the "Board adjustments" artifact)
Rerun after every change to the board so the adjustment page shows the latest version.
"""
import os, re

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
src = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read()

out = re.sub(r'<title>.*?</title>', '<title>Board adjustments: Tower Design Toolkit</title>', src, count=1, flags=re.S)
out = out.replace('<link rel="stylesheet" href="css/board.css">',
                  '<link rel="stylesheet" href="css/board.css">\n<link rel="stylesheet" href="adjust/adjust.css">', 1)
out = out.replace('<script src="js/board.js"></script>',
                  '<script src="js/board.js"></script>\n<script src="adjust/adjust.js"></script>', 1)
assert 'adjust/adjust.js' in out and 'adjust/adjust.css' in out, 'index.html changed shape: hooks not found'
open(os.path.join(ROOT, 'adjust.html'), 'w', encoding='utf-8', newline='').write(out)
print('wrote', os.path.join(ROOT, 'adjust.html'))
