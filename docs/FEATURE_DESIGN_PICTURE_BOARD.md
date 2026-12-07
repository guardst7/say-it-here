# Picture Board feature design

**Status** — Proposed and deferred. When scheduled, development can start with the defaults below. Informal classroom feedback can guide later revisions.

## Purpose

Picture Board is a communication workspace for people who use pictures or symbols to express themselves, including beginning readers, students, and adults. It sits alongside Type & Speak. A person can use either workspace as their needs change throughout the day.

The board supports two equally important tasks. A person can use a single tile for something urgent or familiar, and combine words to say something new. Both tasks work without reading a label or opening a keyboard.

## First build

Start with a responsive layout that works from a phone to a classroom smartboard, a starter set of symbols cleared for redistribution, and editable default vocabulary. Adapt tile size and grid density to the available space while keeping tile order predictable. These starting choices can be revised after people try the app.

The first build includes a home board, Classroom, Everyday, and Care topic pages, a message strip, a quick-phrase area, and in-place editing. Switch scanning, eye-gaze access, and shared-device profiles can be considered separately.

## Development devices

Use the devices already available to validate the first build. Once it is usable, the class can try it informally on its own equipment.

| Device | First checks |
| --- | --- |
| Windows 11 touchscreen development laptop | Use touch, mouse, and keyboard on the wide layout. Check tile activation, visible focus, and the message strip while moving between topic pages. |
| Moto G Power (2025) | Check the compact phone layout and reachability of quick phrases, Speak, and Show. After offline setup, restart in airplane mode and compose, speak, and show a new message in the installed app. |
| Lenovo K11 | Check the tablet layout in portrait and landscape, including touch accuracy, readable labels, and access to the message strip. Repeat the offline startup and speech checks. |

Record the browser and OS version used for each check, along with the local voice and audio output where relevant.

## Classroom devices

| Available device | Likely use | What to try |
| --- | --- | --- |
| Windows touchscreen smartboard | Whole-class demonstrations or shared activities. A teacher can model a message by tapping its symbols while saying it aloud. | Use a large, low-density layout with controls reachable from the display. Check direct touch, visibility from across the room, and classroom audio. Record the Windows and browser versions when testing. Use sample phrases and images for public demonstrations. |
| Chromebook | Individual use or partner work. | Check keyboard and trackpad navigation, visible focus, and availability of local speech. Test touch on models that have it. |
| iPad | Individual touch use or small-group activities. | Check portrait and landscape layouts, tile selection, VoiceOver, and speech after an offline restart. |
| Teacher's personal phone (optional) | Try or demonstrate the compact layout on a familiar device. | Check one-handed access to Speak, Show, and quick help. Use sample boards and phrases for demonstrations. |

Board edits and personal photos stay on the device that stores them. Adapt the same interface across screen sizes, including keyboard navigation on larger screens. Use the devices available when informal feedback takes place.

## Layout and vocabulary

| Area | Design |
| --- | --- |
| Home board | Keep frequently used words in predictable positions. Start with examples such as *I, you, want, go, more, different,* and *don't*. Provide ways to comment, question, refuse, ask for help, and join a conversation. |
| Quick phrases | Give complete messages a distinct section with stable positions. Starter candidates include “Help me,” “Stop,” “I need a break,” and “It's my turn.” Keep quick help reachable from any topic page. |
| Topic pages | Add familiar people, objects, places, and activities. For example, Classroom might have *recess*, *headphones*, and *glue*. Keep Home and the message strip in consistent locations. |
| Message strip | Show selected symbols and their labels in order. Keep Speak, Show, and Undo accessible while navigating between pages. Provide Clear with one-step recovery. |

Each tile has a picture and a visible word label. Use age-appropriate art and let people choose familiar symbols or personal photos. Verify the symbol set's redistribution terms before bundling it. Keep positions stable within each saved layout, including after editing other tiles, app updates, and optional vocabulary expansion. Choose densities that suit the device and use. A large display used across a room may need fewer, bigger tiles even though it has more space.

## Interaction design

