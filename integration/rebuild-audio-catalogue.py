#!/usr/bin/env python3
"""Regenerate the embedded offline catalogue from the audio manifest (not needed to play)."""
import argparse
import json
from pathlib import Path

args = argparse.ArgumentParser()
args.add_argument('--root', default='.')
root = Path(args.parse_args().root)
manifest = json.loads((root / 'integration/audio-manifest.json').read_text(encoding='utf-8'))
for group, ext in [('music', '.ogg'), ('sfx', '.wav')]:
    for key, entry in manifest[group].items():
        path = Path(entry['path'])
        if path.is_absolute() or '..' in path.parts or 'voices' in path.parts or not (
            (tuple(path.parts[:2]) == ('assets', 'audio') and path.suffix == ext) or
            (tuple(path.parts[:3]) == ('assets', 'cutscenes', group) and path.suffix == '.ogg' and key.startswith(('cutscene-', 'cutscene.')))
        ):
            raise ValueError(f'Invalid local path for {key}: {path}')
        if not (root / path).is_file():
            raise FileNotFoundError(path)
catalogue = {
    'music': {key: {k: entry[k] for k in ('path', 'gain', 'loop')} for key, entry in manifest['music'].items()},
    'sfx': {key: {k: entry[k] for k in ('path', 'gain', 'priority')} for key, entry in manifest['sfx'].items()},
    'mix': {key: manifest['mix'][key] for key in ('master', 'music', 'sfx', 'polyphonyMax', 'sameEventCooldownMs')},
}
path = root / 'audio.js'
source = path.read_text(encoding='utf-8')
start = '// GENERATED AUDIO CATALOGUE START (v03, see integration/audio-manifest.json)\n'
end = '// GENERATED AUDIO CATALOGUE END'
assert source.count(start) == source.count(end) == 1
before, after = source.split(start, 1)
_, tail = after.split(end, 1)
path.write_text(before + start + 'const MOKKA_AUDIO_CATALOGUE = ' + json.dumps(catalogue, ensure_ascii=False, indent=2) + ';\n' + end + tail, encoding='utf-8')
print(f'Catalogue: {len(catalogue["music"])} music, {len(catalogue["sfx"])} SFX')
