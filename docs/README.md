# UNTIL Documentation

Index of project documentation for developers and AI agents.

---

## Architecture & Design

| Doc | Purpose |
|-----|---------|
| [ARCHITECTURE.md](./ARCHITECTURE.md) | Feature-based + clean architecture, feature dependency table, SSOT, enforcement |
| [FOLDER_STRUCTURE.md](./FOLDER_STRUCTURE.md) | Directory layout, naming, where to put new code |
| [DECISIONS.md](./DECISIONS.md) | Architecture Decision Records (ADRs) |
| [ARCHITECTURE_AUDIT_2026-10-16.md](./ARCHITECTURE_AUDIT_2026-10-16.md) | Audit of the layer-first codebase and the feature-based migration |

---

## Standards & Patterns

| Doc | Purpose |
|-----|---------|
| [CODING_STANDARDS.md](./CODING_STANDARDS.md) | TypeScript, React, naming, error handling |
| [STATE_MANAGEMENT.md](./STATE_MANAGEMENT.md) | Use cases, hooks, subscriptions, local state |

---

## Platform & Features

| Doc | Purpose |
|-----|---------|
| [WIDGETS.md](./WIDGETS.md) | Widget implementation (iOS/Android) |
| [DynamicIslandLiveActivity.md](./DynamicIslandLiveActivity.md) | Live Activity / Dynamic Island setup |
| [ANDROID_RELEASE_BUILD.md](./ANDROID_RELEASE_BUILD.md) | Android release build and signing |
| [RELEASING_WITHOUT_STORE.md](./RELEASING_WITHOUT_STORE.md) | What changes by remote switch, over-the-air update or store release; publish and roll back |
| [OTA_OPTIONS.md](./OTA_OPTIONS.md) | Hot Updater vs Expo EAS Update (decision pending) |
| [MONETIZATION_STRATEGY.md](./MONETIZATION_STRATEGY.md) | Pricing, plans, paywall psychology, ethical rules |
| [PLAY_BILLING.md](./PLAY_BILLING.md) | Play product IDs (purchases via RevenueCat) |
| [PLAY_STORE_ASSETS.md](./PLAY_STORE_ASSETS.md) | Play Store listing assets |
| [PLAY_STORE_ASO.md](./PLAY_STORE_ASO.md) | ASO title, short/full description, keywords, What’s new |
| [PLAY_STORE_GROWTH_CHECKLIST.md](./PLAY_STORE_GROWTH_CHECKLIST.md) | Experiments, vitals, post-release metrics |

---

## Agent Context

For AI agents: `.cursor/system.md` and `.cursor/rules/` provide persistent context. The system file is always applied; rules load based on file patterns.
