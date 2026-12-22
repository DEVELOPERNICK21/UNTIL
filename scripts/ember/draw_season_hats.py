#!/usr/bin/env python3
"""Draw Ember's holiday hats into src/assets/ember/.

  python3 scripts/ember/draw_season_hats.py
  python3 scripts/ember/build_mascot_assets.py --surfaces   then the widget and website copies

Each hat is a see-through picture on the same 384 square as the poses. Every pose keeps the head in
the same place, so one hat per holiday fits all of them: it is simply drawn on top.

To use better artwork later, replace the two ember-hat-*.webp files (384x384, transparent) and run
the second command only.
"""

import os

from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'src', 'assets', 'ember')
CANVAS = 384
K = 4  # drawn four times bigger, then scaled down for smooth edges


def scaled(points):
    return [(x * K, y * K) for x, y in points]


def curve(p0, p1, p2, p3, steps=40):
    out = []
    for i in range(steps + 1):
        t = i / steps
        u = 1 - t
        out.append(tuple(
            u * u * u * p0[k] + 3 * u * u * t * p1[k] + 3 * u * t * t * p2[k] + t * t * t * p3[k]
            for k in (0, 1)))
    return out


def layer():
    return Image.new('RGBA', (CANVAS * K, CANVAS * K), (0, 0, 0, 0))


def mask_of(points):
    mask = Image.new('L', (CANVAS * K, CANVAS * K), 0)
    ImageDraw.Draw(mask).polygon(scaled(points), fill=255)
    return mask


def shaded(points, top, bottom):
    """A shape filled with a top-to-bottom colour fade."""
    fade = Image.new('RGBA', (CANVAS * K, CANVAS * K))
    pen = ImageDraw.Draw(fade)
    ys = [p[1] for p in points]
    first, last = min(ys), max(ys)
    for y in range(int(first * K), int(last * K) + 1):
        t = (y / K - first) / max(1, last - first)
        colour = tuple(round(top[i] + (bottom[i] - top[i]) * t) for i in range(3))
        pen.line([(0, y), (CANVAS * K, y)], fill=colour + (255,))
    out = layer()
    out.paste(fade, (0, 0), mask_of(points))
    return out


def ball(pen, cx, cy, r, colour):
    pen.ellipse([(cx - r) * K, (cy - r) * K, (cx + r) * K, (cy + r) * K], fill=colour)


def santa_hat():
    hat = layer()
    cone = (curve((122, 118), (132, 58), (170, 24), (214, 28))
            + curve((214, 28), (262, 34), (292, 68), (304, 110))
            + curve((304, 110), (292, 106), (282, 104), (276, 104))
            + [(268, 120), (122, 122)])
    hat.alpha_composite(shaded(cone, (232, 52, 62), (150, 14, 30)))
    fold = (curve((214, 28), (262, 34), (292, 68), (304, 110))
            + curve((304, 110), (282, 82), (252, 56), (214, 28)))
    hat.alpha_composite(shaded(fold, (172, 22, 40), (128, 8, 24)))
    shine = layer()
    ImageDraw.Draw(shine).line(
        scaled(curve((150, 88), (162, 58), (186, 46), (212, 44))), fill=(255, 150, 140, 170), width=10 * K)
    hat.alpha_composite(shine.filter(ImageFilter.GaussianBlur(4 * K)))
    pen = ImageDraw.Draw(hat)
    brim = curve((114, 116), (150, 90), (232, 88), (274, 112))
    for x, y in brim:  # the fur brim is a row of overlapping soft balls
        ball(pen, x, y + 4, 15, (226, 222, 232, 255))
    for x, y in brim[::2]:
        ball(pen, x, y + 1, 12, (255, 253, 250, 255))
    ball(pen, 301, 111, 18, (226, 222, 232, 255))
    ball(pen, 300, 108, 14, (255, 253, 250, 255))
    return hat


def party_hat():
    hat = layer()
    apex, left, right = (170, 8), (140, 116), (242, 108)
    cone = [apex] + curve(right, (222, 128), (166, 132), left)
    hat.alpha_composite(shaded(cone, (205, 160, 255), (112, 62, 190)))
    stripes = layer()
    pen = ImageDraw.Draw(stripes)
    for drop in (34, 66, 98):
        pen.line(scaled([(100, drop + 34), (300, drop - 22)]), fill=(248, 200, 80, 255), width=13 * K)
    nothing = Image.new('L', (CANVAS * K, CANVAS * K), 0)
    stripes.putalpha(Image.composite(stripes.getchannel('A'), nothing, hat.getchannel('A')))
    hat.alpha_composite(stripes)
    pen = ImageDraw.Draw(hat)
    pen.line(
        scaled(curve(left, (166, 132), (222, 128), right)), fill=(255, 214, 110, 255), width=9 * K, joint='curve')
    ball(pen, 171, 15, 15, (255, 210, 90, 255))
    ball(pen, 167.5, 10.5, 6, (255, 240, 190, 255))
    return hat


HATS = {'christmas': santa_hat, 'newyear': party_hat}


def main():
    for season, draw in HATS.items():
        picture = draw().resize((CANVAS, CANVAS), Image.LANCZOS)
        path = os.path.join(OUT, 'ember-hat-%s.webp' % season)
        picture.save(path, quality=90, method=6)
        print('  %s (%d KB)' % (os.path.relpath(path, ROOT), os.path.getsize(path) // 1024))


if __name__ == '__main__':
    main()
