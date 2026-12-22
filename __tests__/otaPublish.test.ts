/** The publish command refuses what would break phones that take the update. */

const { parseArgs, envProblems } = require('../scripts/ota-publish');

const good = {
  UNTIL_OTA_URL: 'https://updates.example.workers.dev',
  UNTIL_OTA_API_KEY: 'client-key',
  UNTIL_GOOGLE_WEB_CLIENT_ID: 'id.apps.googleusercontent.com',
  REVENUECAT_API_KEY_IOS: 'appl_x',
  REVENUECAT_API_KEY_ANDROID: 'goog_x',
  UNTIL_POSTHOG_API_KEY: 'phc_x',
};
const problems = (change: object, platform = 'ios') =>
  envProblems({ ...good, ...change }, platform, { hasPostHogFile: false });

it('publishes to a tenth of phones unless told otherwise', () => {
  expect(parseArgs(['ios'])).toEqual({ platform: 'ios', rollout: 10 });
  expect(parseArgs(['android', '100'])).toEqual({
    platform: 'android',
    rollout: 100,
  });
});

it.each([[[]], [['web']], [['ios', '0']], [['ios', '101']], [['ios', 'all']]])(
  'refuses the arguments %j',
  args => {
    expect(parseArgs(args).error).toBeTruthy();
  },
);

it('accepts the keys a store build uses', () => {
  expect(problems({})).toEqual([]);
  expect(problems({}, 'android')).toEqual([]);
});

it.each([
  [{ REVENUECAT_API_KEY_IOS: 'test_x' }, 'REVENUECAT_API_KEY_IOS'],
  [{ REVENUECAT_API_KEY_IOS: '' }, 'REVENUECAT_API_KEY_IOS'],
  [{ UNTIL_OTA_URL: '' }, 'UNTIL_OTA_URL'],
  [{ UNTIL_OTA_URL: 'http://localhost:3000' }, 'UNTIL_OTA_URL'],
  [{ UNTIL_OTA_API_KEY: ' ' }, 'UNTIL_OTA_API_KEY'],
  [{ UNTIL_GOOGLE_WEB_CLIENT_ID: '' }, 'UNTIL_GOOGLE_WEB_CLIENT_ID'],
  [{ UNTIL_POSTHOG_API_KEY: '' }, 'UNTIL_POSTHOG_API_KEY'],
  [{ UNTIL_POSTHOG_DEV: '1' }, 'UNTIL_POSTHOG_DEV'],
])('refuses %j', (change, name) => {
  expect(problems(change)).toEqual([expect.stringContaining(name)]);
});
