#!/usr/bin/env python3
"""
Builds the year-end marketing pieces: five short vertical videos and five still posts.

  python3 scripts/marketing/build_year_end.py                      # for today's date
  python3 scripts/marketing/build_year_end.py --today 2026-12-15   # as if it were that day
  python3 scripts/marketing/build_year_end.py --only videos        # or: images

Run it again each day (or each posting day) and the "N days left" pieces carry the right number.
Needs Pillow and ffmpeg. Writes to docs/marketing/year-end-2026/ (see the README there).

Everything shown is real or labelled:
  * the year dots are the real calendar for the date given,
  * the phone and watch screens are the real iOS captures in docs/store-listing (they show the demo
    data of 16 November, which is fine for a demo),
  * the life grid uses the same example as the App Store slide (1,663 of 4,174 weeks) and says so.
No discount, price or user count is claimed anywhere. The urgency is the calendar, which is true.
"""

import argparse
import datetime
import math
import os
import subprocess
import sys

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
FONTS = os.path.join(ROOT, 'src', 'assets', 'fonts')
CAP_IOS = os.path.join(ROOT, 'docs', 'store-listing', 'captures-ios')
CAP_WATCH = os.path.join(ROOT, 'docs', 'store-listing', 'captures-watch')
ICON = os.path.join(ROOT, 'ios', 'UNTIL', 'Images.xcassets', 'AppIcon.appiconset', 'AppIcon.png')
OUT = os.path.join(ROOT, 'docs', 'marketing', 'year-end-2026')

# The app's own look (src/shared/theme): near-black ground, orange for the numbers.
BG = (14, 14, 16)
ORANGE = (232, 124, 32)
WHITE = (255, 255, 255)
MUTED = (178, 178, 184)
DIM = (46, 46, 52)
FPS = 30

LIFE_WEEKS_TOTAL = 4174   # the app's own 80-year grid
LIFE_WEEKS_EXAMPLE = 1663  # the example on the App Store slide, labelled as an example


def font(weight, size):
    name = {'bold': 'Inter_18pt-Bold.ttf', 'medium': 'Inter_18pt-Medium.ttf', 'regular': 'Inter_18pt-Regular.ttf'}[weight]
    return ImageFont.truetype(os.path.join(FONTS, name), size)


def clamp01(x):
    return max(0.0, min(1.0, x))


def ease(x):
    x = clamp01(x)
    return x * x * (3 - 2 * x)


def seg(t, start, end):
    """0 before start, 1 after end, eased in between."""
    return ease((t - start) / (end - start)) if end > start else (1.0 if t >= start else 0.0)


def lerp(a, b, k):
    return a + (b - a) * k


def mix(c1, c2, k):
    return tuple(int(lerp(c1[i], c2[i], k)) for i in range(3))


# ---------------------------------------------------------------------------------------------- date

class Year:
    def __init__(self, today):
        self.today = today
        self.year = today.year
        self.days_in_year = 366 if (self.year % 4 == 0 and (self.year % 100 != 0 or self.year % 400 == 0)) else 365
        self.day_of_year = today.timetuple().tm_yday
        # Today counts as passed; what is left starts tomorrow, as the app counts it.
        self.passed = self.day_of_year
        self.left = self.days_in_year - self.day_of_year

    def left_phrase(self):
        if self.left == 0:
            return 'Last day', 'of %d' % self.year
        if self.left == 1:
            return '1 day left', 'in %d' % self.year
        return '%d days left' % self.left, 'in %d' % self.year


# ----------------------------------------------------------------------------------------- drawing

_BG_CACHE = {}


def background(size):
    """Near-black with a soft orange glow low on the screen, like the App Store slides."""
    if size in _BG_CACHE:
        return _BG_CACHE[size].copy()
    w, h = size
    base = Image.new('RGBA', size, BG + (255,))
    glow = Image.new('RGBA', size, (0, 0, 0, 0))
    d = ImageDraw.Draw(glow)
    cx, cy, r = int(w * 0.5), int(h * 0.72), int(w * 0.75)
    d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=ORANGE + (46,))
    glow = glow.filter(ImageFilter.GaussianBlur(int(w * 0.22)))
    base.alpha_composite(glow)
    _BG_CACHE[size] = base
    return base.copy()


