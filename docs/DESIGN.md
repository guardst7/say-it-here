# Detailed design

## Information architecture

**Type & Speak** opens directly to an empty composer without opening the keyboard. **Care** is available from the main navigation. **Settings** holds speech, display, backups, offline readiness and installation help. Phrase editors open on the originating list. On narrow screens controls form a single reading column. On wide screens Quick Replies and Favorites sit alongside or below the composer based on available width.

History opens only when selected from beside **Your message**. Its modal offers All Records, Unique Messages, immediate search, and a secondary date-filter panel. Retrieval fills the composer and returns without output. The approved complete interaction is in the [Message History V1 design](FEATURE_DESIGN_MESSAGE_HISTORY.md).

## Interactions

| Context | Default behavior | Recovery |
| --- | --- | --- |
| Composer | Speak plays the current draft and leaves it visible. Show opens a focused full-screen message. | Clear offers one-step Undo until the next edit. Show returns to the triggering control. |
| Quick reply or favorite | The full phrase appears immediately in Show. The draft is preserved. | Speak is available inside Show. An opt-in preference can speak on selection. |
| Care phrase | The full phrase appears in Show. The Urgent Messages list stays at the top. | Back returns to the same Care region. Repeat or stop speech without changing the phrase. |
| Voice settings | Choose an accent and Male, Female, or Automatic in the same voice controls. Preview the selection or pick a named device voice. | Bundled recordings handle fixed phrases. Show handles custom messages without audio. |
| Settings files | Use the same editor to add, edit, or remove items in Favorites, Quick Replies, Urgent Messages, What I Need, and Questions and Choices. Validate an imported backup and require confirmation before replacement. | Preserve saved data on failure. Explain that the export contains readable personal phrases. |
| Message History | Browse deliberately used typed messages, defaulting to Unique Messages. Use returns text to the composer without speaking or showing it. | Undo replacement of a prior draft; confirm clearing all history. Recording can be disabled without deleting records. |

## Visual hierarchy and accessibility

Use high-contrast navy text, teal actions, and a distinct warm-toned urgent card with explicit labels. Design for touch and keyboard, with at least 44 px targets and visible focus. Keep important text legible under phone zoom and enlarge message output independently. Use native dialogs and forms and expose status through a live region. Persist the user's chosen text size and phrase-output behavior. Audio can be inappropriate in public, so the default favors a deliberate Speak action.

## Care and privacy

Message text is ordinarily transient. The approved Message History exception retains only deliberate nonempty composer Speak/Show events locally when enabled. It excludes drafts, quick phrases, Care, retrieval, and playback callbacks and is not backed up. See [Message History V1](FEATURE_DESIGN_MESSAGE_HISTORY.md).

Use first-person report phrases such as “I need help now,” “I am having trouble breathing,” “Something hurts,” and “Please explain before you continue.” Care communicates with people who are present. The phone's emergency functions are separate. Keep editable health records and contacts outside the first release. Avoid surface-level badges that imply voice readiness when only the offline app assets have been cached.

## Future Picture Board

Picture Board is a deferred workspace alongside Type & Speak. It combines editable quick phrases with stable, labeled symbol tiles and a message strip for building new messages. It will reuse the existing speech, Show, focus, and offline privacy behavior.

The first build can use editable starter vocabulary and a layout that adapts from phones to large touchscreens. Development checks start on the available Windows laptop, Android phone, and tablet. Informal classroom use can guide revisions once a working build is available. See the [Picture Board feature design](FEATURE_DESIGN_PICTURE_BOARD.md) for device-specific checks and acceptance criteria.
