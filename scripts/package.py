"""Create a dependency-free ZIP that can be extracted and loaded in Chrome."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

root = Path(__file__).resolve().parents[1]
out = root / 'dist'
out.mkdir(exist_ok=True)
with ZipFile(out / 'egg-timer-chrome.zip', 'w', ZIP_DEFLATED) as archive:
    for file in sorted((root / 'extension').rglob('*')):
        if file.is_file():
            archive.write(file, Path('egg-timer-chrome') / file.relative_to(root / 'extension'))
    archive.write(root / 'INSTALL.md', 'egg-timer-chrome/INSTALL.md')
    archive.write(root / 'LICENSE', 'egg-timer-chrome/LICENSE')
    archive.write(root / 'README.md', 'egg-timer-chrome/README.md')
print(out / 'egg-timer-chrome.zip')