def put_text(img, xy, text, f, fill=WHITE, alpha=1.0, anchor='mm', spacing=10):
    if alpha <= 0.003:
        return
    layer = Image.new('RGBA', img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    d.multiline_text(xy, text, font=f, fill=fill + (int(255 * clamp01(alpha)),), anchor=anchor,
                     align='center', spacing=spacing)
    img.alpha_composite(layer)


def put_rich(img, y, parts, alpha=1.0, gap=0):
    """One centred line made of (text, font, colour) parts, so one word can be orange."""
    if alpha <= 0.003:
        return
    d = ImageDraw.Draw(img)
    widths = [d.textlength(t, font=f) for t, f, _ in parts]
    x = (img.size[0] - sum(widths) - gap * (len(parts) - 1)) / 2
    layer = Image.new('RGBA', img.size, (0, 0, 0, 0))
    ld = ImageDraw.Draw(layer)
    for (t, f, c), w in zip(parts, widths):
        ld.text((x, y), t, font=f, fill=c + (int(255 * clamp01(alpha)),), anchor='lm')
        x += w + gap
    img.alpha_composite(layer)


def scrim(img, alpha):
    if alpha <= 0.003:
        return
    layer = Image.new('RGBA', img.size, (8, 8, 10, int(255 * clamp01(alpha))))
    img.alpha_composite(layer)


def rounded(im, radius):
    mask = Image.new('L', im.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, im.size[0] - 1, im.size[1] - 1), radius=radius, fill=255)
    out = im.convert('RGBA')
    out.putalpha(mask)
    return out


