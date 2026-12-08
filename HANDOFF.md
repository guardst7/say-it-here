# Say It Here handoff

Last updated December 6, 2026. Refresh this file after scope, implementation, verification, or deployment changes.

## Scope and decisions

- The first release is English Type & Speak for nearby conversations. [Picture Board](docs/FEATURE_DESIGN_PICTURE_BOARD.md) is a deferred communication workspace for students and adults who use symbols.
- The working project is `C:\Repos\say-it-here`. The existing Word proposal, pilot guide, and build specification are historical planning material. Markdown requirements describe the implementation.
- Default output from one-tap phrases is on-screen. Audio is explicitly activated unless the communicator chooses automatic phrase speech.
- Implementation checkpoint: Type & Speak, Care, Settings, backup validation, seven fixed audio clips, and offline caching are implemented. All 17 automated checks passed in Chrome: 11 model and audio tests, 6 browser tests including cold offline reload and cached WAV playback. Physical-device and care-language review are pending.

## Deployment checkpoint

- Private HTTPS release is live at https://say-it-here.bracedpage256.chatgpt.site. Sign in with the publishing ChatGPT account in the phone browser before installation.
- Deployed source commit: 5acdc31ed4d5269926f49bb41d0d146c666df8be. Built release: 4433157d371b0981. Chrome's non-incognito installability check passed on the local build. Signed-out requests to the live origin returned the expected sign-in page.
- Reviewed the desktop layout, Pixel-sized portrait layout, and full-screen Show. The real iPhone and Android installation, screen readers, local speech, and offline startup after sign-in remain unverified.

Source repository: https://github.com/guardst7/say-it-here.

## GitHub Pages rollout

GitHub Pages uses the same Actions deployment pattern as Chord Room. The public entry point is https://guardst7.github.io/say-it-here/. The workflow on main builds the static artifact and runs the full test suite before publishing. [Deployment 47698962699](https://github.com/guardst7/say-it-here/actions/runs/47698962699) succeeded from `c1bbb2b`. All 18 local checks passed, including a cold offline reload at the project subpath. The public site passed the Chromium installability check with no sign-in and reopened offline to Care with its cached audio. The private Sites origin uses separate browser storage from GitHub Pages.

## Australian voice update

Settings includes male and female Australian English presets. All built-in Quick Reply and Care messages have offline Australian recordings and new Quick Replies include Thank you and Help me. The standard audio script and the Australian audio script share the same phrase definitions. Typed messages use a matching local system voice. See [voice assets](docs/VOICE_ASSETS.md) for setup and regeneration.

