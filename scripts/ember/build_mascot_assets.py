#!/usr/bin/env python3
"""
Cuts the Ember mascot out of its black backgrounds and writes the poses the app uses.

  python3 scripts/ember/build_mascot_assets.py              everything
  python3 scripts/ember/build_mascot_assets.py --surfaces   only the widget and website copies

Reads   docs/brand/ember-mascot/hero.webp              the master pose (1254 x 1254, on black)
        docs/brand/ember-mascot/expressions-3x3.webp   nine expressions in a 3 x 3 sheet
Writes  src/assets/ember/ember-<pose>.webp             384 x 384, transparent, all poses aligned
        docs/brand/ember-mascot/preview.png            the poses on dark and light, to check the cut-out

Then copies the poses to the places that cannot read the app's own files:
        ios/UNTILWidgets/Assets.xcassets/Ember<Pose>.imageset    iOS Home Screen widgets
        android/app/src/main/res/drawable-nodpi/ember_<pose>.webp  Android widgets
        website/public/images/ember/ember-<pose>.webp              the website's companion

Only Pillow is needed. How the cut-out works: the art is a glowing character on pure black, so the
background is the black region that touches the border (a flood fill). Everything else, including
the dark pupils, is the character. The outer glow is dropped on purpose; the app draws its own,
coloured by the time of day. Specks that are not joined to the body (the "?", the "zzz", the spark
marks baked into some expressions) are removed, because the app adds its own effects.

All poses share one canvas and are aligned on the bottom of the bowl, so switching pose never makes
Ember jump.
"""

import json
import os
import sys

from PIL import Image, ImageChops, ImageDraw, ImageFilter

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SRC = os.path.join(ROOT, 'docs', 'brand', 'ember-mascot')
OUT = os.path.join(ROOT, 'src', 'assets', 'ember')
CANVAS = 384
# The character is drawn this tall inside the canvas, leaving room for the flame tip and the hop.
BODY_H = 330
BOTTOM = 362  # the bottom of the bowl sits here

THRESHOLD = 60  # a pixel brighter than this (any channel) is the character, not black background
# (pose name, row, column) in the 3 x 3 sheet, read left to right, top to bottom.
SHEET = [
    ('happy', 0, 0),
    ('proud', 0, 1),
    ('sleepy', 0, 2),
    # (1, 0) is a worried face. UNTIL is calm and never guilts, so the app does not use it yet.
    ('curious', 1, 1),
    ('cheer', 1, 2),
    # (2, 0) is a frown that reads as angry: not used
    ('wave', 2, 1),
    ('calm', 2, 2),
]


def body_mask(img):
    """255 on the character, 0 on the background. Holes (pupils, shadows inside) count as character."""
    r, g, b = img.convert('RGB').split()
    bright = ImageChops.lighter(ImageChops.lighter(r, g), b).point(lambda v: 255 if v > THRESHOLD else 0)
    # Flood the background from every corner. What the flood cannot reach is the character.
    flooded = bright.copy()
    w, h = flooded.size
    for corner in [(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1)]:
        if flooded.getpixel(corner) == 0:
            ImageDraw.floodfill(flooded, corner, 128)
    return flooded.point(lambda v: 0 if v == 128 else 255)


