# Voice presets and audio assets

## Using the voices

Choose **Settings → English voice → Australian English (male)** or **Australian English (female)** and tap **Test sound**. The Australian presets include audio for every unchanged starter Quick Reply and Care message. Edited and new phrases use the selected local system voice and can always be shown in large text. The recordings are cached during offline setup. Thank you and Help me are also available in the standard offline recordings.

The browser speaks free-form messages with a matching local system voice when that voice is available to the browser. Install an Australian English voice in the phone's accessibility or text-to-speech settings if you need one, then reopen the app. Settings reports whether the preset found a matching voice. A named voice can also be selected directly under **Voices on this device**. Private messages are processed locally.

## Regenerating the recordings

Both generators read the phrase text and clip IDs from `src/model.js`. The Australian generator also reads the speaker IDs and preview phrase from `src/voices.js`. Store updated audio in the matching voice folder, run the tests, and verify the exact spoken wording before release.

- Default clips use `scripts/make-clips.ps1` in Windows PowerShell with a local desktop speech voice and Node installed. Use `-Only thanks,help-me` to regenerate just those two clips.
- Australian male and female clips use `scripts/make-australian-clips.py` with Python, Node, and Piper TTS 1.9.0 installed. Download the ONNX model and its adjacent ONNX JSON from the pinned revision below. Pass the model path to the script. The ONNX hash is verified before synthesis.
- `npm run check` builds the service worker and verifies that each prompt's recording exists. The browser check exercises offline playback of both added Quick Replies.

## Attribution

Australian recordings were synthesized with DataCraftsmanAustralia’s [en_AU-librivox-medium model](https://huggingface.co/DataCraftsmanAustralia/piper-en_AU-librivox-medium/tree/7f35faf19fe1789ece4b14233448f7c04e35a84f), licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The male voice uses Banjo, based on LibriVox narrator Timothy Ferguson. The female voice uses Bindi, based on LibriVox narrator Jenno. The upstream [attribution and provenance](https://github.com/DataCraftsmanAustralia/piper-en_AU/blob/main/ATTRIBUTION.md) also credits the base voice Jenny (Dioco). Say It Here generated new audio from its own phrase text. The browser app includes the audio output, and synthesis of these files is an offline development step powered by [Piper](https://github.com/OHF-Voice/piper1-gpl).
