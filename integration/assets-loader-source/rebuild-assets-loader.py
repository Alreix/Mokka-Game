from pathlib import Path
import json
import argparse
parser=argparse.ArgumentParser(description='Regenerate assets.js from the five optimized graphics manifests and global catalogue.')
parser.add_argument('--root',type=Path,default=Path.cwd(),help='Mokka-Game root containing integration/ manifests')
args=parser.parse_args()
p=args.root/'integration'
def load(n):return json.loads((p/n).read_text())
a=load('asset-manifest.json');o=load('image-optimization-manifest-v01.json')
d=dict(version='images-v01',referenceCommit=a['referenceCommit'],sprites=a['sprites'],levels=a['levels'],pickup=a['pickup'],files=[{k:r[k] for k in ('path','sourcePath','role','width','height','frames','frameWidth','frameHeight','decodedRGBABytes')} for r in o['files']],powers=load('powers-manifest-v01.json')['heroes'],enemyEffects=load('enemy-vfx-manifest-v01.json')['enemies'],boss=load('boss-vfx-manifest-v01.json'),ui=load('ui-manifest-v01.json'),heroProjectiles=a['heroProjectiles'])
out=args.root/'assets.js'
out.write_text('/* Mokka-Game — asset loader v01, dev reference '+a['referenceCommit']+'.\n * Generated metadata from image-optimization-v01; no fetch, no external dependencies.\n * The metadata is data only. Do not edit by hand when image dimensions change. */\nconst MOKKA_ASSET_DATA = '+json.dumps(d,ensure_ascii=False,separators=(',',':'))+';\n'+Path(__file__).with_name('loader-body.js').read_text())
