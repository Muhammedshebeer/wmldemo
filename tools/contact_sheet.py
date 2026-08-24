from __future__ import print_function
from PIL import Image, ImageDraw
import glob
import os

files = []
for filename in glob.glob(os.path.join('wml_static', 'assets', 'images', '*')):
    try:
        image = Image.open(filename)
        if image.width >= 480:
            files.append(filename)
    except Exception:
        pass

thumb_w, thumb_h, label_h = 300, 170, 30
sheet = Image.new('RGB', (thumb_w * 3, (thumb_h + label_h) * ((len(files) + 2) // 3)), 'white')
draw = ImageDraw.Draw(sheet)
for index, filename in enumerate(files):
    image = Image.open(filename).convert('RGB')
    image.thumbnail((thumb_w, thumb_h))
    x = (index % 3) * thumb_w
    y = (index // 3) * (thumb_h + label_h)
    sheet.paste(image, (x + (thumb_w - image.width) // 2, y))
    draw.text((x + 4, y + thumb_h + 4), os.path.basename(filename)[:34], fill='black')
sheet.save(os.path.join('tools', 'contact-sheet.jpg'), quality=90)
print('Created contact sheet for %d images' % len(files))
