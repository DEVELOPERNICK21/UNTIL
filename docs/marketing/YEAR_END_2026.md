# UNTIL year-end marketing kit (2 Dec 2026 to mid January 2027)

**The idea:** the year really is ending, and UNTIL is the app that shows how much of it is left. The urgency is the calendar, so it is true. That is the whole campaign, in three beats:

1. **December:** "N days left in 2026." Look at your year.
2. **31 December:** "Last day." The quiet one.
3. **1 January:** "Day 1 of 365. Your year, one dot a day." This is the New Year window already planned in `docs/APP_STORE_LISTING.md`, so keep posting through 15 January.

The tone is calm, never guilt. The app's own line is "Year almost done. Be kind to yourself." Do not shame anyone about wasted time; it is the opposite of the product.

## The rules we keep (so nothing here can backfire)

- **No fake scarcity.** No "50% off", "last chance to buy" or "only today" unless a real offer exists and ends when you say it does (see [A real offer](#a-real-offer-only-if-you-want-one)).
- **No numbers we can't back.** No user counts, no "thousands of people", no hours-saved claims. Ratings can be quoted as they are shown on the store.
- **No health claims.** UNTIL shows time. It does not treat anything.
- **Be honest that you are the maker.** Say "I built this" in every community post.
- The phone and watch screens in the assets are real captures with demo data from 16 November ("45 days left", "48.1 years left"). That is fine for a demo, but never present them as your own numbers.
- The life-grid video says "Example: 1,663 of 4,174 weeks" on screen. Keep that label if you edit it.

## What is in the kit

All files are in [`year-end-2026/`](year-end-2026/). Videos are 1080×1920, 9 to 13 seconds, no sound.

| File | Size | Use it for |
|------|------|------------|
| `01-days-left.mp4` | 13 s | **The hero.** The year as 365 dots, the passed ones fill, the few left glow: "29 days left in 2026. What will you do with them?" |
| `02-life-in-weeks.mp4` | 12 s | The life grid fills to an example point: "A good moment to see where you are." |
| `03-widgets.mp4` | 12 s | "Don't open an app to see time left." Home Screen widget, then Day, Month, Year, Life |
| `04-apple-watch.mp4` | 10 s | "And on your wrist": Today, Month, Year, Life screens |
| `05-the-number.mp4` | 10 s | Type only: the number, then "Spend them on purpose." Easiest to re-make each day |
| `post-days-left-feed.png` | 1080×1350 | Instagram or LinkedIn or X feed post |
| `story-days-left.png` | 1080×1920 | Instagram or WhatsApp story |
| `post-new-year-feed.png` | 1080×1350 | **For 1 January.** "2027, Day 1 of 365. Your year, one dot a day." |
| `post-widgets-feed.png`, `post-life-feed.png` | 1080×1350 | Feature posts using the real captures |

**Make the number current.** The videos and posts say "29 days left" because they were made on 2 December. Before each post, run this from the repo root (needs Pillow and ffmpeg):

```bash
python3 scripts/marketing/build_year_end.py --today 2026-12-15     # use the day you post
python3 scripts/marketing/build_year_end.py --only videos          # today's date, videos only
```

On 31 December it says "Last day of 2026". On 1 January it says "364 days left in 2027" and the life video changes to "A new year." It rebuilds everything in about two minutes.

**Music.** The videos have no sound on purpose, so there is no licence problem. Add a trending sound inside Instagram or TikTok when you upload, at low volume. Do not bake in copyrighted music.

## Links to put in posts

**Use one link everywhere: the smart link.** `/download` opens the App Store on an iPhone, Google Play on Android, and a page with both stores and a QR code on a computer. Nobody has to choose, clicks are not split between two links, and the post does not look desperate. **Never paste the two raw store links into a caption or a bio.**

Only the tag changes from channel to channel: `src` is the channel, `med` is how you posted, `cmp` is the campaign. Keep them lower case, no spaces.

| Channel | Link |
|---------|------|
| Instagram bio | `https://developernick1-until.vercel.app/download?src=instagram&med=bio&cmp=yearend2026` |
| Instagram story | `https://developernick1-until.vercel.app/download?src=instagram&med=story&cmp=yearend2026` |
| X / Twitter | `https://developernick1-until.vercel.app/download?src=x&med=post&cmp=yearend2026` |
| Reddit | `https://developernick1-until.vercel.app/download?src=reddit&med=post&cmp=yearend2026` |
| WhatsApp | `https://developernick1-until.vercel.app/download?src=whatsapp&med=message&cmp=yearend2026` |
| LinkedIn | `https://developernick1-until.vercel.app/download?src=linkedin&med=post&cmp=yearend2026` |
| TikTok and YouTube Shorts | `https://developernick1-until.vercel.app/download?src=tiktok&med=bio&cmp=yearend2026` (change `src` to `shorts`), in the profile link or the pinned comment |

The tags reach the store: Play and Firebase show them as source, medium and campaign. **App Store limitation:** `APP_STORE_PROVIDER_TOKEN` (in `src/config/storeUrls.ts` and `website/src/domain/config.ts`) is empty, so App Store Connect cannot group iPhone installs by campaign. Fill it in (App Store Connect, Analytics, Campaigns, "Create campaign link", copy the `pt` value) and the iPhone installs become measurable too.

## Posting plan

Pick one regular time each day and keep it. Do not rely on a "best time" you read online; check your own numbers after a week. One video a week is enough if you cannot do more; the calendar matters more than the volume.

| Date | Days left | Post | Where |
|------|-----------|------|-------|
| **Wed 2 Dec** | 29 | `01-days-left` (hero) + story | Reels, Shorts, TikTok, X, story |
| Fri 4 Dec | 27 | `03-widgets` | Reels, Shorts, TikTok |
| **Tue 8 Dec** | 23 | `02-life-in-weeks` | Reels, Shorts, TikTok, X |
| Fri 11 Dec | 20 | `04-apple-watch` | Reels, Shorts, X |
| **Tue 15 Dec** | 16 | `05-the-number`, re-made for the day | all video platforms |
| Fri 18 Dec | 13 | `post-widgets-feed` or `post-life-feed` | feed, LinkedIn |
| **Tue 22 Dec** | 9 | `01-days-left`, re-made | all video platforms + story |
| Thu 24 Dec | 7 | story only, re-made | story, WhatsApp status |
| **Sat 26 Dec** | 5 | switch the App Store promotional text (below), `05-the-number` re-made | store + video |
| Mon 28 Dec | 3 | `05-the-number`, re-made | all video platforms |
| **Thu 31 Dec** | 0 | `story-days-left` re-made ("Last day") + `01-days-left` re-made | story, Reels |
| **Fri 1 Jan** | 364 | `post-new-year-feed` + `01-days-left` re-made ("364 days left in 2027") | everywhere |
| 4 to 15 Jan | | repeat the widgets, life and watch videos with "A new year" copy | all |

Reply to every comment within the day.

## Copy, ready to paste

Replace `N` with the days left on the day you post. Every caption ends with the link for that channel.

### Instagram Reels, TikTok, YouTube Shorts

**On-screen hook (first 2 seconds):** the video already opens on "2026, one dot a day". Pin this as a comment too.

**Caption A (hero):**
> N days left in 2026.
> Every dot is a day. The orange ones are gone. The rest are still yours.
> UNTIL shows how much of today, this year and your life is left, on your Home Screen, Lock Screen and Apple Watch. Free to start.
> Link in bio.

**Caption B (life in weeks):**
> One dot for every week of an 80-year life. Where are you on the grid?
> The year is ending, which makes it a good week to look. UNTIL shows it, calmly, with no guilt.
> Link in bio.

**Caption C (widgets):**
> Stop opening an app to check the time left. Put it on your Home Screen: day, month, year and life, at a glance.
> Free to start. Link in bio.

**Hashtags (use 5 to 8, not all):** `#timeleft #lifeinweeks #newyear2027 #yearinreview #widgets #iosapps #androidapps #productivityapp #mementomori #indiedev #buildinpublic`

### X / Twitter

**Post 1 (with `01-days-left.mp4`):**
> N days left in 2026.
> I built UNTIL to show it: the year as a grid of dots, plus day, month and life, on your Home Screen and Apple Watch. Free to start.
> [link]

**Post 2 (30 Dec / 31 Dec):**
> Last day of 2026. Not a deadline, just a good moment to look at the year you had and the one that starts tomorrow.

**Post 3 (1 Jan, with `post-new-year-feed.png`):**
> Day 1 of 365. Your year, one dot a day. [link]

### Reddit (one post per community, never copy-paste the same text)

Read each community's self-promotion rule before posting, and skip any that ban app posts (you already skip r/getdisciplined). Candidates: r/SideProject, r/iosapps, r/androidapps, r/AppIdeas, r/InternetIsBeautiful (only if it fits). Lead with the question, not the link, and answer every comment.

**r/SideProject draft:**
> **Title:** I built an app that shows how much of the year (and your life) is left. 29 days to go.
> I'm the solo maker. UNTIL turns time into dots: a year is 365, a life is about 4,000 weeks. It's on iPhone, Android and Apple Watch, with Home Screen and Lock Screen widgets. Free to start.
> What I'd like feedback on: do you understand what it does in the first 10 seconds, and does it feel calm or guilt-inducing? I want calm.
> [link]

### LinkedIn (short, one post)

> The year has N days left. I built UNTIL to make time visible without making it stressful: the year, the month, the day and a lifetime as dots, on your Home Screen and Apple Watch. If you build or run things, the year-end is a good week to look at where your time went. Feedback welcome. [link]

### WhatsApp status and personal messages

> Hi [name], I made an app called UNTIL. It shows how many days are left in the year, and in your life, on your phone's Home Screen. Only N days left in 2026. Would you try it and tell me honestly what you think? [link]

Personal messages to people who know you are the easiest first installs and first ratings. Send 10 a day for a week.

### Hindi and Marathi (your pricing and your Play buyers are India-first)

Have a native speaker read these before you post, as your docs already say for the store text.

**Hindi:**
> 2026 खत्म होने में N दिन बचे हैं। अपना बचा हुआ समय देखिए: होम स्क्रीन, लॉक स्क्रीन और Apple Watch पर। मुफ़्त शुरुआत।

**Marathi:**
> 2026 संपायला N दिवस उरले आहेत. तुमचा उरलेला वेळ पहा: होम स्क्रीन, लॉक स्क्रीन आणि Apple Watch वर. मोफत सुरुवात.

## Store side (free, and the part that keeps working after the posts)

1. **26 December: switch the App Store promotional text.** It needs no review. The line is already in `docs/APP_STORE_LISTING.md`:
   > The year is a number. See how much of it is left, on your Home Screen, Lock Screen and Apple Watch. Free to start.
2. **Create an App Store In-App Event** in App Store Connect (the Events section of your app) called something like "Your 2027, one dot a day", running about 26 Dec to 15 Jan. It can show on the product page and in search, and costs nothing. It needs Apple's review, so submit it by about 20 December. Check the lead time in the console; I could not see your account to confirm it.
3. **Play: use "What's new" and, if your console offers it, Promotional content** for the same window. I could not check your Play Console, so confirm what is available there.
4. **Ratings.** The store shows 5.0 from 3 ratings on iPhone and 5.0 from 11 on Android. A page with more ratings converts better. The in-app prompt exists; ask the first people who message you back, in person, and reply to every review.
5. **Keep the new screenshots.** The nine iPhone slides are live. Slide 5 shows "45 days left"; retake it for a later version if the date matters to you.

### A real offer (only if you want one)

If you decide to give a real discount for the year end, create it in the stores (an App Store promotional or introductory offer, or a Play promo code or price offer) with a real end date, then say exactly that in the post. Do not mention a discount in any caption unless it exists. Your pricing strategy is in `docs/MONETIZATION_STRATEGY.md`. Whether to discount, and which plan, is your decision; I have not created or changed any offer.

## How to know what worked

After 10 days, compare these (the campaign tags above make it possible):

- **Play Console:** installs by source (`yearend2026`), and store-listing visitors to installs.
- **App Store Connect:** impressions, product page views, downloads (once the provider token is filled in, by campaign).
- **Firebase and PostHog:** first-open source, onboarding completion and paywall views for installs that came from the campaign. The onboarding steps are in `docs/ANALYTICS_FUNNEL.md`.

Keep a posting that gets saves and shares even if the install count is small; that is the one to repeat in January. If a channel brings nothing after four posts, stop it and put the time into the one that works.

## Before you post: a short checklist

- [ ] Number is current (re-run the script on the posting day)
- [ ] The smart link for that channel is in the caption, not the raw store links
- [ ] "I built this" is said in community posts
- [ ] Hindi and Marathi read by a native speaker
- [ ] No discount, user count or claim in the caption that you cannot show
