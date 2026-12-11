"""Build a Chrome Web Store upload and a separate publisher handoff kit."""
import hashlib
import json
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'dist'


def write_zip(destination, files):
    """Stable names, timestamps and permissions keep identical inputs reproducible."""
    with ZipFile(destination, 'w', ZIP_DEFLATED) as archive:
        for name, source in sorted(files.items()):
            info = ZipInfo(name, (2026, 1, 1, 0, 0, 0))
            info.compress_type = ZIP_DEFLATED
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            archive.writestr(info, source.read_bytes())


def main():
    OUT.mkdir(exist_ok=True)
    version = json.loads((ROOT / 'extension/manifest.json').read_text(encoding='utf-8'))['version']
    upload = OUT / f'egg-timer-chrome-web-store-{version}.zip'
    files = {p.relative_to(ROOT / 'extension').as_posix(): p
             for p in (ROOT / 'extension').rglob('*') if p.is_file()}
    files['LICENSE'] = ROOT / 'LICENSE'
    write_zip(upload, files)
    digest = OUT / 'SHA256SUMS.txt'
    digest.write_text(f'{hashlib.sha256(upload.read_bytes()).hexdigest()}  {upload.name}\n', encoding='utf-8')
    kit_files = {p.relative_to(ROOT / 'store').as_posix(): p
                 for p in (ROOT / 'store').rglob('*') if p.is_file()}
    kit_files.update({upload.name: upload, 'SHA256SUMS.txt': digest,
                      'PRIVACY.md': ROOT / 'PRIVACY.md', 'LICENSE': ROOT / 'LICENSE'})
    kit = OUT / f'egg-timer-chrome-publishing-kit-{version}.zip'
    write_zip(kit, kit_files)
    print(f'Upload only this ZIP to the Web Store: {upload}')
    print(f'Publisher handoff (extract first; do not upload this kit): {kit}')


if __name__ == '__main__':
    main()
