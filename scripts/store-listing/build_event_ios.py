#!/usr/bin/env python3
"""
Builds the artwork for the "New Year, in weeks" in-app event (App Store Connect > Events).

  python3 scripts/store-listing/build_event_ios.py

Reads   docs/brand/ember-mascot/hero.webp            Ember, 1254 x 1254, the sharpest pose we have
Writes  docs/store-listing/event/new-year-card-1920x1080.png     Event card, landscape 16:9
        docs/store-listing/event/new-year-detail-1080x1920.png   Event details page, portrait 9:16

Sizes from Apple's In-App Event media specifications (developer.apple.com/help/app-store-connect/
reference/in-app-event-media-and-audio-specifications): card 1920 x 1080, details page 1080 x 1920,
JPEG or PNG. The art has no words on purpose: the store prints the event name and description next to
it, and words baked into an image cannot be translated. One idea: a new year is 52 empty weeks, and
the first one is lit.

Only Pillow is needed.
"""

import os
import sys

from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
sys.path.insert(0, os.path.join(ROOT, 'scripts', 'ember'))
from build_mascot_assets import cut, tight  # noqa: E402  (the same cut-out the app's poses use)

OUT = os.path.join(ROOT, 'docs', 'store-listing', 'event')
BG = (14, 14, 16)
ORANGE = (232, 124, 32)
EMBER_GLOW = (255, 150, 60)
DIM = (46, 46, 52)
FIRST = (255, 196, 120)

WEEKS = 52
COLS = 13  # 13 columns x 4 rows = 52 weeks


def glow(size, center, radius, color, strength):
    """A soft round light, composited on a transparent layer."""
    layer = Image.new('RGBA', size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    cx, cy = center
    d.ellipse((cx - radius, cy - radius, cx + radius, cy + radius), fill=color + (int(255 * strength),))
    return layer.filter(ImageFilter.GaussianBlur(radius * 0.55))


def week_grid(canvas, left, top, dot, gap):
    """52 week dots; the first is lit, with a halo, the other 51 are still empty."""
    d = ImageDraw.Draw(canvas)
    first_center = None
    for i in range(WEEKS):
        row, col = divmod(i, COLS)
        x = left + col * (dot + gap)
        y = top + row * (dot + gap)
        if i == 0:
            first_center = (x + dot / 2, y + dot / 2)
            continue
        d.ellipse((x, y, x + dot, y + dot), fill=DIM)
    # The lit week goes on last so its halo sits over its neighbours.
    halo = glow(canvas.size, first_center, dot * 1.9, ORANGE, 0.75)
    canvas.alpha_composite(halo)
    d = ImageDraw.Draw(canvas)
    cx, cy = first_center
    d.ellipse((cx - dot / 2, cy - dot / 2, cx + dot / 2, cy + dot / 2), fill=FIRST)
    return canvas


def compose(size, ember_h, ember_center_x, ember_bottom, grid_left, grid_top, dot, gap, ember):
    w, h = size
    canvas = Image.new('RGBA', size, BG + (255,))
    # Warm light behind Ember, and a faint one in the corner of the grid.
    canvas.alpha_composite(glow(size, (ember_center_x, ember_bottom - ember_h * 0.55), ember_h * 0.62, EMBER_GLOW, 0.30))
    scale = ember_h / ember.size[1]
    body = ember.resize((round(ember.size[0] * scale), ember_h), Image.LANCZOS)
    canvas.alpha_composite(body, (round(ember_center_x - body.size[0] / 2), ember_bottom - ember_h))
    week_grid(canvas, grid_left, grid_top, dot, gap)
    return canvas.convert('RGB')  # Apple does not accept an alpha channel


def main():
    os.makedirs(OUT, exist_ok=True)
    ember = tight(cut(Image.open(os.path.join(ROOT, 'docs', 'brand', 'ember-mascot', 'hero.webp'))))

    # Landscape card: Ember on the left, the year on the right.
    dot, gap = 46, 22
    grid_w = COLS * dot + (COLS - 1) * gap
    card = compose((1920, 1080), 800, 560, 960, 1920 - 110 - grid_w, 540 - (4 * dot + 3 * gap) // 2, dot, gap, ember)
    card.save(os.path.join(OUT, 'new-year-card-1920x1080.png'), optimize=True)

    # Portrait details page: Ember above, the year below.
    dot, gap = 48, 18
    grid_w = COLS * dot + (COLS - 1) * gap
    detail = compose((1080, 1920), 900, 540, 1240, (1080 - grid_w) // 2, 1440, dot, gap, ember)
    detail.save(os.path.join(OUT, 'new-year-detail-1080x1920.png'), optimize=True)

    for name in sorted(os.listdir(OUT)):
        im = Image.open(os.path.join(OUT, name))
        print('  %s  %dx%d  %s  %d KB' % (name, im.size[0], im.size[1], im.mode, os.path.getsize(os.path.join(OUT, name)) // 1024))


if __name__ == '__main__':
    sys.exit(main())
