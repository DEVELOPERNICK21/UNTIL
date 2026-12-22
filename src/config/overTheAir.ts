/**
 * Over-the-air JavaScript updates. Both values are inlined from .env when the JavaScript is
 * bundled (see babel.config.js); without them the app never looks for an update. The key only
 * lets a phone ask for updates and ships inside the app. It stays in .env because this
 * repository is public.
 */

// The app's tsconfig has no Node types; babel replaces these reads with the values.
declare const process: { env: Record<string, string | undefined> };

export const OTA_SERVER_URL = (process.env.UNTIL_OTA_URL ?? '').trim();
export const OTA_API_KEY = (process.env.UNTIL_OTA_API_KEY ?? '').trim();
