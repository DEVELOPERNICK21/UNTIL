import {
  cleanTag,
  detectPlatform,
  downloadPath,
  downloadUrl,
  parseTags,
  storeUrl,
} from '../website/src/domain/downloadLink';
import {
  appStoreCampaignUrl,
  playStoreCampaignUrl,
} from '../src/config/storeUrls';

const IPHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
const IPAD =
  'Mozilla/5.0 (iPad; CPU OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
const IPAD_DESKTOP_MODE =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15';
const ANDROID =
  'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36';
const ANDROID_CUBOT =
  'Mozilla/5.0 (Linux; Android 12; CUBOT X30) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36';
const WINDOWS =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';
const GOOGLEBOT_PHONE =
  'Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)';

describe('detectPlatform', () => {
  test.each([
    ['an iPhone', IPHONE, 'ios'],
    ['an iPad that shows phone sites', IPAD, 'ios'],
    ['an Android phone', ANDROID, 'android'],
    // The phone maker CUBOT ends in "bot". It is a customer, not a crawler.
    ['an Android phone made by CUBOT', ANDROID_CUBOT, 'android'],
    ['Windows', WINDOWS, 'other'],
    // iPadOS calls itself a Mac by default. The page tells it apart by its touch screen.
    ['an iPad in desktop mode (looks like a Mac)', IPAD_DESKTOP_MODE, 'other'],
  ])('%s -> %s', (_name, userAgent, expected) => {
    expect(detectPlatform(userAgent)).toBe(expected);
  });

  test.each([
    ['Googlebot on a phone says "Android" but must get the page', GOOGLEBOT_PHONE],
    ['WhatsApp link preview', 'WhatsApp/2.23.20.0 A'],
    ['Facebook and Instagram link preview', 'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)'],
    ['Slack link preview', 'Slackbot-LinkExpanding 1.0 (+https://api.slack.com/robots)'],
    ['Telegram link preview', 'TelegramBot (like TwitterBot)'],
    ['X link preview', 'Twitterbot/1.0'],
    ['Bing on a phone', 'Mozilla/5.0 (iPhone; CPU iPhone OS 7_0 like Mac OS X) AppleWebKit/537.51.1 (KHTML, like Gecko) Version/7.0 Mobile/11A465 Safari/9537.53 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)'],
  ])('%s gets the page, not a redirect', (_name, userAgent) => {
    expect(detectPlatform(userAgent)).toBe('other');
  });

  test('no user agent at all gets the page', () => {
    expect(detectPlatform(undefined)).toBe('other');
    expect(detectPlatform(null)).toBe('other');
    expect(detectPlatform('')).toBe('other');
  });
});

describe('cleanTag', () => {
  test('keeps lower-case letters, digits, "-" and "_"', () => {
    expect(cleanTag('Instagram')).toBe('instagram');
    expect(cleanTag('year_end-2026')).toBe('year_end-2026');
  });

  test('turns anything else into one dash, and trims dashes from the ends', () => {
    expect(cleanTag('year end 2026')).toBe('year-end-2026');
    expect(cleanTag('  bio!! ')).toBe('bio');
  });

  test('cannot carry a second parameter, a script or a line break to the store', () => {
    const cleaned = cleanTag('a&utm_source=evil<script>%0d%0aX-Evil:1');
    expect(cleaned).toMatch(/^[a-z0-9_-]*$/);
    expect(cleaned).not.toContain('&');
    expect(cleaned).not.toContain('=');
  });

  test('is at most 24 characters', () => {
    expect(cleanTag('a'.repeat(200))).toHaveLength(24);
  });

  test('uses the fallback for empty or all-symbol values, and the first of a repeated value', () => {
    expect(cleanTag(undefined, 'x')).toBe('x');
    expect(cleanTag('', 'x')).toBe('x');
    expect(cleanTag('???', 'x')).toBe('x');
    expect(cleanTag(['first', 'second'])).toBe('first');
  });
});

