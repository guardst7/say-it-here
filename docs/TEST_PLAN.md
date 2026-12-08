# Test plan

## Automated

- Profile tests cover validation, malformed JSON, duplicates, storage write failures, limits, and backup round trips.
- Message History tests use synthetic text to cover deliberate output, duplicate preservation, exact-text grouping, search/date filtering, preference migration, backup exclusion, retrieval, persistence, deletion, disabled recording, storage failure recovery, and existing profile retention.
- Output tests cover local voice selection, missing voice, fixed clips, cancellation, stale callbacks and asynchronous speech failure.
- Browser tests cover keyboard-operated composer, large-text dialog focus and return, quick reply without draft loss, Care in two actions, favorites and backup validation, manifest and service-worker readiness, and offline reload.
- Browser history coverage checks deliberate composer activations, modal focus, duplicate events, retrieval without mutation, disabled recording, persistence, and offline access. Verify storage failure leaves Speak and Show usable.
- On a phone, confirm local date boundaries around daylight-saving changes and assistive-technology navigation.
- Release-ready builds run the complete suite with `npm run check`. Record the actual results in HANDOFF.md.

## Physical phone and release acceptance

1. On iPhone Safari and Android Chrome, sign in to the pilot host if prompted and install from the browser. Record device, OS, browser and chosen voice.
2. Close the browser and installed app. Turn on airplane mode. Reopen from the home screen and test Care, Show, saved favorites and audio.
3. Test unavailable local voice, Bluetooth changes and interrupted output. Verify text remains present and the listener hears the selected phrase where audio is supported.
4. Test with VoiceOver, TalkBack, large text, landscape, and the intended user's access settings. Practice with an AAC-informed reviewer before expanding care use.
5. Confirm a release update while a prior conversation is open. Verify the open app reloads after the new release activates and the saved profile stays available. Try clearing site data with a synthetic backup and confirm restoration.

Record the actual outcome for each target device. An automated browser emulation result does not verify the device's installed PWA or speech engine.
