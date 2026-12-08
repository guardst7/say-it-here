# Message History V1

## Approved scope

Message History stores typed messages only when a person deliberately activates Speak or Show in Type & Speak with a nonempty composer. Every activation is a separate event, including identical text. Speak records an attempt, not confirmed playback or listener understanding. Unused drafts, edits, retrieval, Quick Replies, Favorites, Care, callbacks, and repeat controls do not create events.

## Interaction

A History button beside **Your message** opens a modal dialog. History starts in **Unique Messages** and remembers the chosen view locally. **All Records** shows every matching event newest first, with event date/time and a deliberate per-record Delete action. **Unique Messages** groups exact text and shows matching usage count and latest timestamp. Search is immediate, case-insensitive substring matching in both views. Date Filter offers all dates, today, last 7 days, last 30 days, and a custom inclusive local-calendar range; Apply and Reset control the filter. Search and date filtering happen before grouping. Empty results are stated clearly. Opening History does not open the keyboard.

Use places the exact message in the composer, closes History, returns to Type & Speak, and does not output or record it. Replacing a nonempty draft offers one-step Undo. A later deliberate Speak or Show activation creates a new event. Clear History always requires confirmation; individual deletion exists only in All Records.

## Storage and privacy

Native IndexedDB stores immutable event objects `{ id, text, timestamp, action }`, with a unique event ID, original text, UTC activation timestamp, and `speak` or `show` action. Records persist until deliberate deletion. There is no automatic expiry or count cap. This database is separate from the localStorage profile and service-worker release cache. The default-on **Save message history** setting is stored with profile preferences. Turning it off prevents new events while preserving browsing and deletion of existing events.

History remains specific to the device and browser origin. It is not included in backup export or import. Clearing site data, uninstalling, or changing browser origin can remove or separate it. Text remains local: it is not placed in URLs, requests, logs, or test artifacts. A history storage failure is surfaced unobtrusively and cannot stop Speak or Show.

## Acceptance criteria

- Deliberate nonempty composer Speak and Show create separate events with UTC times and correct actions; duplicates remain distinct.
- No draft, edit, quick phrase, Care phrase, retrieval, repeat, or automatic callback creates an event.
- History is persistent offline, searchable and date-filterable; filtering precedes exact-text grouping and counts.
- Use restores exact text without output or mutation; existing draft replacement can be undone.
- Users can delete an individual event from All Records and clear all records only after confirmation.
- Recording can be disabled without deleting history; storage failure does not block communication.
- History does not enter profile backups. Existing profile data and accessible dialog focus behavior remain intact.
- No user text enters network requests, URLs, logs, or test artifacts. Physical phone checks are reported separately from browser emulation.