describe('parseTags', () => {
  test('a link with no tags still gets names the reports can show', () => {
    expect(parseTags({})).toEqual({ source: 'smartlink', medium: 'link' });
  });

  test('reads src, med and cmp', () => {
    expect(parseTags({ src: 'Instagram', med: 'bio', cmp: 'yearend2026' })).toEqual({
      source: 'instagram',
      medium: 'bio',
      campaign: 'yearend2026',
    });
  });

  test('leaves the campaign out when it is empty', () => {
    expect(parseTags({ src: 'x', med: 'post', cmp: '!!!' })).toEqual({ source: 'x', medium: 'post' });
  });
});

describe('storeUrl', () => {
  const tags = { source: 'instagram', medium: 'bio', campaign: 'yearend2026' };

  test('Google Play carries the tags as the install referrer', () => {
    expect(storeUrl('android', tags)).toBe(
      'https://play.google.com/store/apps/details?id=app.until.time&referrer=utm_source%3Dinstagram%26utm_medium%3Dbio%26utm_campaign%3Dyearend2026',
    );
  });

  test('the App Store carries them as one campaign name', () => {
    expect(storeUrl('ios', tags)).toBe(
      'https://apps.apple.com/app/id6813366004?ct=instagram_bio_yearend2026&mt=8',
    );
  });

  test('without a campaign there is no utm_campaign and no trailing underscore', () => {
    const plain = { source: 'x', medium: 'post' };
    expect(storeUrl('android', plain)).not.toContain('utm_campaign');
    expect(storeUrl('ios', plain)).toContain('ct=x_post&');
  });

  test('the App Store campaign name is cut at 40 characters', () => {
    const long = { source: 'a'.repeat(24), medium: 'b'.repeat(24), campaign: 'c'.repeat(24) };
    const ct = new URL(storeUrl('ios', long)).searchParams.get('ct') ?? '';
    expect(ct).toHaveLength(40);
  });

  test('builds the same links as the app does for the same tags', () => {
    // The app (src/config/storeUrls.ts) and the website keep separate copies of these rules.
    // Two spellings would split one channel into two rows in Firebase.
    expect(storeUrl('android', tags)).toBe(playStoreCampaignUrl(tags));
    expect(storeUrl('ios', tags)).toBe(appStoreCampaignUrl(tags));
  });

  test('puts the provider token first once there is one, like the app does', () => {
    jest.isolateModules(() => {
      jest.doMock('../website/src/domain/config', () => {
        const actual = jest.requireActual('../website/src/domain/config');
        return { ...actual, APP_STORE_PROVIDER_TOKEN: '1l2m3n' };
      });
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const { storeUrl: withToken } = require('../website/src/domain/downloadLink');
      expect(withToken('ios', tags)).toBe(
        'https://apps.apple.com/app/id6813366004?pt=1l2m3n&ct=instagram_bio_yearend2026&mt=8',
      );
    });
    jest.dontMock('../website/src/domain/config');
  });
});

describe('downloadPath and downloadUrl', () => {
  test('write the link the buttons and the QR code use', () => {
    const tags = { source: 'website', medium: 'button', campaign: 'header' };
    expect(downloadPath(tags)).toBe('/download?src=website&med=button&cmp=header');
    expect(downloadUrl(tags)).toBe(
      'https://developernick1-until.vercel.app/download?src=website&med=button&cmp=header',
    );
  });

  test('leave out the campaign when there is none', () => {
    expect(downloadPath({ source: 'x', medium: 'post' })).toBe('/download?src=x&med=post');
  });

  test('a link we write is read back unchanged', () => {
    const tags = { source: 'qr', medium: 'download-page', campaign: 'youtube' };
    const params = new URL(downloadUrl(tags)).searchParams;
    expect(
      parseTags({
        src: params.get('src') ?? undefined,
        med: params.get('med') ?? undefined,
        cmp: params.get('cmp') ?? undefined,
      }),
    ).toEqual(tags);
  });
});