All 24 automated checks passed, including new phrase coverage, voice selection, scripted recording coverage and a browser test of both new quick replies offline. GitHub Pages published commit ff46992 in [deployment 47701567200](https://github.com/guardst7/say-it-here/actions/runs/47701567200). A fresh Chromium session reopened the public app offline and played Thank you and Help me with both Australian presets. Device-provided voices for typed messages still need physical phone verification.

## Brave update behavior

The worker activates as soon as a complete release is cached, matching Chord Room. An open Say It Here tab reloads when its worker changes. Settings includes Check for updates. All 25 checks passed with the Playwright browser suite running against desktop Brave, including an in-place update, profile retention, and the refresh page. GitHub Pages published a4a052d in [deployment 47702610511](https://github.com/guardst7/say-it-here/actions/runs/47702610511). The live refresh page, manual update check, and offline playback were verified in desktop Brave.
## Editable phrase lists

Quick Replies, Urgent Messages, What I Need, and Questions and Choices use the same editor as Favorites. Edit from the board or choose a list in Settings. Built-in phrases seed an uncustomized profile. Customized phrases and deliberately empty lists are saved locally and included in backups. Restoring a legacy backup retains the current board edits. Unchanged starter phrases keep bundled audio, while changed phrases use the local speech voice.

All 30 automated checks passed in the local release suite, with the browser checks using desktop Brave. Checks cover editing all four boards, offline changes, backup and restore, compatibility, and speech using the revised wording. GitHub Pages published the editable-board release at commit 2246d99.

## In-place editor and unified voice selection

Edit opens directly on the originating phrase list. Adding, changing, and removing a phrase stays in the editor, and Done returns focus to the original Edit button. Accent and voice gender now have separate controls that work together for each available English accent. American, British, and Australian starter phrases have male and female offline MP3s; other device accents and custom speech use matching local voices. Legacy Australian selections and phrase boards migrate without clearing saved data.

The layout was reviewed in desktop and phone-sized Brave views, including the editor and settings. The release suite checks focus return, migrated preferences, profile backups, and offline previews for all six bundled voices.

## Automatic updates on the normal app address

The GitHub Pages build uses Chord Room’s network-first navigation and versioned asset URLs. Open the ordinary Say It Here URL while online to get the current release. The worker uses a complete cached build when the network is unavailable. The prior refresh address is retained for compatibility with existing bookmarks. The app continues to check on return and reloads a running tab once the new complete release activates. Browser storage stays on the same origin.

All 33 automated checks passed, including an online Brave navigation receiving the latest shell and modules while the older worker was active, and offline navigation serving the older complete build.

## Picture Board planning checkpoint

The [feature design](docs/FEATURE_DESIGN_PICTURE_BOARD.md) and [wishlist](docs/FUTURE_ENHANCEMENTS.md#picture-board) capture the deferred scope. Development can start with editable defaults when scheduled. The Windows 11 touchscreen laptop, Moto G Power (2025), and Lenovo K11 are available for the first physical device checks, including touch, keyboard access, and airplane-mode speech.

A working build can then be tried informally on the classroom's Windows touchscreen smartboard, Chromebooks, and iPads. Teacher phones are optional. Confirm the smartboard's OS and browser versions when testing.

## Next checkpoint

Test on the intended phone with the communicator using docs/TEST_PLAN.md. Confirm physical installation, airplane-mode startup, sound routing, and five personally relevant phrases. Use the public GitHub Pages URL for installs without sign-in.

## Desktop install correction

The header Install app action now opens the browser's saved native installation prompt directly. There is one install action. When the browser has no prompt available, a focused installation-help dialog opens, following Open Foto Touch. Installation feedback leaves the offline-readiness indicator intact.

Release 692dd4505e20a722 passed npm run check using installed desktop Brave on December 6, 2026. All 20 unit tests and 14 browser tests passed, including the direct install prompt, dismissal, replacement prompt, completion, and help fallback. These simulated install events verify app wiring. Actual Windows install/uninstall/reinstall checks in Brave, Chrome, and Edge remain pending.

The reusable progressive-web-app skill was updated with this single-button contract and source/build/deployment verification. Its bundled Python validator could not run because PyYAML is unavailable.

## PolyForm Strict licensing checkpoint

The approved PolyForm Strict License 1.0.0 is in the repository root and is copied to `dist/LICENSE` for publication. README describes the approved terms and links the license; package metadata uses SPDX `PolyForm-Strict-1.0.0`. Existing third-party package license metadata and voice recording attribution remain unchanged. LICENSE is not included in the service worker's offline cache.

`npm.cmd run build` built release `bc793676707c5174`; `dist/LICENSE` exists in the published output. The offline asset list contains 154 application assets and excludes LICENSE. No full automated test suite was run after the scoped adjustment. No commit, push, or deployment has been performed.

## Message History V1

Implemented the approved local Message History feature. Deliberate nonempty Type & Speak composer Speak and Show activations write independent immutable events to a separate IndexedDB store. The default-on Save message history profile preference controls future records; history remains available for browsing/deletion while recording is disabled and stays out of backup data. The History dialog defaults to remembered Unique Messages, supports All Records, immediate search, local-calendar filters, deliberate individual deletion, confirmed clear, and Use with draft Undo. Reusing history does not output or create a record. Storage failures are surfaced unobtrusively and do not block communication. Contributor instructions now require targeted verification and preserve CI release gates.

Verification on December 7, 2026: `npm.cmd run check` built release `790a371ee500477f` with 155 offline assets; all 22 unit tests and 16 browser tests passed. Browser checks cover duplicate event records, grouping, disabled recording, retrieval without mutation, search and date filtering, individual deletion, clear confirmation, offline persistence, and simulated unavailable IndexedDB while communication still works. `git diff --check` passed. No message text is used in test artifacts beyond synthetic fixtures.

Commit `f701c8dfa8f65d3e90a74fc01b755b2f3011247d` was pushed directly to `main`. GitHub Actions [run 47965731420](https://github.com/guardst7/say-it-here/actions/runs/47965731420) completed successfully, including build/test and Pages deploy jobs. The public Pages index and versioned history JavaScript returned HTTP 200; the deployed app bundle imports the history module. This confirms web publication, not interactive physical-device behavior. Physical iPhone/Android installation, screen readers, and device DST-boundary checks remain outstanding.
