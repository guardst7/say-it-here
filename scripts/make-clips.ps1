# Generate fixed English phrase audio on Windows with a local installed voice.
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Speech
$root = Join-Path $PSScriptRoot '../src/audio'
[void](New-Item -ItemType Directory -Path $root -Force)
$phrases = [ordered]@{
  'yes' = 'Yes.'
  'no' = 'No.'
  'not-sure' = "I'm not sure."
  'wait' = 'Please give me a moment.'
  'stop' = 'Please stop.'
  'help' = 'I need help now.'
  'breathing' = 'I am having trouble breathing.'
}
$voice = New-Object System.Speech.Synthesis.SpeechSynthesizer
try {
  $format = New-Object System.Speech.AudioFormat.SpeechAudioFormatInfo (22050, [System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen, [System.Speech.AudioFormat.AudioChannel]::Mono)
  foreach ($phrase in $phrases.GetEnumerator()) {
    $path = Join-Path $root ($phrase.Key + '.wav')
    $voice.SetOutputToWaveFile($path, $format)
    $voice.Speak($phrase.Value)
    $voice.SetOutputToNull()
  }
} finally {
  $voice.Dispose()
}

