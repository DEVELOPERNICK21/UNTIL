#!/usr/bin/env node
/**
 * Publishes the JavaScript as an over-the-air update, after checking what a build on this Mac can
 * get wrong. Keys are inlined from this machine's .env, so a missing or test key would reach
 * every phone that takes the update, and a missing update address would cut those phones off
 * from later updates.
 *
 *   yarn ota:publish ios          # to 10% of phones
 *   yarn ota:publish android 100  # to everyone
 */

const fs = require('fs');
const path = require('path');
const { execFileSync, spawnSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const DEFAULT_ROLLOUT = 10;
/** Uncommitted changes here would be published without having been reviewed. */
const BUNDLED_PATHS = [
  'src',
  'App.tsx',
  'index.js',
  'app.json',
  'babel.config.js',
  'metro.config.js',
  'package.json',
  'fingerprint.json',
];
const STORE_KEYS = {
  ios: { name: 'REVENUECAT_API_KEY_IOS', prefix: 'appl_' },
  android: { name: 'REVENUECAT_API_KEY_ANDROID', prefix: 'goog_' },
};

function parseArgs([platform, percent]) {
  if (!STORE_KEYS[platform]) {
    return {
      error: 'Say which platform: yarn ota:publish ios|android [percent]',
    };
  }
  const rollout = percent === undefined ? DEFAULT_ROLLOUT : Number(percent);
  if (!Number.isInteger(rollout) || rollout < 1 || rollout > 100) {
    return {
      error: `The share of phones is a whole number from 1 to 100, not "${percent}".`,
    };
  }
  return { platform, rollout };
}

function envProblems(env, platform, { hasPostHogFile }) {
  const value = name => (env[name] || '').trim();
  const problems = [];
  if (!value('UNTIL_OTA_URL').startsWith('https://')) {
    problems.push(
      'UNTIL_OTA_URL must be the https address of the update server.',
    );
  }
  for (const name of ['UNTIL_OTA_API_KEY', 'UNTIL_GOOGLE_WEB_CLIENT_ID']) {
    if (!value(name)) problems.push(`${name} is empty.`);
  }
  const { name, prefix } = STORE_KEYS[platform];
  if (!value(name).startsWith(prefix)) {
    problems.push(`${name} must be the ${prefix} key used in store builds.`);
  }
  if (!value('UNTIL_POSTHOG_API_KEY') && !hasPostHogFile) {
    problems.push('UNTIL_POSTHOG_API_KEY is empty, so analytics would stop.');
  }
  if (value('UNTIL_POSTHOG_DEV') === '1') {
    problems.push('UNTIL_POSTHOG_DEV=1 is for development. Remove it.');
  }
  return problems;
}

function git(...args) {
  return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' }).trim();
}

function repositoryProblems() {
  const problems = [];
  for (const file of ['hot-updater.config.ts', 'fingerprint.json']) {
    if (!fs.existsSync(path.join(ROOT, file))) {
      problems.push(`${file} is missing. Set Hot Updater up first.`);
    }
  }
  if (git('status', '--porcelain', '--', ...BUNDLED_PATHS)) {
    problems.push(
      'There are uncommitted changes to the app. Commit and merge them first.',
    );
  }
  git('fetch', '--quiet', 'origin', 'main');
  try {
    git('merge-base', '--is-ancestor', 'HEAD', 'origin/main');
  } catch {
    problems.push('This commit is not on origin/main. Merge it first.');
  }
  return problems;
}

/** The values babel.config.js would inline: the shell wins over .env. */
function buildEnv() {
  const file = path.join(ROOT, '.env');
  const fromFile = fs.existsSync(file)
    ? require('dotenv').parse(fs.readFileSync(file))
    : {};
  return { ...fromFile, ...process.env };
}

function main(argv) {
  const { error, platform, rollout } = parseArgs(argv);
  if (error) {
    console.error(error);
    return 1;
  }
  const problems = [
    ...envProblems(buildEnv(), platform, {
      hasPostHogFile: fs.existsSync(
        path.join(ROOT, 'src/config/analytics.local.ts'),
      ),
    }),
    ...repositoryProblems(),
  ];
  if (problems.length) {
    console.error(`Not published:\n- ${problems.join('\n- ')}`);
    return 1;
  }
  console.log(`Publishing to ${rollout}% of ${platform} phones.`);
  const message = git('log', '-1', '--format=%h %s');
  const result = spawnSync(
    'npx',
    [
      '--no-install',
      'hot-updater',
      'deploy',
      '-p',
      platform,
      '-r',
      String(rollout),
      '-m',
      message,
    ],
    { cwd: ROOT, stdio: 'inherit' },
  );
  return result.status ?? 1;
}

if (require.main === module) process.exit(main(process.argv.slice(2)));

module.exports = { parseArgs, envProblems };
