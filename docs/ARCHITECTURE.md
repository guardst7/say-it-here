# Software architecture

## System context

A single static progressive web app serves HTML, CSS, JavaScript modules, icons, and fixed phrase audio over HTTPS. No application server receives text or records conversations. A private pilot host can authenticate initial access separately from the app. A host login does not secure saved browser data from someone with access to an unlocked device.

| Component | Responsibility |
| --- | --- |
| Browser UI | Native forms, screen navigation, composer, favorites, modal Show, accessible state and input handling. |
| Profile model | Validates settings and favorites, handles storage and backup envelope, exposes fixed phrase metadata. |
| Message history | Uses native IndexedDB for immutable local events, search/date filtering, grouping, and deliberate deletion. The recording preference remains in the profile; records stay out of backups. |
| Output controller | Accepts a message and optional fixed clip, explicitly selects a local speech voice, arbitrates active output and cancellation. |
| Service worker | Preloads release assets into a versioned cache. Gets the current app page on normal online opens and serves the complete active release while offline. |
| Release build | Copies tracked source into dist and generates a content hash and exact precache list. |
| Tests | Node tests for data and speech state. Chromium tests through Playwright for interaction, persistence, installation metadata and offline reload. |

## Data and trust boundaries

A single versioned localStorage record contains preferences, up to 24 favorites, and up to 24 phrases in each of the four editable Quick Replies and Care lists. Draft, current Show text and playback state live in memory. The approved Message History exception stores deliberately used typed composer Speak/Show events in a separate native IndexedDB database, enabled by default and controlled by a profile preference. Events contain a unique ID, exact text, UTC activation timestamp, and output action. There is no automatic expiry or count limit; deletion is deliberate. History is excluded from backups. History storage errors cannot block communication. Backup JSON is size-limited structurally validated plain text and may contain personal phrases. Reject unknown versions and validate duplicates before saving. A profile storage failure leaves the existing profile in place. Render user-originated strings with text APIs.

Accent, voice gender, and an optional device voice are stored independently. Explicit voice selection excludes remote voices and avoids implicit browser voice choice. Use locally generated clips for fixed phrases and avoid sending custom text to speech services. Private browsing, OS data clearing, uninstall, host identity or browser-origin changes can affect persistence. The app requests no special permissions. No user text appears in navigation URLs or outgoing fetches. An HTTPS host may still retain standard HTTP access logs.

## Release and update

Use a stable domain. Serve the manifest with a manifest or JSON MIME type and modules with a JavaScript MIME type. Ensure the service worker URL can be revalidated. Publish the complete dist release as one deployment. The service worker install fails if any required asset cannot be cached, leaving the previous worker active. Normal online navigation requests a fresh app page. CSS, modules, and recordings use release-specific URLs so the page gets assets from the corresponding release. Offline navigation falls back to the last complete cached release. A fully cached release activates immediately and an open app reloads when its controller changes.

The app content and profile use separate storage mechanisms. Version 1 profiles that predate editable lists start with the built-in phrases. Earlier Australian voice settings migrate to the corresponding accent and voice selection. A restore from an earlier backup preserves current board edits when the file has no boards. Test import and update compatibility before changes to either schema or rollout behavior.
