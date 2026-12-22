/**
 * The remote switches: what the app accepts from Firebase Remote Config, and what it falls back to.
 * A wrong value typed in the console must never break the app, only be ignored.
 */
import { bannerTextFor, isAllowedBannerLink, isBannerOn, parseBanner } from '../src/shared/remoteSwitches/banner';
import { IN_APP_DEFAULTS, parseSwitches, SWITCH_KEYS } from '../src/shared/remoteSwitches/switches';
import { BUILT_IN_SEASON_WINDOWS, seasonFor } from '../src/shared/ui/seasonWindows';

const holidays = (value: unknown) =>
  parseSwitches({ ...IN_APP_DEFAULTS, [SWITCH_KEYS.holidayLooks]: JSON.stringify(value) }).seasonWindows;

describe('defaults', () => {
  it('keeps every feature on, no banner and the built-in holiday dates', () => {
    const expected = {
      seasonWindows: null,
      homeBanner: null,
      goalsEnabled: true,
      studentPlanEnabled: true,
    };
    expect(parseSwitches(IN_APP_DEFAULTS)).toEqual(expected);
    expect(parseSwitches({})).toEqual(expected);
  });

  it('has a default for every switch', () => {
    expect(Object.keys(IN_APP_DEFAULTS).sort()).toEqual(Object.values(SWITCH_KEYS).sort());
  });
});

describe('feature flags', () => {
  it.each([
    ['false', false],
    [' FALSE ', false],
    ['true', true],
    ['', true],
    ['off please', true],
  ])('reads %j as %s', (value, expected) => {
    const switches = parseSwitches({
      [SWITCH_KEYS.goalsEnabled]: value,
      [SWITCH_KEYS.studentPlanEnabled]: value,
    });
    expect(switches.goalsEnabled).toBe(expected);
    expect(switches.studentPlanEnabled).toBe(expected);
  });
});

describe('holiday dates', () => {
  it('turns yearly and one-off dates into the numbers the widgets read', () => {
    expect(
      holidays([
        { look: 'newyear', from: '2027-11-08', to: '2027-11-12' },
        { look: 'christmas', from: '12-01', to: '12-25' },
        { look: 'newyear', from: '12-26', to: '01-06' },
      ]),
    ).toEqual([
      { look: 'newyear', from: 20271108, to: 20271112 },
      { look: 'christmas', from: 1201, to: 1225 },
      { look: 'newyear', from: 1226, to: 106 },
    ]);
  });

  it('turns holiday looks off with an empty list', () => {
    expect(holidays([])).toEqual([]);
    expect(seasonFor(new Date(2026, 11, 20), [])).toBeNull();
  });

  it.each([
    ['not a list', { look: 'christmas' }],
    ['unknown look', [{ look: 'diwali', from: '11-01', to: '11-05' }]],
    ['a day that does not exist', [{ look: 'newyear', from: '02-30', to: '03-01' }]],
    ['a month that does not exist', [{ look: 'newyear', from: '13-01', to: '13-02' }]],
    ['mixed forms', [{ look: 'newyear', from: '2027-11-08', to: '11-12' }]],
    ['a one-off range that ends before it starts', [{ look: 'newyear', from: '2027-11-12', to: '2027-11-08' }]],
    ['one good and one bad entry', [{ look: 'christmas', from: '12-01', to: '12-25' }, {}]],
  ])('falls back to the built-in dates for %s', (_name, value) => {
    expect(holidays(value)).toBeNull();
  });

  it('falls back to the built-in dates for text that is not JSON', () => {
    expect(parseSwitches({ [SWITCH_KEYS.holidayLooks]: '12-15 to 12-25' }).seasonWindows).toBeNull();
  });

  it('matches yearly windows in every year and one-off windows only once, first match winning', () => {
    const windows = [
      { look: 'newyear' as const, from: 20261220, to: 20261221 },
      ...BUILT_IN_SEASON_WINDOWS,
    ];
    expect(seasonFor(new Date(2026, 11, 20), windows)).toBe('newyear');
    expect(seasonFor(new Date(2027, 11, 20), windows)).toBe('christmas');
    expect(seasonFor(new Date(2031, 0, 3), windows)).toBe('newyear');
    expect(seasonFor(new Date(2027, 5, 1), windows)).toBeNull();
  });
});

