# Generate the default English recordings using a local Windows voice.
param([string[]]$Only)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Speech
$root = Join-Path $PSScriptRoot '../src/audio'
[void](New-Item -ItemType Directory -Path $root -Force)
$catalog = '
import { CARE, QUICK } from "./src/model.js";
const messages = [...QUICK, ...Object.values(CARE).flat()];
const clips = Object.fromEntries(messages.filter(message => message.clip).map(message => [message.clip, message.text]));
console.log(JSON.stringify(clips).replace(/[^\u0000-\u007f]/g,
  character => "\\u" + character.charCodeAt(0).toString(16).padStart(4, "0")));
'
Push-Location (Join-Path $PSScriptRoot '..')
try {
  $json = $catalog | node --input-type=module
  if ($LASTEXITCODE -ne 0) { throw 'Could not read the phrase catalog.' }
  $phrases = ($json | ConvertFrom-Json).PSObject.Properties
} finally {
  Pop-Location
}
$selectedPhrases = @($phrases | Where-Object { !$Only -or $_.Name -in $Only })
if ($Only -and $selectedPhrases.Count -ne $Only.Count) { throw 'An unknown clip name was requested.' }
$voice = New-Object System.Speech.Synthesis.SpeechSynthesizer
try {
  $format = New-Object System.Speech.AudioFormat.SpeechAudioFormatInfo (22050, [System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen, [System.Speech.AudioFormat.AudioChannel]::Mono)
  foreach ($phrase in $selectedPhrases) {
    $path = Join-Path $root ($phrase.Name + '.wav')
    $voice.SetOutputToWaveFile($path, $format)
    $voice.Speak($phrase.Value)
    $voice.SetOutputToNull()
  }
} finally {
  $voice.Dispose()
}

