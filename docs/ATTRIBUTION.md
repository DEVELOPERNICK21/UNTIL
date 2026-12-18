# Attribution — knowing which channel brings paying users

Before this, every user in Firebase was "Direct". Tag every link you post and the Acquisition report (Firebase → Reports → Acquisition → User acquisition, "First user source / medium / campaign") shows where installs, onboarding completions and purchases came from.

## Android: tag the Play link

Play passes the `referrer` value through the install, and Firebase reads it automatically. Build links with `playStoreCampaignUrl` in `src/config/storeUrls.ts`, or write them by hand:

```
https://play.google.com/store/apps/details?id=app.until.time&referrer=utm_source%3D<source>%26utm_medium%3D<medium>%26utm_campaign%3D<campaign>
```

| Where you post it | source | medium | campaign |
|-------------------|--------|--------|----------|
| Instagram bio / story | `instagram` | `bio` or `story` | launch name |
| Reddit post | `reddit` | `post` | subreddit or launch name |
| YouTube description | `youtube` | `description` | video name |
| X / Threads | `x` | `post` | |
| The website's Play button | `website` | `button` | |
| QR code on a poster or video | `qr` | `offline` | place or event |
| A friend's shared snapshot (automatic) | `share` | `snapshot` | `viral` |

Keep names lower case, no spaces. Use the same source and medium spelling every time, or the report splits one channel into two rows.

## iPhone: tag the App Store link

App Store links take a campaign name (`ct`, at most 40 characters). Build them with `appStoreCampaignUrl` in `src/config/storeUrls.ts`, or write them by hand:

```
https://apps.apple.com/app/id6813366004?pt=<provider token>&ct=<source>_<medium>_<campaign>&mt=8
```

App Store Connect only groups downloads by campaign when the link also carries your **provider token**: App Store Connect → Analytics → Campaigns → "Create campaign link" shows it. Paste it once into `APP_STORE_PROVIDER_TOKEN` in `src/config/storeUrls.ts` (the app) and in `website/src/domain/config.ts` (the website and the smart link). Until then the links open the app page and carry the name, but Connect cannot report on them.

Anywhere else (a web page, a poster) use the site link: `siteCampaignUrl` (`?utm_source=…&utm_medium=…`).

## What is already tagged

- Shared snapshots: the caption's link is `shareInviteUrl(Platform.OS)`. Android → Play with `utm_source=share`; iPhone → the App Store with `ct=share_snapshot_viral`; anything else → the site.
- Every download button on the website goes through the smart link (below), tagged `src=website&med=button&cmp=<place>` where the place is `header`, `cinematic`, `hero`, `pricing`, `closing` or `play`.

## The smart link: one link for every post

Post `https://developernick1-until.vercel.app/download` with a tag, never the two raw store links. One link keeps the clicks together, the reader does not have to choose, and it works on any device:

| Device | What `/download` does |
|--------|-----------------------|
| iPhone, iPod | opens the App Store listing (a 307 redirect) |
| iPad | the page notices the touch screen and sends it to the App Store |
| Android | opens the Google Play listing |
| Computer, link-preview bots, search crawlers | a page with both store buttons and a QR code. The QR code points at the smart link again, so a phone that scans it lands in its own store |

```
https://developernick1-until.vercel.app/download?src=<source>&med=<medium>&cmp=<campaign>
```

`src` and `med` use the same names as the tables above; `cmp` is optional. They are cleaned to lower case letters, digits, `-` and `_` (24 characters at most) and then become Play's `utm_source`, `utm_medium` and `utm_campaign`, and the App Store's `ct` (`<source>_<medium>_<campaign>`, 40 characters at most). A link with no tags is recorded as `smartlink` / `link`. The QR code on the page is recorded as `qr` / `download-page`, with the source the visitor arrived from as the campaign.

The code is `website/src/domain/downloadLink.ts` (rules, tested in `__tests__/downloadLink.test.ts`) and `website/src/app/(marketing)/download/page.tsx`. The QR code is drawn by our own encoder, `website/src/lib/qr.ts`, so the link is never sent to another service.
