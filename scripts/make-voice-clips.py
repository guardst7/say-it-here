"""Generate bundled phrase MP3s from reviewed Piper models, without network access."""
import argparse
import hashlib
import io
import json
from pathlib import Path
import subprocess
import sys
import wave

import lameenc
from piper_tts import PiperVoice, SynthesisConfig

ROOT = Path(__file__).resolve().parents[1]
MODELS = {
    "en_AU-librivox-medium": "f34849bce64d803d0fe90087766d5d6f2a8215a12edad43e486d77072df7dd41",
    "en_GB-vctk-medium": "4e9fc85ab9009385319fc6bae7f55577f8a2d7ee77fd9159a5500eb6531f41e6",
    "en_US-joe-medium": "58afce0321b8d9c46d7cdf9c16500cc55a793b4220212dba6b70fb788b3baf06",
    "en_US-kathleen-low": "87adf17f5326bc0782282147a8b9788406236245f0f9b0e68dacb651bc1de8b6",
}

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("models", type=Path)
args = parser.parse_args()

catalog = json.loads(subprocess.check_output(
    ["node", "--input-type=module", "-e", """
import { CARE, QUICK } from './src/model.js';
import { VOICE_PACKS, VOICE_SAMPLE } from './src/voices.js';
const phrases = [...QUICK, ...Object.values(CARE).flat(), VOICE_SAMPLE];
console.log(JSON.stringify({
  phrases: Object.fromEntries(phrases.map(phrase => [phrase.packClip ?? phrase.clip, phrase.text])),
  voices: Object.values(VOICE_PACKS).flatMap(({male, female}) => [male, female]),
}));
"""], cwd=ROOT, encoding="utf-8"))

for name, expected in MODELS.items():
    with (args.models / (name + ".onnx")).open("rb") as model:
        if hashlib.file_digest(model, "sha256").hexdigest() != expected:
            sys.exit(f"Unexpected model contents for {name}.")

for name in MODELS:
    voice = PiperVoice.load(args.models / (name + ".onnx"))
    for profile in (entry for entry in catalog["voices"] if entry["model"] == name):
        output = ROOT / "src" / "audio" / profile["folder"]
        output.mkdir(parents=True, exist_ok=True)
        config = SynthesisConfig(speaker_id=profile["speaker"], noise_scale=0.55, noise_w_scale=0.65)
        for key, phrase in catalog["phrases"].items():
            samples = io.BytesIO()
            with wave.open(samples, "wb") as file:
                voice.synthesize_wav(phrase, file, syn_config=config)
            samples.seek(0)
            with wave.open(samples, "rb") as reading:
                encoder = lameenc.Encoder()
                encoder.set_bit_rate(48)
                encoder.set_in_sample_rate(reading.getframerate())
                encoder.set_channels(1)
                encoder.set_quality(2)
                encoded = encoder.encode(reading.readframes(reading.getnframes())) + encoder.flush()
            (output / (key + ".mp3")).write_bytes(encoded)
        print(f"Generated {len(catalog['phrases'])} recordings in {output.name}.")
