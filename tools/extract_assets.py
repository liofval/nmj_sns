"""assets/source-bg.png（1920x1080 の横長背景）から装飾を透過 PNG として切り出す。

  python3 tools/extract_assets.py   # 要 pillow, numpy

背景は横方向のオレンジのグラデーションなので、列ごとの背景色を推定し、
そこからの差を不透明度として装飾だけを取り出す。ロゴの円内はそのまま切り抜く。
"""
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'assets' / 'source-bg.png'
OUT = ROOT / 'assets'

# 切り出し範囲 (left, top, right, bottom)
CROPS = {
    'deco-top-left.png': (0, 0, 400, 560),
    'deco-top-right.png': (1460, 0, 1920, 470),
    'deco-bottom-right.png': (1580, 730, 1920, 1080),
}
LOGO_CENTER = (1713.5, 192.5)
LOGO_RADIUS = 137.5

# 背景との差がこの範囲で不透明度 0→1 になる
ALPHA_LO = 22.0
ALPHA_HI = 70.0


def estimate_background(img):
    # 装飾のない帯 (y=560..720) の列平均を横に平滑化して背景色とする
    band = img[560:720].mean(axis=0)
    kernel = np.ones(61) / 61
    padded = np.pad(band, ((30, 30), (0, 0)), mode='edge')
    smooth = np.stack([np.convolve(padded[:, c], kernel, mode='valid') for c in range(3)], axis=1)
    return np.broadcast_to(smooth, img.shape)


def unmix(img, bg):
    diff = img - bg
    dist = np.sqrt((diff ** 2).sum(axis=2))
    alpha = np.clip((dist - ALPHA_LO) / (ALPHA_HI - ALPHA_LO), 0, 1)
    # p = a*c + (1-a)*bg から元の色 c を戻す
    safe = np.maximum(alpha, 1e-3)[..., None]
    color = np.clip(bg + diff / safe, 0, 255)
    return color, alpha


def main():
    img = np.asarray(Image.open(SRC).convert('RGB'), dtype=np.float64)
    bg = estimate_background(img)
    color, alpha = unmix(img, bg)

    h, w = alpha.shape
    yy, xx = np.mgrid[0:h, 0:w]
    r = np.hypot(xx - LOGO_CENTER[0], yy - LOGO_CENTER[1])
    # ロゴの円内は元画像のまま、縁は 1.5px で滑らかに
    logo_alpha = np.clip(LOGO_RADIUS + 0.75 - r, 0, 1)
    inside = logo_alpha > 0
    color[inside] = img[inside] * logo_alpha[inside, None] + color[inside] * (1 - logo_alpha[inside, None])
    alpha = np.maximum(alpha, logo_alpha)

    rgba = np.dstack([color, alpha * 255]).round().astype(np.uint8)
    full = Image.fromarray(rgba, 'RGBA')
    for name, box in CROPS.items():
        full.crop(box).save(OUT / name, optimize=True)
        print('wrote', name)


if __name__ == '__main__':
    main()
