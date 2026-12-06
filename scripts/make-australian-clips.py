"""Generate the shipped Australian clips from a locally downloaded Piper model."""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess
import sys
import wave

from piper_tts import PiperVoice, SynthesisConfig

ROOT = Path(__file__).resolve().parents[1]
MODEL_SHA256 = "f34849bce64d803d0fe90087766d5d6f2a8215a12edad43e486d77072df7dd41"

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("model", type=Path)
args = parser.parse_args()
with args.model.open("rb") as model:
    if hashlib.file_digest(model, "sha256").hexdigest() != MODEL_SHA256:
        sys.exit("The ONNX file does not match the reviewed Australian Piper model revision.")

catalog = subprocess.check_output(
    ["node", "--input-type=module", "-e", """
import { CARE, QUICK } from './src/model.js';
import { AUSTRALIAN_VOICES, VOICE_SAMPLE } from './src/voices.js';
const phrases = [...QUICK, ...Object.values(CARE).flat(), VOICE_SAMPLE];
console.log(JSON.stringify({
  phrases: Object.fromEntries(phrases.map(p => [p.australianClip ?? p.clip, p.text])),
  voices: AUSTRALIAN_VOICES.map(({folder, speaker}) => ({folder, speaker})),
}));
"""], cwd=ROOT, encoding="utf-8")
catalog = json.loads(catalog)
voice = PiperVoice.load(args.model)
for profile in catalog["voices"]:
    output = ROOT / "src" / "audio" / profile["folder"]
    output.mkdir(parents=True, exist_ok=True)
    config = SynthesisConfig(
        speaker_id=profile["speaker"], length_scale=1.04,
        noise_scale=0.55, noise_w_scale=0.65,
    )
    for name, phrase in catalog["phrases"].items():
        with wave.open(str(output / f"{name}.wav"), "wb") as file:
            voice.synthesize_wav(phrase, file, syn_config=config)
    print(f"Generated {len(catalog['phrases'])} clips in {output.name}.")
