# Draws the app icons (icon-192.png, icon-512.png, apple-touch-icon.png): a line of sessions climbing, and the
# last point is a note. Run from the repo root: python tools/make-icons.py   (needs Pillow)
from PIL import Image, ImageDraw

BG, GRID, LINE, DOT, NOTE = (15, 20, 26), (38, 50, 67), (110, 160, 255), (110, 160, 255), (111, 220, 146)
# Everything is on a 0..1 square, kept inside the middle 80%: the safe zone of a maskable icon.
POINTS = [(0.20, 0.70), (0.37, 0.60), (0.52, 0.64), (0.68, 0.44)]

def draw(size):
    S = size * 4
    im = Image.new('RGB', (S, S), BG)
    d = ImageDraw.Draw(im)
    p = lambda v: v * S
    for y in (0.34, 0.50, 0.66, 0.82):  # the chart's lines
        d.line([(p(0.14), p(y)), (p(0.86), p(y))], fill=GRID, width=max(1, round(S * 0.008)))
    pts = [(p(x), p(y)) for x, y in POINTS]
    w = round(S * 0.034)
    d.line(pts, fill=LINE, width=w, joint='curve')
    for x, y in pts[:-1]:
        r = S * 0.036
        d.ellipse([x - r, y - r, x + r, y + r], fill=DOT, outline=BG, width=round(S * 0.012))
    # the last session: a quarter note, its head on the line's end
    x, y = pts[-1]
    rx, ry = S * 0.085, S * 0.064
    head = Image.new('L', (S, S), 0)
    ImageDraw.Draw(head).ellipse([S / 2 - rx, S / 2 - ry, S / 2 + rx, S / 2 + ry], fill=255)
    head = head.rotate(22, resample=Image.BICUBIC)
    ring = Image.new('L', (S, S), 0)
    ImageDraw.Draw(ring).ellipse([S / 2 - rx * 1.22, S / 2 - ry * 1.28, S / 2 + rx * 1.22, S / 2 + ry * 1.28], fill=255)
    ring = ring.rotate(22, resample=Image.BICUBIC)
    off = (round(x - S / 2), round(y - S / 2))
    im.paste(BG, off, ring)
    sw = S * 0.026
    sx = x + rx * 0.86
    d.rounded_rectangle([sx - sw, y - S * 0.30, sx, y - S * 0.01], radius=sw / 2, fill=NOTE)
    im.paste(NOTE, off, head)
    return im.resize((size, size), Image.LANCZOS)

for name, size in (('icon-192.png', 192), ('icon-512.png', 512), ('apple-touch-icon.png', 180)):
    draw(size).save(name)
    print(name)
