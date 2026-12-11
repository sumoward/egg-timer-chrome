"""Frame genuine popup captures for the store. Requires ImageMagick convert."""
import shutil
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CAPTURES = ROOT / 'store/captures'
ASSETS = ROOT / 'store/assets'
FONT = 'DejaVu-Sans'


def convert(*args):
    subprocess.run(['convert', *map(str, args)], check=True)


def screenshot(capture, destination, title, label, lines):
    args = ['-size', '1280x800', 'xc:white', '-font', FONT, '-fill', 'black',
            '-pointsize', '20', '-annotate', '+40+60', title,
            '-pointsize', '14', '-fill', '#666666', '-annotate', '+40+88', label,
            '(', CAPTURES / capture, '-resize', '380x582!', ')', '-geometry', '+40+104', '-composite',
            '-fill', 'none', '-stroke', 'rgba(0,0,0,0.12)', '-strokewidth', '1', '-draw', 'rectangle 39,103 420,686',
            '-stroke', 'none', '-fill', 'black', '-pointsize', '20', '-annotate', '+460+220', lines[0],
            '-pointsize', '14', '-fill', '#666666']
    for index, line in enumerate(lines[1:]):
        args += ['-annotate', f'+460+{264 + index * 28}', line]
    convert(*args, '-strip', f'PNG24:{ASSETS / destination}')


def main():
    ASSETS.mkdir(exist_ok=True)
    screenshot('01-ready.png', '01-choose-your-egg.png', 'Egg, exactly.', 'Choose soft, medium or hard', [
        'Your egg. Your kind of centre.', 'Soft: 6 minutes. Medium: 8 minutes. Hard: 11 minutes.',
        'For large, fridge-cold eggs lowered into boiling water.', 'Keep a gentle boil, then finish with an ice bath.'])
    screenshot('02-cooking.png', '02-cooking-countdown.png', 'Keep cooking. Close the popup.', 'A cooking countdown in progress', [
        'A timer that stays with you.', 'The countdown continues after you close the popup.',
        'A repeating bell and desktop notification mark the finish.', 'Keep Chrome running, the device awake and sound enabled.'])
    screenshot('03-ice-bath.png', '03-ice-bath.png', 'Cook, then cool.', 'The separate two-minute ice bath', [
        'The finishing step has its own timer.', 'Move the eggs to ice water, then start the ice bath.',
        'A second bell marks the end of the 2-minute countdown.', 'No account, ads, analytics or website access.'])
    shutil.copyfile(ROOT / 'extension/icons/egg-128.png', ASSETS / 'icon-128.png')
    convert('-size', '440x280', 'xc:white', ASSETS / 'icon-128.png', '-geometry', '+24+64', '-composite',
            '-font', FONT, '-fill', 'black', '-pointsize', '20', '-annotate', '+164+116', 'Egg, exactly.',
            '-fill', '#666666', '-pointsize', '14', '-annotate', '+164+150', '6 / 8 / 11 minutes',
            '-annotate', '+40+240', 'Cook. Cool. Enjoy.', '-strip', f'PNG24:{ASSETS / "promo-small.png"}')


if __name__ == '__main__':
    main()