1. **Say a quick phrase.** Activating a quick-phrase tile opens the existing full-screen Show view with the phrase immediately. The user can then tap Speak. If they explicitly enable automatic quick-phrase speech, the same activation also starts playback. Returning from Show restores focus to the tile and keeps any in-progress message.
2. **Build a message.** Activating a word tile adds it to the message strip. For example, *I → don't → want → that* becomes “I don't want that.” Speak reads the selected words in order. Show displays the same message. A single word is a valid message. Speaking, showing, or switching topic pages preserves the strip until the user edits or clears it.
3. **Edit vocabulary.** Open Edit on the originating board. The communicator or a trusted helper can add, revise, remove, and explicitly move tiles. Preview the picture, label, and spoken text together before saving. Confirm removal when it would delete a custom tile. Done returns focus to the originating Edit control. Keep edit controls outside the tile activation area.
4. **Recover from speech failure.** Keep the exact message visible and offer Show and a retry when a supported local voice is available. Reuse the current speech controller for stop, repeat, and audio cancellation.

## Accessibility

- Keep targets at least 44 CSS pixels and verify that users on the intended device can select adjacent tiles reliably. Offer larger tiles or a lower-density layout where needed.
- Use native buttons, visible focus, accessible names, and a predictable keyboard and screen reader order. Distinguish word, phrase, and navigation tiles through placement and labels as well as visual styling. Announce additions to the message strip to assistive technology.
- Test zoom, larger text, orientation changes, TalkBack or VoiceOver on the target device, and the user's usual input method. Check whether the person can find and activate Help, Undo, and Speak without relying on color or reading a label.
- Let a communication partner model messages using the same tiles during real activities. Evaluate whether the person can initiate a message and decline an offer, as well as respond to a prompt. [ASHA AAC Practice Portal](https://www.asha.org/practice-portal/professional-issues/augmentative-and-alternative-communication/)

## Implementation approach

Reuse the static PWA, existing navigation, output controller, and full-screen Show interaction. Bundle starter symbols with the offline app assets. For custom boards, evaluate IndexedDB as local storage for both layout data and photo blobs. Keep that data separate from the release cache so installing a new version preserves tile positions, photos, and edits.

Each board and tile should have a stable ID. Save a tile's position, type, visible label, spoken text, and symbol or photo reference. Commit board and photo changes together. If validation or a storage write fails, preserve the last saved board and surface the failure in the editor. Keep the active message strip in memory. Use a verified local voice for composed or edited text and the existing visual output when local speech is unavailable. Personal voice cloning is a separate enhancement.

Keep custom boards, photos, and messages on the device. Use the photo picker for deliberate imports and keep imported images out of network requests, URLs, and telemetry. Design backup as an explicit export that clearly identifies the personal content it contains. If board export and restore are included in a future release, validate the whole file before applying changes and preserve boards when restoring an older backup with no board data.

## Acceptance and testing

| Scenario | Expected result |
| --- | --- |
| Select “Help me” while composing a message | Show opens immediately. Returning leaves the composed message intact. Speech follows the user's quick-phrase preference. |
| Build and edit a novel message | Tile order matches spoken and displayed output. Undo removes the last tile. Clear can be undone. Topic navigation preserves the draft. |
| Customize a tile and restart | The edit and its image persist. Neighboring tile positions remain stable. A failed save preserves the previous board. |
| Start the installed app in airplane mode | After setup, turn on airplane mode with Wi-Fi off, restart the device, and launch the installed app. View starter symbols and a custom photo. Build, show, and speak a new message using a verified offline voice. With speech unavailable, the complete visual message remains accessible. |
| Use the board privately | Network inspection with synthetic fixtures shows that custom photos and messages stay local. Relaunch starts without conversation history. |
| Use the board with assistive technology | On the intended phone or tablet, the user can add a tile, recover from an accidental selection, and trigger Speak or Show using their normal input method. |

Automate message composition, output preferences, navigation and focus, edit and save failures, update preservation, and offline loading. Verify speech, audio routing, accessibility, and tile selection on available physical devices. Check offline speech separately on each device because the board can remain usable visually when a local voice is unavailable. Use synthetic messages for technical tests.

## Informal classroom feedback

Once there is a working build, the class can try Picture Board during normal activities on the devices available to them. Notice whether students can start a conversation, refuse an offer, comment, or express something they cannot find on a prewritten tile. Use what gets in their way to revise tile sizes, symbols, vocabulary, or navigation. Development can proceed on the starting defaults while classroom feedback is pending.
