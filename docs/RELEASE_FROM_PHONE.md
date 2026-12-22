# Release and change UNTIL from your phone

Facts about other companies' tools were checked on 22 December 2026. Buttons and plans change.

## The short version

- A push or a merge **builds nothing**.
- A build starts when you make a release tag on GitHub, or press **Start new build** on codemagic.io.
- Normal builds stop before the public: Android at Play **internal testing**, iOS at **TestFlight**.
- You can also send a build **straight to production**, with a different tag.

| Tag starts with | Builds | Goes to |
|---|---|---|
| `android-` | Android phone app | Google Play, internal testing |
| `ios-` | iPhone app, widgets and Watch app | TestFlight |
| `prod-android-` | Android phone app | **Everyone** on Google Play |
| `prod-ios-` | iPhone app, widgets and Watch app | **App Store** (after Apple review) |

The Wear OS app is not built here. Release it by hand as before.

## Set up once

Do these in order. You need a browser; the phone works, a computer is easier.

**1. App keys (Android and iOS).** codemagic.io → UNTIL → **Environment variables**. Add each one with group `until_keys` and **Secret** ticked.

| Name | Where to find it |
|---|---|
| `REVENUECAT_API_KEY_ANDROID` (starts `goog_`) | RevenueCat → your project → API keys, or `.env` on your Mac |
| `REVENUECAT_API_KEY_IOS` (starts `appl_`) | same place |
| `UNTIL_POSTHOG_API_KEY` (starts `phc_`) | PostHog → project settings → Project API key |

**2. Apple key (iOS).**

- appstoreconnect.apple.com → **Users and Access** → **Integrations** → **App Store Connect API** → **+**. Name it `Codemagic`, access **App Manager**. Download the `.p8` file (Apple lets you download it only once). Note the Key ID and the Issuer ID.
- codemagic.io → **Settings** → **Integrations** → **Developer Portal** → **Connect**. Name it exactly `until_asc`. Enter the Issuer ID, the Key ID and the `.p8` file.

**3. Certificate key (iOS).** On your Mac:

```bash
ssh-keygen -t rsa -b 2048 -m PEM -f ~/Desktop/until_ios_distribution_key -q -N ""
```

Copy the whole file, including the BEGIN and END lines:

```bash
pbcopy < ~/Desktop/until_ios_distribution_key
```

In Codemagic → UNTIL → **Environment variables**, add `CERTIFICATE_PRIVATE_KEY`, paste, group `ios_signing`, **Secret** ticked. Save a copy in your password manager, then delete both files from the Desktop.

**4. Merge the pull request** that added this guide.

**5. First builds, by hand.** codemagic.io → UNTIL → **Start new build** → branch `main` → workflow **UNTIL Android**. When it works, do **UNTIL iOS**. These really upload to internal testing and TestFlight. Note how many minutes each one takes.

After the first iOS build, check that your testers got it. If not: TestFlight → the build → add your internal group.

**6. Turn on release tags.** codemagic.io → UNTIL → **Webhooks** → **Update webhook**. Do this **after** step 4 (see "Old branches" below).

## Release from your phone

### With a release tag

1. Open this in the phone's browser and bookmark it: <https://github.com/DEVELOPERNICK21/UNTIL/releases/new?target=main&prerelease=1>
2. Press **Choose a tag**, type a new name such as `android-2026-12-22`, and press **Create new tag**.
3. Check that the target is `main` and **Set as a pre-release** is ticked. This keeps the desktop app as the "Latest" release.
4. Press **Publish release**.
5. For iOS, do it again with a name such as `ios-2026-12-22`.

A tag name can be used only once. For a second try the same day, add `-2`.

### With the button

codemagic.io → UNTIL → **Start new build** → pick the branch and the workflow.

### Straight to production

This skips testing. Make the release tag the same way, with a name such as `prod-android-2026-12-22` or `prod-ios-2026-12-22`. Or press **Start new build** and pick **UNTIL Android PRODUCTION** or **UNTIL iOS PRODUCTION**.

- Android goes to every user once Google's review passes.
- iOS goes to Apple review and goes live by itself when Apple approves it.

Before you press it:

- Nobody has opened this build on a phone. The tests do not show you the screens.
- Check that the target is `main`.
- A phone that already updated cannot be rolled back. You fix a mistake with a newer release.
- **iOS:** the version name must be newer than the one on sale, and the version needs its "What's New" text. Type it in App Store Connect, or add a `release_notes.json` file in the top folder of the repository:

  ```json
  [{ "language": "en-US", "text": "Bug fixes and small improvements." }]
  ```

  Change or delete that file afterwards, so old text is not sent again.
