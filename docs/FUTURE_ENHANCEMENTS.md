# Future Enhancements Wishlist

Use this document to save ideas for future consideration. An entry carries no implementation commitment, release date, or priority.

## Offline personal voice for typed messages

**Status** — Deferred.

**User need** — Speak any newly typed message in the user's own voice, including during a flight or a medical conversation. After setup, speech should work without internet access.

**Experience** — Create a voice profile from a guided recording or, where supported, import an existing recording of the user's own voice. Use the existing Speak action to generate audio locally from the typed message.

**Privacy** — Keep recordings, the voice profile, typed messages, and generated audio on the device. Do not retain message history by default. Let the user explicitly save reusable phrases and delete their voice profile and any recordings retained during setup.

**Feasibility** — Evaluate an on-device model such as Pocket TTS in the installed Brave app on the target phone. Measure time to first audio and check that the model is available after a restart. Consider a native integration if browser performance or storage cannot support dependable offline use. Apple Personal Voice is one native iPhone option where guided recording is possible.

**Acceptance checks**

- With airplane mode on and Wi-Fi off, restart the phone, open the app, type a sentence it has never spoken, and hear it in the personal voice.
- Verify that setup and speech generation send no recordings, voice profiles, typed messages, or generated audio to a server.
- If personal voice playback fails, keep the typed message visible and offer a standard offline voice when available.

## Picture Board

**Status** — Deferred.

An optional workspace alongside Type & Speak for students and adults who communicate with pictures or symbols. It combines quick phrases with a message strip for building new messages. The proposal covers stable, editable tile layouts, classroom and everyday vocabulary, offline speech and visual output, and on-device storage for custom boards and photos.

When scheduled, development can start with editable defaults. The first device checks will use the Windows 11 touchscreen laptop, Moto G Power (2025), and Lenovo K11. The class can later try the working version informally on its Windows touchscreen smartboard, Chromebooks, and iPads. Teachers' phones are optional.

See the [Picture Board feature design](FEATURE_DESIGN_PICTURE_BOARD.md) for interactions, privacy requirements, and device-specific acceptance checks.
