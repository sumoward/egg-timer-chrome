"""Check store archive contents, copy and PNG requirements without dependencies."""
import hashlib
import json
import struct
from pathlib import Path
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
manifest = json.loads((ROOT / 'extension/manifest.json').read_text(encoding='utf-8'))
listing = json.loads((ROOT / 'store/listing.json').read_text(encoding='utf-8'))
version = manifest['version']
assert json.loads((ROOT / 'package.json').read_text(encoding='utf-8'))['version'] == version
assert listing['name'] == manifest['name']
assert listing['summary'] == manifest['description']
assert len(listing['summary']) <= 132
assert listing['remote_code'] is False and listing['collects_user_data'] is False
assert set(listing['permission_justifications']) == set(manifest['permissions'])
assert not manifest.get('host_permissions')
upload = ROOT / 'dist' / f'egg-timer-chrome-web-store-{version}.zip'
expected = {p.relative_to(ROOT / 'extension').as_posix(): p
            for p in (ROOT / 'extension').rglob('*') if p.is_file()}
expected['LICENSE'] = ROOT / 'LICENSE'
with ZipFile(upload) as archive:
    assert len(archive.namelist()) == len(expected), 'Duplicate or extra archive entries'
    assert set(archive.namelist()) == set(expected), 'Archive paths differ from extension'
    assert 'manifest.json' in archive.namelist(), 'Manifest must be at ZIP root'
    for name, source in expected.items():
        assert archive.read(name) == source.read_bytes(), f'Changed upload content: {name}'
for name in ['01-choose-your-egg.png', '02-cooking-countdown.png', '03-ice-bath.png', 'promo-small.png', 'icon-128.png']:
    data = (ROOT / 'store/assets' / name).read_bytes()
    assert data[:8] == b'\x89PNG\r\n\x1a\n'
    width, height, depth, color = struct.unpack('>IIBB', data[16:26])
    expected_size = (128, 128) if name == 'icon-128.png' else (440, 280) if name == 'promo-small.png' else (1280, 800)
    assert (width, height) == expected_size, f'Incorrect dimensions: {name}'
    assert depth == 8 and color == (6 if name == 'icon-128.png' else 2), f'Incorrect PNG color mode: {name}'
assert (ROOT / 'store/assets/icon-128.png').read_bytes() == (ROOT / 'extension/icons/egg-128.png').read_bytes()
checksum = f'{hashlib.sha256(upload.read_bytes()).hexdigest()}  {upload.name}\n'
assert (ROOT / 'dist/SHA256SUMS.txt').read_text(encoding='utf-8') == checksum
with ZipFile(ROOT / 'dist' / f'egg-timer-chrome-publishing-kit-{version}.zip') as kit:
    assert kit.read(upload.name) == upload.read_bytes()
    for name in ['README.md', 'LISTING.md', 'PRIVACY-ANSWERS.md', 'listing.json']:
        assert kit.read(name) == (ROOT / 'store' / name).read_bytes()
    assert kit.read('PRIVACY.md') == (ROOT / 'PRIVACY.md').read_bytes()
print(f'Store package {version}: root manifest, exact source bytes, listing, 5 PNG assets and publisher kit checked.')