- **iOS, first time:** Codemagic's docs do not say what happens to a version you already prepared in App Store Connect. After the first production build, open the version page and check the text and screenshots while it waits for review.

To give an Android release to only some users first, replace `submit_as_draft: false` in the production workflow with `rollout_fraction: 0.2`, then raise it later in Play Console.

### After the build

Codemagic emails you. After a test build:

- **Android:** testers get it from Play internal testing. To release it to everyone: Play Console → UNTIL → Test and release → Internal testing → **Promote release** → Production.
- **iOS:** wait for Apple to finish processing, then test in TestFlight. To release: App Store Connect → your version → choose the build → submit for review.

## Version numbers

- Build numbers go up by themselves (Play's highest plus one, TestFlight's highest plus one).
- Version names (such as 1.4 or 1.0.4) do **not**. After Apple releases a version, raise it before the next iOS build, or the upload is rejected. From the phone, ask Claude: "Raise the iOS version to 1.0.5 and the Android version name to 1.5, and open a pull request."
- If you later build by hand on the Mac, use a build number higher than the ones Codemagic used.

## Change code from your phone

The pipeline does not care who wrote the code. The path is always:

**Ask an agent → pull request → green "Tests" check → merge → release tag → test the build on your phone.**

The agent cannot show you the running app. Your first real look is the internal test build, so keep changes small.

**Merging:** `main` asks for one review, and GitHub does not let you review your own pull request. As the owner, tick **Merge without waiting for requirements to be met** on github.com. If the GitHub app does not offer it, merge in the phone's browser. Look at the **Tests** check first, because this tick skips it too.

### Claude

1. Once: open <https://claude.ai/code> in a browser, connect GitHub and allow it to use UNTIL.
2. In the Claude app, open the **Code** tab, choose UNTIL and branch `main`, and describe the change.
3. Ask it to open a pull request.
4. If the check is red, tell it: "Watch this pull request and fix the CI failures."
5. Merge (see "Merging" above).

It needs a Pro, Max, Ultra or Team plan (or an Enterprise seat with Claude Code). It works on a Linux machine in the cloud, so it can edit code and run the tests, but it cannot build the iPhone app. ([Docs](https://code.claude.com/docs/en/claude-code-on-the-web), [mobile](https://code.claude.com/docs/en/mobile))

### Claude on your own Mac

When the job needs Xcode, the simulator or files that are only on your Mac, use Remote Control. In the project folder on the Mac:

```bash
claude remote-control
```

Then open it from the Claude app. The Mac must stay on. ([Docs](https://code.claude.com/docs/en/remote-control))

### Cursor (now called Grok Build)

There is an app for iPhone (iOS 26 or later) and Android (9 or later), and the website <https://cursor.com/agents>. Cloud agents need a paid plan that includes them; the free and Plus plans do not. The agent works on its own branch and opens a pull request, which you can merge in the app. After that the path is the same. ([Docs](https://docs.grok.com/build/agents-window/cloud-agent/mobile))

## Keep it safe

- This repository is public. Never put a key or password in code, a chat, an issue or a pull request.
- Claude's cloud environment variables can be read by anyone who uses that environment. Do not put store keys there; the tests need none.
- Read the changes before you merge, most of all in `codemagic.yaml`. The Play upload account can publish to real users (the production workflow needs that), so a changed `track:` line matters.
- Make `prod-` tags yourself. Do not ask an agent to do it.

## Old branches

Branches made before this setup still have the old file, which builds on every push. Once the webhook is on, pushing one of them starts builds that stop at the key check. Nothing is uploaded, but a few free minutes are used. Merge `main` into a branch before you push it again. Do **not** create a variable group called `until_release`; its absence is what stops those old builds.

## Free minutes

A personal Codemagic account has 250 free Mac minutes a month, reset on the 1st. After that you need Pay as you go. Caches make later builds faster than the first.

## If a build fails

| Message or symptom | What to do |
|---|---|
| `... is empty` or `must start with goog_ / appl_` | Add or fix that variable (step 1) |
| `could not read the latest version code` | Check `GOOGLE_PLAY_SERVICE_ACCOUNT_CREDENTIALS` |
| Fails at "Get Apple signing files" | Check steps 2 and 3 |
| Apple rejects the version | Raise the version name (see "Version numbers") |
| Undefined `Sk...` symbols | The Skia libraries are missing; the "Install CocoaPods" step must run before the build |
| You made a tag and nothing started | Codemagic → UNTIL → Webhooks → Recent deliveries |
