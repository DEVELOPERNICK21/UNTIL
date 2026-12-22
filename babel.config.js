const path = require('path');

// Release Gradle runs with cwd=android/, so load .env from the repo root.
require('dotenv').config({ path: path.join(__dirname, '.env') });

module.exports = {
  presets: ['module:@react-native/babel-preset'],
  plugins: [
    [
      'transform-inline-environment-variables',
      {
        include: [
          'UNTIL_POSTHOG_API_KEY',
          'UNTIL_POSTHOG_HOST',
          'UNTIL_POSTHOG_DEV',
          'UNTIL_GOOGLE_WEB_CLIENT_ID',
          'REVENUECAT_API_KEY_IOS',
          'REVENUECAT_API_KEY_ANDROID',
          'UNTIL_OTA_URL',
          'UNTIL_OTA_API_KEY',
        ],
      },
    ],
  ],
};
