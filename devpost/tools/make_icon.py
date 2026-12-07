# Renders the HEALER Lens icon: the Lens orb with its glowing rim and the start-screen ripples on a calm background.
# Run from the project root: python devpost/tools/make_icon.py [lime|limeblack|blue|cloud|white|pure]   (needs numpy and pillow).
# Writes devpost/healer-icon.png for the icon in use (pure); other variants write devpost/healer-icon-<variant>.png. Then set it in Lens Studio with metaInfo.setIcon.
import sys
import numpy as np
from PIL import Image

S = 1024
variant = sys.argv[1] if len(sys.argv) > 1 else "pure"  # "pure" is the icon in use
yy, xx = np.mgrid[0:S, 0:S].astype(np.float32)
cx = cy = S / 2
r = np.hypot(xx - cx, yy - cy)

def sm(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)

def col(*c):
    return np.array(c, np.float32)

t = (yy / S)[..., None]
R = 232.0
if variant == "lime":
    # Pastel lime: soft, bright, calm. Coral on lime stands out without any harsh contrast.
    bg = col(214, 238, 168) * (1 - t) + col(164, 214, 142) * t
    bg = bg + np.exp(-(r / 420) ** 2)[..., None] * col(26, 22, 16)
    ripple_col, ripple_a = col(255, 255, 255), (0.62, 0.34)
    halo_col, halo_mode = col(255, 150, 140), "over"
elif variant == "cloud":
    # Blue on white-grey mist: a pastel blue orb floating in soft fog. Light, airy, calm.
    rng0 = np.random.default_rng(11)
    def soft_noise(cells):
        small = rng0.random((cells, cells)).astype(np.float32)
        im = Image.fromarray((small * 255).astype(np.uint8), "L").resize((S, S), Image.BICUBIC)
        return np.asarray(im, np.float32) / 255.0
    fog = 0.5 * soft_noise(5) + 0.3 * soft_noise(11) + 0.2 * soft_noise(23)
    fog = (fog - fog.min()) / (fog.max() - fog.min())
    fog = sm(0.15, 0.85, fog)[..., None]
    mist_dark, mist_light = col(207, 214, 225), col(247, 249, 252)
    bg = mist_dark * (1 - fog) + mist_light * fog
    bg = bg + np.exp(-(r / 380) ** 2)[..., None] * col(10, 10, 8)      # a little light behind the orb
    bg = bg - (sm(520, 760, r)[..., None]) * col(14, 14, 10)           # soft vignette toward the edges
    ripple_col, ripple_a = col(120, 150, 196), (0.42, 0.22)
    halo_col, halo_mode = col(150, 190, 255), "over"
elif variant == "white":
    # Blue on clean white: a pastel blue orb in bright white mist, no grey. The cloud texture is only a hint of pale blue.
    rng0 = np.random.default_rng(11)
    def soft_noise(cells):
        small = rng0.random((cells, cells)).astype(np.float32)
        im = Image.fromarray((small * 255).astype(np.uint8), "L").resize((S, S), Image.BICUBIC)
        return np.asarray(im, np.float32) / 255.0
    fog = 0.5 * soft_noise(5) + 0.3 * soft_noise(11) + 0.2 * soft_noise(23)
    fog = (fog - fog.min()) / (fog.max() - fog.min())
    fog = sm(0.2, 0.9, fog)[..., None]
    mist_blue, mist_white = col(238, 245, 254), col(255, 255, 255)
    bg = mist_blue * (1 - fog) + mist_white * fog
    ripple_col, ripple_a = col(130, 170, 232), (0.5, 0.28)
    halo_col, halo_mode = col(140, 185, 255), "over"
elif variant == "pure":
    # Pure white: a plain white square, a crisp blue orb and thin ripples. No tint, no mist, no glow or shadow.
    bg = np.ones((S, S, 3), np.float32) * 255.0
    ripple_col, ripple_a = col(120, 165, 232), (0.55, 0.30)
    halo_col, halo_mode = col(255, 255, 255), "none"
elif variant == "blue":
    # Blue black: near-black with a deep blue cast, soft pastel-blue light around the orb.
    bg = col(15, 23, 42) * (1 - t) + col(6, 9, 20) * t
    bg = bg + np.exp(-(r / 430) ** 2)[..., None] * col(24, 46, 86)
    ripple_col, ripple_a = col(176, 208, 255), (0.36, 0.18)
    halo_col, halo_mode = col(255, 170, 110), "add"  # warm peach glow: coral light on blue turns lavender, so keep it warmer
else:
    # Lime black: near-black with a faint green cast, lime-tinted light around the orb.
    bg = col(18, 27, 17) * (1 - t) + col(7, 11, 7) * t
    bg = bg + np.exp(-(r / 430) ** 2)[..., None] * col(30, 52, 24)
    ripple_col, ripple_a = col(214, 255, 170), (0.34, 0.17)
    halo_col, halo_mode = col(255, 125, 125), "add"

img = bg.copy()

# Glow around the orb (the Lens's glowing rim)
d = np.maximum(r - R, 0)
halo = (0.55 * np.exp(-d / 46) + 0.28 * np.exp(-d / 140)) * (r > R - 4)
if halo_mode == "none":
    pass
elif halo_mode == "add":
    img += halo[..., None] * halo_col * 0.62
else:
    h = np.clip(halo * 0.75, 0, 1)[..., None]
    img = img * (1 - h) + halo_col * h

# Thin ripples, as on the start screen
for rad, a in zip((322, 400), ripple_a):
    line = np.exp(-((r - rad) / 2.6) ** 2) * a
    img = img * (1 - line[..., None]) + ripple_col * line[..., None]

# Orb: translucent pastel coral, lighter heart, brighter rim
inside = 1 - sm(R - 1.5, R + 1.5, r)
if variant in ("cloud", "white", "pure"):
    base, light, rimc = col(86, 140, 230), col(166, 204, 252), col(238, 246, 255)
else:
    base, light, rimc = col(238, 100, 106), col(255, 168, 158), col(255, 205, 200)
k = np.clip(1 - r / R, 0, 1) ** 1.6
orb = base * (1 - k[..., None] * 0.55) + light * (k[..., None] * 0.55)
rim = np.exp(-((R - r) / 20) ** 2) * (r < R + 2)
orb = orb + rim[..., None] * rimc * (0.28 if variant in ("cloud", "white", "pure") else 0.45)
alpha = 0.92 * inside
img = img * (1 - alpha[..., None]) + orb * alpha[..., None]

# soft glassy highlight, upper left
hl = np.exp(-(((xx - (cx - 80)) / 120) ** 2 + ((yy - (cy - 100)) / 70) ** 2)) * inside * 0.16
img = img + hl[..., None] * 255

if variant != "pure":  # dither the gradients to avoid banding; the pure-white icon has none, so keep its white exact
    img = img + np.random.default_rng(7).uniform(-1.2, 1.2, img.shape)
out = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8), "RGB")
out.save("devpost/healer-icon.png" if variant == "pure" else f"devpost/healer-icon-{variant}.png")
print(variant, out.size, "corner", out.getpixel((0, 0)), out.getpixel((S - 1, S - 1)))