def phone(capture_path, width, radius_ratio=0.085):
    """A capture with rounded corners and a thin edge, like a phone seen from the front."""
    cap = Image.open(capture_path).convert('RGB')
    h = int(cap.size[1] * width / cap.size[0])
    cap = cap.resize((width, h), Image.LANCZOS)
    r = int(width * radius_ratio)
    pad = max(6, width // 90)
    framed = Image.new('RGBA', (width + 2 * pad, h + 2 * pad), (0, 0, 0, 0))
    ImageDraw.Draw(framed).rounded_rectangle((0, 0, framed.size[0] - 1, framed.size[1] - 1),
                                             radius=r + pad, fill=(58, 58, 64, 255))
    framed.alpha_composite(rounded(cap, r), (pad, pad))
    return framed


def end_card(img, k, line2='See your time left, gently.', line3='Free on iPhone and Android'):
    """UNTIL icon, name, and where to get it. k is 0..1."""
    scrim(img, 0.86 * k)
    icon = Image.open(ICON).convert('RGB').resize((250, 250), Image.LANCZOS)
    icon = rounded(icon, 56)
    w, h = img.size
    layer = Image.new('RGBA', img.size, (0, 0, 0, 0))
    layer.alpha_composite(icon, ((w - 250) // 2, int(h * 0.36)))
    a = layer.getchannel('A').point(lambda v: int(v * clamp01(k)))
    layer.putalpha(a)
    img.alpha_composite(layer)
    put_text(img, (w // 2, int(h * 0.36) + 340), 'UNTIL', font('bold', 124), WHITE, k)
    put_text(img, (w // 2, int(h * 0.36) + 450), line2, font('medium', 44), MUTED, k)
    put_text(img, (w // 2, int(h * 0.36) + 560), line3, font('bold', 46), ORANGE, k)
    put_text(img, (w // 2, int(h * 0.36) + 640), 'Link in bio', font('medium', 38), MUTED, k * 0.9)


# --------------------------------------------------------------------------------------- video IO

class Video:
    def __init__(self, name, seconds, size=(1080, 1920)):
        self.path = os.path.join(OUT, name + '.mp4')
        self.size = size
        self.frames = int(seconds * FPS)
        self.proc = subprocess.Popen(
            ['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24',
             '-s', '%dx%d' % size, '-r', str(FPS), '-i', '-',
             '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '22', '-preset', 'medium',
             '-movflags', '+faststart', '-an', self.path],
            stdin=subprocess.PIPE)

    def write(self, img):
        self.proc.stdin.write(img.convert('RGB').tobytes())

    def close(self):
        self.proc.stdin.close()
        self.proc.wait()
        if self.proc.returncode != 0:
            raise SystemExit('ffmpeg failed for ' + self.path)


def render(name, seconds, draw_frame, size=(1080, 1920)):
    v = Video(name, seconds, size)
    for i in range(v.frames):
        v.write(draw_frame(i / FPS))
    v.close()
    print('  video', os.path.relpath(v.path, ROOT))


# ---------------------------------------------------------------------------------------- the dots

def dot_layout(total, cols, left, top, pitch):
    """Centres of `total` dots, filled row by row."""
    return [(left + (i % cols) * pitch + pitch / 2, top + (i // cols) * pitch + pitch / 2) for i in range(total)]


def draw_dot(d, c, r, color):
    d.ellipse((c[0] - r, c[1] - r, c[0] + r, c[1] + r), fill=color)


# ------------------------------------------------------------------------------------------ videos

def video_days_left(yr):
    """The year as 365 dots: the passed ones fill, the few left glow. The urgency piece."""
    cols, pitch, r = 20, 46, 15
    pts = dot_layout(yr.days_in_year, cols, 80, 520, pitch)
    canvas = background((1080, 1920))
    d = ImageDraw.Draw(canvas)
    for p in pts:
        draw_dot(d, p, r, DIM)
    state = {'filled': 0}
    big, sub = yr.left_phrase()
    n_text = big.split(' ')[0] if yr.left > 1 else big

    def frame(t):
        target = int(yr.passed * seg(t, 0.7, 3.8))
        while state['filled'] < target:
            draw_dot(d, pts[state['filled']], r, ORANGE)
            state['filled'] += 1
        img = canvas.copy()
        put_text(img, (540, 250), str(yr.year), font('bold', 150), WHITE, seg(t, 0.0, 0.6))
        put_text(img, (540, 380), 'one dot a day', font('medium', 50), MUTED, seg(t, 0.2, 0.8))
        if t >= 3.8:
            pulse = 0.5 + 0.5 * math.sin((t - 3.8) * 5.2)
            col = mix((120, 120, 128), (255, 214, 170), pulse)
            for p in pts[yr.passed:]:
                draw_dot(ImageDraw.Draw(img), p, r + int(2 * pulse), col)
        a_in, a_out = seg(t, 3.9, 4.6), 1 - seg(t, 7.4, 7.9)
        put_text(img, (540, 1560), big, font('bold', 130), ORANGE, a_in * a_out)
        put_text(img, (540, 1690), sub, font('medium', 54), MUTED, a_in * a_out)
        b = seg(t, 8.0, 8.6) * (1 - seg(t, 10.3, 10.8))
        put_text(img, (540, 1590), 'What will you do\nwith them?', font('bold', 92), WHITE, b, spacing=14)
        end_card(img, seg(t, 10.4, 11.0))
        return img

    render('01-days-left', 13, frame)


def video_life_weeks(yr):
    """The life grid fills to the example point, then a quiet nudge. Labelled as an example."""
    cols, pitch, r = 52, 18, 6
    total = LIFE_WEEKS_TOTAL
    pts = dot_layout(total, cols, 72, 360, pitch)
    canvas = background((1080, 1920))
    d = ImageDraw.Draw(canvas)
    for p in pts:
        draw_dot(d, p, r, DIM)
    state = {'filled': 0}

    def frame(t):
        k = seg(t, 0.8, 5.0)
        target = int(LIFE_WEEKS_EXAMPLE * (k ** 1.35))
        while state['filled'] < target:
            draw_dot(d, pts[state['filled']], r, ORANGE)
            state['filled'] += 1
        img = canvas.copy()
        put_rich(img, 170, [('Your ', font('bold', 104), WHITE), ('life', font('bold', 104), ORANGE),
                            (' in weeks', font('bold', 104), WHITE)], seg(t, 0, 0.7))
        put_text(img, (540, 275), 'One dot for every week of 80 years', font('medium', 40), MUTED, seg(t, 0.2, 0.9))
        if t > 5.0:
            pulse = 0.5 + 0.5 * math.sin((t - 5.0) * 6)
            p = pts[LIFE_WEEKS_EXAMPLE - 1]
            rr = r + 6 + int(5 * pulse)
            ImageDraw.Draw(img).ellipse((p[0] - rr, p[1] - rr, p[0] + rr, p[1] + rr), outline=WHITE, width=3)
            put_text(img, (540, 1830), 'Example: 1,663 of 4,174 weeks', font('medium', 38), MUTED, seg(t, 5.0, 5.6))
        n = seg(t, 6.6, 7.2) * (1 - seg(t, 9.2, 9.7))
        scrim(img, 0.80 * n)
        lead = 'The year is ending.' if yr.left <= 60 else 'A new year.'
        put_text(img, (540, 930), lead + '\nA good moment to see\nwhere you are.', font('bold', 84),
                 WHITE, n, spacing=20)
        end_card(img, seg(t, 9.4, 10.0))
        return img

    render('02-life-in-weeks', 12, frame)


def video_widgets():
    ph = phone(os.path.join(CAP_IOS, '02-home-widgets.png'), 700)

    def frame(t):
        img = background((1080, 1920))
        slide = 1 - seg(t, 0.2, 1.4)
        y = int(470 + 420 * slide)
        img.alpha_composite(ph, ((1080 - ph.size[0]) // 2, y))
        a1 = seg(t, 0.1, 0.7) * (1 - seg(t, 3.6, 4.1))
        put_text(img, (540, 200), "Don't open an app\nto see time left.", font('bold', 96), WHITE, a1, spacing=16)
        a2 = seg(t, 4.2, 4.8) * (1 - seg(t, 6.8, 7.3))
        put_rich(img, 170, [('Day. Month. ', font('bold', 90), WHITE), ('Year. Life.', font('bold', 90), ORANGE)], a2)
        put_text(img, (540, 290), 'All at a glance', font('medium', 46), MUTED, a2)
        a3 = seg(t, 7.4, 8.0) * (1 - seg(t, 9.0, 9.5))
        put_text(img, (540, 200), 'On your Home Screen.\nOn your Lock Screen.', font('bold', 90), WHITE, a3, spacing=16)
        end_card(img, seg(t, 9.2, 9.8))
        return img

    render('03-widgets', 12, frame)


def video_watch():
    shots = [('01-today.png', 'Today'), ('02-month.png', 'This month'), ('03-year.png', 'This year'), ('04-life.png', 'Your life')]
    imgs = []
    for fn, _ in shots:
        im = Image.open(os.path.join(CAP_WATCH, fn)).convert('RGB')
        im = im.resize((im.size[0] * 2, im.size[1] * 2), Image.LANCZOS)
        imgs.append(rounded(im, 120))
    per = 1.7

    def frame(t):
        img = background((1080, 1920))
        put_rich(img, 230, [('And on your ', font('bold', 100), WHITE), ('wrist', font('bold', 100), ORANGE)], seg(t, 0, 0.6))
        i = min(len(shots) - 1, int((t - 0.6) // per)) if t >= 0.6 else 0
        local = (t - 0.6) - i * per
        for j, im in enumerate(imgs):
            if j == i:
                a = seg(local, 0, 0.35)
            elif j == i - 1:
                a = 1 - seg(local, 0, 0.35)
            else:
                a = 0
            if a > 0.01:
                tmp = Image.new('RGBA', img.size, (0, 0, 0, 0))
                tmp.alpha_composite(im, ((1080 - im.size[0]) // 2, 520))
                tmp.putalpha(tmp.getchannel('A').point(lambda v, a=a: int(v * a)))
                img.alpha_composite(tmp)
        put_text(img, (540, 1620), shots[i][1], font('bold', 70), ORANGE, seg(t, 0.4, 0.9))
        put_text(img, (540, 1730), 'Apple Watch', font('medium', 42), MUTED, seg(t, 0.4, 0.9))
        end_card(img, seg(t, 7.5, 8.1))
        return img

    render('04-apple-watch', 10, frame)


def video_text(yr):
    """Type only. For when you want the number and nothing else."""
    big, sub = yr.left_phrase()

    def frame(t):
        img = background((1080, 1920))
        a1 = seg(t, 0.2, 0.9) * (1 - seg(t, 3.4, 3.9))
        put_text(img, (540, 840), big, font('bold', 170), ORANGE, a1)
        put_text(img, (540, 1010), sub, font('medium', 70), MUTED, a1)
        a2 = seg(t, 4.1, 4.8) * (1 - seg(t, 7.0, 7.5))
        put_text(img, (540, 930), 'Spend them\non purpose.', font('bold', 138), WHITE, a2, spacing=18)
        end_card(img, seg(t, 7.2, 7.9))
        return img

    render('05-the-number', 10, frame)


# --------------------------------------------------------------------------------------------- images

def dots_block(img, yr, left, top, cols, pitch, r, total=None, passed=None, glow_left=True):
    d = ImageDraw.Draw(img)
    total = total or yr.days_in_year
    passed = yr.passed if passed is None else passed
    for i, p in enumerate(dot_layout(total, cols, left, top, pitch)):
        if i < passed:
            draw_dot(d, p, r, ORANGE)
        else:
            draw_dot(d, p, r, (150, 150, 158) if glow_left else DIM)


def image_days_left(yr, size, name):
    w, h = size
    img = background(size)
    big, sub = yr.left_phrase()
    story = h > 1500
    cols = 20 if story else 26
    pitch = 46 if story else 34
    r = 15 if story else 11
    grid_w = cols * pitch
    left = (w - grid_w) // 2
    top = 470 if story else 390
    put_text(img, (w // 2, 230 if story else 190), str(yr.year), font('bold', 140 if story else 110), WHITE)
    put_text(img, (w // 2, 350 if story else 290), 'one dot a day', font('medium', 46 if story else 40), MUTED)
    dots_block(img, yr, left, top, cols, pitch, r)
    rows = math.ceil(yr.days_in_year / cols)
    y = top + rows * pitch + (120 if story else 105)
    put_text(img, (w // 2, y), big, font('bold', 120 if story else 100), ORANGE)
    put_text(img, (w // 2, y + (110 if story else 90)), sub, font('medium', 50 if story else 42), MUTED)
    put_text(img, (w // 2, h - (210 if story else 110)), 'UNTIL  ·  see your time left', font('bold', 44 if story else 38), WHITE)
    put_text(img, (w // 2, h - (140 if story else 62)), 'Free on iPhone and Android', font('medium', 36 if story else 32), MUTED)
    save_png(img, name)


def image_new_year(size, name):
    w, h = size
    img = background(size)
    put_text(img, (w // 2, 200), '2027', font('bold', 130), WHITE)
    put_text(img, (w // 2, 310), 'Day 1 of 365', font('medium', 46), MUTED)
    fake = Year(datetime.date(2027, 1, 1))
    cols, pitch, r = 26, 34, 11
    dots_block(img, fake, (w - cols * pitch) // 2, 400, cols, pitch, r, glow_left=False)
    put_text(img, (w // 2, 1020), 'Your year,\none dot a day.', font('bold', 98), WHITE, spacing=14)
    put_text(img, (w // 2, h - 110), 'UNTIL  ·  see your time left', font('bold', 38), WHITE)
    put_text(img, (w // 2, h - 62), 'Free on iPhone and Android', font('medium', 32), MUTED)
    save_png(img, name)


def image_capture(size, name, capture, head_parts, sub):
    w, h = size
    img = background(size)
    y = 150
    for parts in head_parts:
        put_rich(img, y, parts)
        y += 110
    put_text(img, (w // 2, y + 20), sub, font('medium', 40), MUTED)
    ph = phone(os.path.join(CAP_IOS, capture), 600)
    img.alpha_composite(ph, ((w - ph.size[0]) // 2, 500))
    layer = Image.new('RGBA', size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    for k in range(260):  # fade the phone into the ground, then the footer sits on a clean band
        d.line((0, h - 260 + k, w, h - 260 + k), fill=BG + (int(255 * min(1, k / 140)),))
    img.alpha_composite(layer)
    put_text(img, (w // 2, h - 110), 'UNTIL  ·  see your time left', font('bold', 38), WHITE)
    put_text(img, (w // 2, h - 62), 'Free on iPhone and Android', font('medium', 32), MUTED)
    save_png(img, name)


def save_png(img, name):
    path = os.path.join(OUT, name + '.png')
    img.convert('RGB').save(path, optimize=True)
    print('  image', os.path.relpath(path, ROOT))


def build_images(yr):
    image_days_left(yr, (1080, 1350), 'post-days-left-feed')
    image_days_left(yr, (1080, 1920), 'story-days-left')
    image_new_year((1080, 1350), 'post-new-year-feed')
    big = font('bold', 82)
    image_capture((1080, 1350), 'post-widgets-feed', '02-home-widgets.png',
                  [[('Time left,', big, WHITE)], [('on your ', big, WHITE), ('Home Screen', big, ORANGE)]],
                  'Day, month, year and life')
    image_capture((1080, 1350), 'post-life-feed', '01-life.png',
                  [[('Your ', big, WHITE), ('life', big, ORANGE), (' in weeks', big, WHITE)]],
                  'One calm grid. Every week counts.')


def build_videos(yr):
    video_days_left(yr)
    video_life_weeks(yr)
    video_widgets()
    video_watch()
    video_text(yr)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--today', help='YYYY-MM-DD, default today')
    ap.add_argument('--only', choices=['videos', 'images'])
    args = ap.parse_args()
    today = datetime.date.fromisoformat(args.today) if args.today else datetime.date.today()
    yr = Year(today)
    os.makedirs(OUT, exist_ok=True)
    print('Date %s: day %d, %d left in %d' % (today, yr.day_of_year, yr.left, yr.year))
    if args.only != 'videos':
        build_images(yr)
    if args.only != 'images':
        build_videos(yr)


if __name__ == '__main__':
    sys.exit(main())