def largest_component(mask):
    """Keeps only the biggest connected blob (the body), dropping baked-in glyphs. Works on a small copy."""
    scale = 4
    small = mask.resize((mask.size[0] // scale, mask.size[1] // scale), Image.NEAREST)
    w, h = small.size
    px = small.load()
    seen = bytearray(w * h)
    best, best_pts = 0, []
    for y0 in range(h):
        for x0 in range(w):
            if px[x0, y0] == 0 or seen[y0 * w + x0]:
                continue
            stack, pts = [(x0, y0)], []
            seen[y0 * w + x0] = 1
            while stack:
                x, y = stack.pop()
                pts.append((x, y))
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < w and 0 <= ny < h and px[nx, ny] and not seen[ny * w + nx]:
                        seen[ny * w + nx] = 1
                        stack.append((nx, ny))
            if len(pts) > best:
                best, best_pts = len(pts), pts
    keep = Image.new('L', small.size, 0)
    kp = keep.load()
    for x, y in best_pts:
        kp[x, y] = 255
    keep = keep.resize(mask.size, Image.NEAREST).filter(ImageFilter.MaxFilter(scale * 2 + 1))
    return ImageChops.multiply(mask, keep)


def cut(img):
    """The character with a soft edge, transparent elsewhere."""
    mask = largest_component(body_mask(img))
    mask = mask.filter(ImageFilter.MinFilter(5))  # step in from the dark fringe
    mask = mask.filter(ImageFilter.GaussianBlur(1.2))
    out = img.convert('RGBA')
    out.putalpha(mask)
    return out


def tight(img):
    box = img.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox()
    return img.crop(box)


def bowl_center_x(img):
    """Horizontal centre of the lowest part of the character, the bowl. A steadier anchor than the arms."""
    a = img.getchannel('A').point(lambda v: 255 if v > 40 else 0)
    w, h = a.size
    band = a.crop((0, int(h * 0.90), w, h)).getbbox()
    return (band[0] + band[2]) / 2 if band else w / 2


def place(img, scale):
    """Scale, then put the bottom of the bowl at BOTTOM and the bowl centre in the middle of the canvas."""
    w, h = img.size
    img = img.resize((max(1, round(w * scale)), max(1, round(h * scale))), Image.LANCZOS)
    cx = bowl_center_x(img)
    canvas = Image.new('RGBA', (CANVAS, CANVAS), (0, 0, 0, 0))
    canvas.alpha_composite(img, (round(CANVAS / 2 - cx), BOTTOM - img.size[1]))
    return canvas


# What each surface needs. A widget shows the pose for the time of day, so it needs no tap faces.
# The pose rules are in src/shared/ui/emberPose.ts; __tests__/widgetMascot.test.ts keeps them equal.
RESTING_POSES = ['wave', 'happy', 'idle', 'proud', 'calm', 'sleepy']
IOS_CATALOG = os.path.join(ROOT, 'ios', 'UNTILWidgets', 'Assets.xcassets')
ANDROID_RES = os.path.join(ROOT, 'android', 'app', 'src', 'main', 'res', 'drawable-nodpi')
WEB_OUT = os.path.join(ROOT, 'website', 'public', 'images', 'ember')
IOS_PX = 300  # the biggest a widget draws Ember is about 100 pt, so 300 px at 3x
ANDROID_PX = 288
WEB_PX = 192
WEB_POSES = ['wave', 'happy', 'idle', 'proud', 'calm', 'cheer']
HAT_SEASONS = ['christmas', 'newyear']


def app_pose(name, px):
    return Image.open(os.path.join(OUT, 'ember-%s.webp' % name)).convert('RGBA').resize((px, px), Image.LANCZOS)


def ios_imageset(asset, filename, picture, info):
    folder = os.path.join(IOS_CATALOG, asset + '.imageset')
    os.makedirs(folder, exist_ok=True)
    picture.save(os.path.join(folder, filename), optimize=True)
    write_json(os.path.join(folder, 'Contents.json'), {
        'images': [{'filename': filename, 'idiom': 'universal', 'scale': '3x'}],
        'info': info,
    })


def export_hats(info):
    """The holiday hats from draw_season_hats.py, copied next to the poses."""
    for season in HAT_SEASONS:
        ios_imageset('EmberHat' + season.capitalize(), 'ember_hat_%s@3x.png' % season,
                     app_pose('hat-' + season, IOS_PX), info)
        app_pose('hat-' + season, ANDROID_PX).save(
            os.path.join(ANDROID_RES, 'ember_hat_%s.webp' % season), lossless=True, quality=100, method=6)
        app_pose('hat-' + season, WEB_PX).save(
            os.path.join(WEB_OUT, 'ember-hat-%s.webp' % season), quality=90, method=6)


def write_json(path, data):
    with open(path, 'w') as f:
        json.dump(data, f, indent=2)
        f.write('\n')


def export_surfaces():
    info = {'author': 'xcode', 'version': 1}
    os.makedirs(IOS_CATALOG, exist_ok=True)
    write_json(os.path.join(IOS_CATALOG, 'Contents.json'), {'info': info})
    os.makedirs(ANDROID_RES, exist_ok=True)
    os.makedirs(WEB_OUT, exist_ok=True)
    for name in RESTING_POSES:
        ios_imageset('Ember' + name.capitalize(), 'ember_%s@3x.png' % name, app_pose(name, IOS_PX), info)
        app_pose(name, ANDROID_PX).save(
            os.path.join(ANDROID_RES, 'ember_%s.webp' % name), lossless=True, quality=100, method=6)
    for name in WEB_POSES:
        app_pose(name, WEB_PX).save(os.path.join(WEB_OUT, 'ember-%s.webp' % name), quality=90, method=6)
    export_hats(info)
    print('  iOS widgets, Android widgets and website copies')


def main():
    if '--surfaces' in sys.argv[1:]:
        export_surfaces()
        return
    os.makedirs(OUT, exist_ok=True)
    hero = tight(cut(Image.open(os.path.join(SRC, 'hero.webp'))))
    sheet = Image.open(os.path.join(SRC, 'expressions-3x3.webp')).convert('RGB')
    cell = sheet.size[0] // 3
    poses = {}
    for name, row, col in SHEET:
        crop = sheet.crop((col * cell, row * cell, (col + 1) * cell, (row + 1) * cell))
        poses[name] = tight(cut(crop))

    # One scale for every pose: the sheet's first cell is the same character as the hero, so the
    # hero is sized to match it, and the others keep the sheet's own proportions.
    ref_h = poses['happy'].size[1]
    sheet_scale = BODY_H / ref_h
    hero_scale = BODY_H / hero.size[1]
    poses['idle'] = hero

    outputs = {}
    for name, im in poses.items():
        scale = hero_scale if name == 'idle' else sheet_scale
        outputs[name] = place(im, scale)
        outputs[name].save(os.path.join(OUT, 'ember-%s.webp' % name), lossless=True, quality=100, method=6)
        print('  ember-%s.webp' % name, os.path.getsize(os.path.join(OUT, 'ember-%s.webp' % name)) // 1024, 'KB')

    # A contact sheet on dark and on light, so a fringe or a missing piece is easy to see.
    names = list(outputs)
    sheet_img = Image.new('RGB', (CANVAS * len(names) // 2, CANVAS * 2), (0, 0, 0))
    for i, n in enumerate(names):
        for j, bg in enumerate([(14, 14, 16), (244, 240, 232)]):
            tile = Image.new('RGBA', (CANVAS, CANVAS), bg + (255,))
            tile.alpha_composite(outputs[n])
            sheet_img.paste(tile.convert('RGB').resize((CANVAS // 2, CANVAS // 2)), (i * CANVAS // 2, j * CANVAS // 2))
    sheet_img = sheet_img.crop((0, 0, CANVAS * len(names) // 2, CANVAS))
    sheet_img.save(os.path.join(SRC, 'preview.png'))
    print('  preview.png')
    export_surfaces()


if __name__ == '__main__':
    sys.exit(main())
