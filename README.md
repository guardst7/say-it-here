# Say It Here

An installable, offline-capable Type & Speak web app for nearby conversations. Type a message or tap a phrase, then show it in large text or play it aloud. Care provides quick access to first-person requests and symptom language.

## Personalize phrases

Tap **Edit** beside Quick Replies, Favorites, Urgent Messages, What I Need, or Questions and Choices. The editor opens over that list, and Done returns to the same screen. Add, edit, and remove phrases on the device. A new or edited phrase uses the device voice for speech. Download a backup from Settings to move your boards and favorites to another device.

History beside **Your message** retains typed composer messages used with Speak or Show when **Save message history** is enabled in Settings. Records stay in this browser's local storage, work offline, and are not included in backups. History can be searched, filtered, and deleted. Recording is enabled by default; drafts and phrase-board selections are not recorded. See the [Message History V1 design](docs/FEATURE_DESIGN_MESSAGE_HISTORY.md).

## Run locally

Use Node 22 or later. Run `npm ci`, then `npm start` and open the printed localhost URL. Run `npx playwright install chromium` if you do not have a local Chrome installation. Run `npm run check` to build and run automated checks. Set `SAYIT_BROWSER_CHANNEL=chrome` to use installed Chrome for browser tests.

The production artifact is `dist/`. Phone installation requires an HTTPS host. On iPhone, open the deployed URL in Safari, choose Share, then Add to Home Screen. On Android, open the link in Chrome, then use the menu's Install or Add to Home Screen option. In-app Settings shows offline readiness. Test display and audio on the target phone before relying on them.

See [handoff](HANDOFF.md), [requirements](docs/PRD.md), [design](docs/DESIGN.md), [architecture](docs/ARCHITECTURE.md), [tests](docs/TEST_PLAN.md), and [release guide](docs/RELEASE.md).

See [voice setup and recording attribution](docs/VOICE_ASSETS.md) for male and female voice options and offline recordings.

## Licensing

Say It Here is free to download, install and use for noncommercial purposes. The source code is publicly available, but modification, redistribution and commercial exploitation are not authorized under the PolyForm Strict License 1.0.0.

See the [LICENSE](LICENSE) file for the complete license text. Separately licensed third-party components retain their respective licenses and notices.