describe('home banner', () => {
  const banner = {
    id: 'ny-2027',
    title: { en: 'Happy New Year', hi: 'नया साल मुबारक' },
    body: 'One year in weeks.',
    from: '2026-12-26',
    to: '2027-01-05',
    button: { label: 'Open', link: 'until://open/Life' },
  };
  const parse = (value: unknown) => parseBanner(JSON.stringify(value));

  it('reads a full banner', () => {
    expect(parse(banner)).toEqual({
      id: 'ny-2027',
      title: { en: 'Happy New Year', hi: 'नया साल मुबारक' },
      body: { en: 'One year in weeks.' },
      from: 20261226,
      to: 20270105,
      button: { label: { en: 'Open' }, link: 'until://open/Life' },
    });
  });

  it('needs only an id and an English title', () => {
    expect(parse({ id: 'a', title: 'Hi' })).toEqual({ id: 'a', title: { en: 'Hi' } });
  });

  it.each([
    ['nothing', ''],
    ['not JSON', 'Happy New Year'],
    ['no id', JSON.stringify({ title: 'Hi' })],
    ['no English title', JSON.stringify({ id: 'a', title: { hi: 'नमस्ते' } })],
    ['a bad date', JSON.stringify({ id: 'a', title: 'Hi', from: '26 Dec' })],
  ])('shows no banner for %s', (_name, raw) => {
    expect(parseBanner(raw)).toBeNull();
  });

  it('drops only the button when its link is not allowed', () => {
    const parsed = parse({ ...banner, button: { label: 'Buy', link: 'https://example.com/pay' } });
    expect(parsed?.button).toBeUndefined();
    expect(parsed?.title.en).toBe('Happy New Year');
  });

  it.each([
    'until://open/Premium',
    'until://open/PauseNow',
    'https://developernick1-until.vercel.app/#desktop',
    'https://apps.apple.com/app/id6813366004',
    'https://play.google.com/store/apps/details?id=app.until.time',
  ])('allows %s', link => {
    expect(isAllowedBannerLink(link)).toBe(true);
  });

  it.each([
    'http://apps.apple.com/app/id1',
    'https://apps.apple.com.evil.test/app',
    'https://apps.apple.com@evil.test/app',
    'https://evil.test/?u=https://apps.apple.com',
    'until://increment-counter?id=1',
    'until://open/Countdown',
    'javascript:alert(1)',
    'tel:123',
  ])('refuses %s', link => {
    expect(isAllowedBannerLink(link)).toBe(false);
  });

  it('shows only between its dates, both ends included', () => {
    const parsed = parse(banner)!;
    expect(isBannerOn(parsed, new Date(2026, 11, 25, 23, 59))).toBe(false);
    expect(isBannerOn(parsed, new Date(2026, 11, 26, 0, 0))).toBe(true);
    expect(isBannerOn(parsed, new Date(2027, 0, 5, 23, 59))).toBe(true);
    expect(isBannerOn(parsed, new Date(2027, 0, 6, 0, 0))).toBe(false);
    expect(isBannerOn(parse({ id: 'a', title: 'Hi' })!, new Date(2040, 0, 1))).toBe(true);
  });

  it('speaks the app language and falls back to English', () => {
    const parsed = parse(banner)!;
    expect(bannerTextFor(parsed.title, 'hi')).toBe('नया साल मुबारक');
    expect(bannerTextFor(parsed.title, 'de')).toBe('Happy New Year');
  });
});
