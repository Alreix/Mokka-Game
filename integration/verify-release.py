#!/usr/bin/env python3
"""Verify standalone runtime asset catalogue. QA requires Pillow, FFmpeg and ffprobe."""
import argparse, concurrent.futures, hashlib, json, re, subprocess
from pathlib import Path
from PIL import Image
parser=argparse.ArgumentParser()
parser.add_argument('root', nargs='?', default='.')
root=Path(parser.parse_args().root).resolve()
sha=lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
catalogue=json.loads((root/'integration/image-optimization-manifest-v01.json').read_text())
audio=json.loads((root/'integration/audio-manifest.json').read_text())
audio_sha={}
for line in (root/'integration/AUDIO-FILES-v03.sha256').read_text().splitlines():
    digest,name=line.split('  ',1);audio_sha[name]=digest
def local(name):
    p=root/name
    assert name.startswith('assets/') and not p.is_symlink() and p.is_relative_to(root) and p.is_file(),name
    return p
images=set()
for entry in catalogue['files'] + json.loads((root/'integration/cutscene-image-manifest.json').read_text())['files']:
    name=entry['path'];p=local(name)
    assert name not in images,name
    images.add(name)
    assert sha(p)==entry['sha256'],name
    with Image.open(p) as im:
        assert im.size==(entry['width'],entry['height']),name
        im.verify()
    with Image.open(p) as im:
        im.load()
print(f'PASS {len(images)} images optimisées : SHA-256, dimensions, décodage intégral')
cover=local('assets/cover.jpg')
with Image.open(cover) as im:
    assert im.size==(1024,1536)
    im.load()
print('PASS couverture JPG originale : 1024 × 1536, décodage intégral')
def verify_audio(entry):
    name=entry['path'];p=local(name)
    assert sha(p)==audio_sha[name],name
    probe=subprocess.run(['ffprobe','-v','error','-select_streams','a:0','-show_entries','stream=codec_name,sample_rate,channels:format=duration','-of','json',str(p)],check=True,capture_output=True,text=True)
    data=json.loads(probe.stdout);stream=data['streams'][0]
    assert int(stream['sample_rate'])==entry['sampleRate'],name
    if 'channels' in entry: assert stream['channels']==entry['channels'],name
    assert abs(float(data['format']['duration'])-entry['duration'])<.08,name
    assert stream['codec_name']==('vorbis' if p.suffix=='.ogg' else 'pcm_s16le'), (name,stream)
    subprocess.run(['ffmpeg','-nostdin','-v','error','-xerror','-threads','1','-i',str(p),'-f','null','-'],check=True,capture_output=True)
    return name
all_audio=[v for group in ('music','sfx') for v in audio[group].values()]
with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
    sounds=set(pool.map(verify_audio,all_audio))
assert len(sounds)==len(all_audio)==len(audio_sha)==123
print(f'PASS {len(sounds)} sons : SHA-256, codecs, fréquence, durée et décodage FFmpeg intégral')
expected=images|sounds|{'assets/cover.jpg'}
actual={str(p.relative_to(root)) for p in (root/'assets').rglob('*') if p.is_file() and p.relative_to(root).as_posix() != 'assets/cutscenes/LICENCES.txt'}
assert actual==expected, (sorted(expected-actual),sorted(actual-expected))
print(f'PASS catalogue autonome exact : {len(actual)} fichiers média, aucun fichier inattendu ni manquant')
html=(root/'index.html').read_text()
scripts=re.findall(r'<script src="([^"]+)"',html)
assert scripts==['config.js','assets.js','audio.js','cutscenes.js','ui.js','entities.js','combat.js','enemy-ai.js','renderer.js','input.js','game.js']
for name in scripts: assert(root/name).is_file()
assert 'type="module"' not in html and 'width="960" height="540"' in html
css=(root/'style.css').read_text()
for name in re.findall(r'url\(["\']?([^)"\']+)["\']?\)',css):assert name in expected,name
assert all('http' not in name for name in scripts)
print('PASS index.html : 11 scripts classiques locaux, CSS et ressources référencées, résolution logique intacte')
