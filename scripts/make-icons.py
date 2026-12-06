"""Regenerate the original app mark and launcher PNGs with Pillow."""
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent / 'src' / 'icons'
ROOT.mkdir(parents=True, exist_ok=True)


def bubble(draw, offset, box):
    x, y = offset
    def points(items):
        return [(int(x + px * box), int(y + py * box)) for px, py in items]
    draw.rounded_rectangle((*points([(0.0, 0.0)])[0], *points([(1.0, 0.78)])[0]),
                           radius=int(box * .21), fill='#effaf6')
    draw.polygon(points([(0.14, .67), (.10, .98), (.41, .74)]), fill='#effaf6')
    for start, end, ratio in [(.23, .76, .29), (.23, .59, .48)]:
        draw.rounded_rectangle((*points([(start, ratio)])[0], *points([(end, ratio + .075)])[0]),
                               radius=int(box * .04), fill='#0a624e')


for name, size, mark_size in [('icon-192', 192, .57), ('icon-512', 512, .57),
                              ('maskable-512', 512, .50), ('apple-touch', 180, .58), ('mark', 84, .59)]:
    canvas = Image.new('RGB', (size * 3, size * 3), '#0a624e')
    box = size * 3 * mark_size
    start = (size * 3 - box) / 2
    bubble(ImageDraw.Draw(canvas), (start, start), box)
    canvas.resize((size, size), Image.Resampling.LANCZOS).save(ROOT / (name + '.png'), optimize=True)

