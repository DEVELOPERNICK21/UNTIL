# Changing UNTIL without a store release

There are three ways a change reaches people. Use the first one that can do the job.

| I want to change | How |
|---|---|
| Christmas and New Year look dates | **Switch** |
| A message on the Home screen | **Switch** |
| Turn the Goals screens or the student price off | **Switch** |
| Wording, screens or bugs in the JavaScript (`src/`) | **Over-the-air update** ([set up once](#set-up-once-owner) first) |
| Widgets, Watch app, Dynamic Island, app icon, splash screen | **Store release** |
| Anything in `ios/` or `android/`, a new permission, a new library with native code, a React Native upgrade | **Store release** |
| New artwork inside a widget (for example a new hat) | **Store release** |
| A new switch | **Store release** (or an over-the-air update) |
| Prices | App Store Connect and Play Console. No release. The rupee figures in `src/config/monetization.ts` only show when the store cannot be reached. |
| The "What's new, please update" sheet | The website, see [APP_UPDATES.md](./APP_UPDATES.md) |

**Switches only work on phones that have installed a release containing them.** Older builds ignore them.

---

## Switches (Firebase Remote Config)

Console: <https://console.firebase.google.com/project/until-b7624/config> (if it says you have no access, change Google account). Remote Config is free.

Nothing needs to be in the console. A missing or mistyped value means the app behaves as it shipped.

| Name | Type | What it does | Without it |
|---|---|---|---|
| `holiday_looks` | JSON | When Ember wears a holiday hat (app and widgets) | 15–25 Dec Christmas, 26 Dec–10 Jan New Year |
| `home_banner` | JSON | One message card on Home | No banner |
| `goals_enabled` | Boolean | `false` sends the Goals button to "coming soon" | `true` |
| `student_plan_enabled` | Boolean | `false` hides the student yearly plan on the paywall. People who bought it keep it. | `true` |

### `holiday_looks`

```json
[
  { "look": "christmas", "from": "12-15", "to": "12-25" },
  { "look": "newyear", "from": "12-26", "to": "01-10" }
]
```

- `look` is `christmas` or `newyear`. A new look needs a release.
- `"12-15"` means every year. `"2027-12-15"` means that year only. Use the same form for `from` and `to`.
- Both days are included. If two ranges overlap, the one listed first wins.
- `[]` turns holiday looks off.
- One mistake anywhere and the whole value is ignored.
- Widgets pick up new dates the next time the app is opened. The Watch app has no holiday looks. The website keeps its own dates in `website/src/domain/season.ts`.

### `home_banner`

```json
{
  "id": "new-year-2027",
  "title": { "en": "A new year is coming", "hi": "नया साल आ रहा है" },
  "body": "Set a countdown for the first thing you want to do in it.",
  "from": "2026-12-26",
  "to": "2027-01-10",
  "button": { "label": "Open countdowns", "link": "until://open/Countdowns" }
}
```

- `id` and an English `title` are required. The rest is optional.
- Each text is either one string (shown to everyone) or one per language: `en`, `hi`, `mr`, `es`, `de`, `fr`, `pt-BR`, `id`, `ru`, `tr`, `ja`. Missing languages show English.
- Closing a banner hides that `id` for good. **Give every new message a new `id`.**
- `from` and `to` are full dates (`YYYY-MM-DD`). A mistyped date hides the banner.
- `link` is either a screen in the app or an `https://` page on `developernick1-until.vercel.app`, `apps.apple.com` or `play.google.com`. Anything else drops the button.
- Screens: `DayDetail`, `MonthDetail`, `YearDetail`, `Life`, `DailyTasks`, `HourCalculation`, `Countdowns`, `CustomCounters`, `Badges`, `Premium`, `Pause`, `PauseNow` (written `until://open/<Screen>`).
- Do not mention Google Play or Android in a banner that iPhones see (Apple 2.3.10). Use a condition per platform.
- Analytics: `home_banner_shown`, `home_banner_tap`, `home_banner_dismiss`, each with `banner_id`.

### Publish a switch

1. Open Remote Config and choose **Add parameter** (the first time: **Create configuration**).
2. Type the name exactly, pick the type from the table, paste the value.
3. To reach a few people first, set the default to **Use in-app default**, then **Add new → Conditional value → Create condition → User in random percentage → 10%**.
4. **Publish changes.**
5. On your phone: open the app, leave it, come back. To widen, raise the percentage; for everyone, move the value into the default and remove the condition.

Conditions can also target iOS or Android (**App**), **Version**, **Build number**, country and language. While a build is only in TestFlight or Play internal testing, target its build number to try a switch on testers only.

**How fast:** the app downloads when opened or returned to (at most once an hour) and uses the new value the *next* time it is opened or returned to, so a screen never changes while someone is looking at it. Offline phones keep what they last had.

### Roll back a switch

- Remote Config → the **clock icon** (change history) → pick the last good version → **Roll back**.
- Or delete the parameter and publish: phones return to the built-in behaviour.

It takes as long to reach phones as publishing did. A banner someone closed stays closed.

---

## Over-the-air updates

[Hot Updater](https://hot-updater.dev) on your own Cloudflare account. The app side is built in but **switched off**: a build without `UNTIL_OTA_URL` and `UNTIL_OTA_API_KEY` never looks for an update.

An update replaces the JavaScript and the pictures the JavaScript loads. It can never change widgets, the Watch app or any native code.

**What a phone does:** it asks for an update each time the app starts, downloads in the background and uses it at the following start. After a rollback, the app restarts itself once. An update that fails before the first screen is undone by the phone (Android closes once and then opens normally; iOS reloads). A crash later than that is not undone, so watch Crashlytics.

**Which phones get it:** only builds whose native code matches the one the update was made for (the "fingerprint", recorded in `fingerprint.json`). Debug builds never update.

### Set up once (owner)

1. Update Node on the Mac to 24.22.1 or later: `nvm install 24` then `nvm alias default 24`. The update tool refuses older versions.
2. In the Cloudflare dashboard, open **Storage & databases → R2** and turn it on. Cloudflare asks for a payment card even though the first 10 GB are free.
3. Add the tools: `yarn add --dev --exact hot-updater@1.2.9 @hot-updater/cloudflare@1.2.9`, then `npm install --package-lock-only --ignore-scripts`.
4. Run `npx hot-updater init --build react-native-cli --provider cloudflare`. It signs you in to Cloudflare and asks for two tokens that you create: D1 (**D1 Edit**) and R2 (**Object Read & Write**). Keep the app code that is already in this repository if it offers to change it.
5. Put the server address and the client key it prints into `.env` as `UNTIL_OTA_URL` and `UNTIL_OTA_API_KEY`, and into the Codemagic group `until_release`.
6. Commit `hot-updater.config.ts` and `fingerprint.json`. **Never commit `.env.hotupdater`**: it holds your server's secrets.
7. If Codemagic builds the app, set its `node` version to 24.22.1 or later too.
8. **Decide about signing now** (below), then ship a store release. Say in the review notes that the app downloads JavaScript fixes.
9. Before that release reaches the public, publish a small test update to the TestFlight or internal-testing build, see it arrive, and roll it back.

### Signing (recommended, decide before the release)

With signing, phones refuse any update not signed with your key, so someone who gets into your Cloudflare account still cannot push code to your users. The public key has to be inside the store build: adding or removing it later needs another store release.

```bash
npx hot-updater secrets issue bundle-signing-key
```

Add `signing: secret("bundle-signing-key"),` to `hot-updater.config.ts` (with `secret` imported from `hot-updater`), then put the public key into the iOS and Android projects and commit:

```bash
npx hot-updater keys export-public
```

### Publish

1. Merge to `main`, check `main` out, run `yarn install`.
2. Try the change on a release build.
3. Publish to 10% of phones, one platform at a time:

```bash
yarn ota:publish ios
```

```bash
yarn ota:publish android
```

It refuses if a key in `.env` is missing or is a test key, or the code is not committed and on `main`. The keys are baked into the update, so a wrong one would break purchases or cut phones off from later updates.

4. Watch Crashlytics for a day. Reports carry `ota_bundle`, the id of the JavaScript that was running.
5. Widen to everyone (1000 is 100%, 250 is 25%):

```bash
npx hot-updater bundle update <id> --rollout-cohort-count 1000 -y
```

`npx hot-updater bundle list --platform ios` shows the ids.

### Roll back

```bash
npx hot-updater bundle disable <id> -y
```

Phones that have it go back to the previous update, or to the JavaScript in the app, the next time they check. Then fix the code and publish again.

### After any native change

A change in `ios/`, `android/` or to a library with native code needs a store release. Before building it, run `npx hot-updater fingerprint create` and commit `fingerprint.json`. Publishing stops with "Fingerprint mismatch" if you forget.

After that, updates made from `main` reach only the new release. To fix an older version still in use, publish from a branch made from that release.

---

## Apple and Google rules

Both stores let an app download JavaScript and settings. Neither lets that become a way around review.

- **Same app, same purpose.** Downloaded JavaScript must not change what the app is for, get around the system's security, or open a store of other apps ([Apple licence 3.3.1(B)](https://developer.apple.com/support/terms/apple-developer-program-license-agreement/)). Apple's [guideline 2.5.2](https://developer.apple.com/app-store/review/guidelines/) is stricter in wording: no downloaded code that introduces or changes features. So send fixes and small changes over the air; send new features through review.
- **Nothing hidden.** A switch may only turn on, off or re-date something App Review has already seen (2.5.19, 2.3.1). Mention the switches in the review notes.
- **Paid things stay in the store.** Never unlock Premium another way, and never link to a page that sells it outside the App Store or Google Play (Apple 3.1.1, Play payments policy).
- **Google:** an app may not update its native code outside Google Play. JavaScript run by the app's engine is allowed, but must still follow Play policy ([Device and Network Abuse](https://support.google.com/googleplay/android-developer/answer/9888379)).

---

## Adding a switch (developers)

1. Add its name and in-app default in `src/shared/remoteSwitches/switches.ts`, and read it in `parseSwitches`. A value that cannot be read must leave the shipped behaviour.
2. Read it in the app with `useRemoteSwitches()`.
3. If a widget needs it, hand it to native code as `src/shared/platform/widgetSeason.ts` does.
4. Test it in `__tests__/remoteSwitches.test.ts` and add it to the table above.
