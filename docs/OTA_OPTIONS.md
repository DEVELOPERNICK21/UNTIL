# Over-the-air updates: two options

**Decided 22 December 2026: Hot Updater with Cloudflare.** It is built into the app and switched off until set up; steps are in [RELEASING_WITHOUT_STORE.md](./RELEASING_WITHOUT_STORE.md). The comparison below is why.

Prices and requirements were read from the official pages that day. Check them again before signing up.

| | Hot Updater (on your Cloudflare) | Expo EAS Update |
|---|---|---|
| Who runs the server | You, in your own Cloudflare account | Expo |
| Cost to start | Free within Cloudflare's free limits (R2 asks for a card) | Free: 1,000 users who download an update in a month, 100 GiB |
| Cost when bigger | Workers paid plan from $5 a month, above 100,000 requests a day | $19 a month for 3,000 users, then $0.005 each. $199 a month for 50,000 |
| Signed updates (refuses a tampered one) | Included | Only on the $199 plan and above |
| Lowest iOS | Stays 15.1 | **Becomes 16.4** (Expo SDK 57, the one for React Native 0.86) |
| Changes to this app | A config file and a few lines in `AppDelegate.swift`, `MainApplication.kt` and the JavaScript entry | Adds Expo modules: `AppDelegate`, `SceneDelegate`, `MainActivity`, `MainApplication`, Gradle, Podfile, Babel and Metro all change |
| Send to a small share first | Yes | Yes |
| Roll back | Turn the release off in its console | One command |
| If an update crashes | Goes back by itself if it fails before the first screen, and checks again after later crashes | Goes back by itself only if it crashes before anything appears |
| Tied to the native version | Yes (fingerprint or app version) | Yes (fingerprint or app version) |
| Maturity | One open-source project (MIT), version 1.2.9, changes often | Years in use, well documented |
| Tools | Needs Node 22.23.4+, 24.22.1+ or 26.12.1+ (this Mac had 24.18.0) | Needs Xcode 26.4+ |

## At this app's size

A release build of the JavaScript and its pictures is about 4.3 MB zipped, so each update costs a phone roughly that much.

- **Expo:** 100 GiB is about 23,000 downloads a month. The 1,000-user limit is reached first, and the free plan stops at its limit instead of billing.
- **Cloudflare:** each app open asks whether there is an update. 100,000 such requests a day are free, and downloads from its storage (R2) have no transfer fee. The first 10 GB stored are free. Turning R2 on needs a payment card.
- **Hot Updater on Firebase** would need the project moved to the paid Blaze plan (billing is off today).
- **Hot Updater on Supabase** is possible, but a free project pauses after a week without activity, which is a poor fit for an update server.

## Found while building it

- **Android needed a fix.** To restart after an update, the library starts the app in a second process for a moment. UNTIL's startup code crashed there, so the app closed instead of reopening. `MainApplication` now does nothing in that process.
- Neither has been tried against a real server or on a real phone yet. Do that in TestFlight and Play internal testing before the first public release that can update.

## Sources

- Expo: <https://docs.expo.dev/bare/installing-updates/>, <https://docs.expo.dev/versions/latest/>, <https://docs.expo.dev/eas-update/rollouts/>, <https://docs.expo.dev/eas-update/rollbacks/>, <https://docs.expo.dev/eas-update/error-recovery/>, <https://expo.dev/pricing>
- Hot Updater: <https://hot-updater.dev/docs/get-started/app-setup>, <https://hot-updater.dev/docs/get-started/installation>
- Cloudflare: <https://developers.cloudflare.com/workers/platform/pricing/>, <https://developers.cloudflare.com/r2/pricing/>
