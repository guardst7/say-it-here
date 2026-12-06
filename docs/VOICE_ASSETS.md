# Voices and audio assets

## Choose a voice

Open **Settings → Speech and display**. **Accent** chooses the English variety. The same **Voice** control offers **Automatic**, **Male**, and **Female** for every accent. Additional accents appear when the browser exposes local voices for them. Select **Test sound** to preview the current settings.

American, British, and Australian English have both male and female offline recordings for the unchanged starter phrases and preview. Typed or edited phrases use a compatible on-device voice. **Device voice** also lets you select a named local voice explicitly, including voices whose names do not indicate gender. Speech remains on the device.

## Regenerate bundled audio

Both generators read the text and clip IDs from `src/model.js`. The voice-pack generator reads model and speaker IDs from `src/voices.js`.

- Default clips use `scripts/make-clips.ps1` in Windows PowerShell with a local desktop speech voice and Node installed.
- Preset recordings use `scripts/make-voice-clips.py` with Node, Python, Piper TTS 1.9.0 and lameenc 1.9.0. Download each named ONNX model and its adjacent JSON into a local models directory. Pass that directory to the script. SHA-256 checks pin the four model binaries. The app ships the generated MP3s. It does not ship the models, Piper, or the encoder.
- Run `npm run check` after regeneration. Review the exact spoken wording of changed recordings before release.

## Attribution

| Recordings | Model, speakers and dataset |
| --- | --- |
| American English | Piper [Joe](https://huggingface.co/rhasspy/piper-voices/tree/2525f22960f62209936f0ae3cce3ffe7b2c18f1f/en/en_US/joe/medium) and [Kathleen](https://huggingface.co/rhasspy/piper-voices/tree/2525f22960f62209936f0ae3cce3ffe7b2c18f1f/en/en_US/kathleen/low). The model cards cite the CC0 [Nabu Casa voice datasets](https://github.com/NabuCasa/voice-datasets) and [Kathleen dataset](https://github.com/rhasspy/dataset-voice-kathleen). |
| British English | Piper [VCTK](https://huggingface.co/rhasspy/piper-voices/tree/2525f22960f62209936f0ae3cce3ffe7b2c18f1f/en/en_GB/vctk/medium), speakers p226 and p225. The [CSTR VCTK Corpus](https://datashare.ed.ac.uk/handle/10283/3443) is credited to the University of Edinburgh’s Centre for Speech Technology Research and licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). |
| Australian English | DataCraftsmanAustralia’s [en_AU-librivox-medium](https://huggingface.co/DataCraftsmanAustralia/piper-en_AU-librivox-medium/tree/7f35faf19fe1789ece4b14233448f7c04e35a84f), licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Banjo is based on LibriVox narrator Timothy Ferguson. Bindi is based on narrator Jenno. The upstream [provenance](https://github.com/DataCraftsmanAustralia/piper-en_AU/blob/main/ATTRIBUTION.md) also credits Jenny (Dioco). |

Say It Here synthesized its own phrase text with [Piper](https://github.com/OHF-Voice/piper1-gpl) and encoded the recordings as mono MP3. The model cards link to training and base model details.
