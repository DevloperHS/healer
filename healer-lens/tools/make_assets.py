"""Generates HEALER Mobile's own images. Run from the repository root: python healer-lens/tools/make_assets.py"""
import math, os
from PIL import Image, ImageDraw, ImageFilter

OUT = os.path.join(os.path.dirname(__file__), "..", "HealerMobile", "Assets", "Images")
os.makedirs(OUT, exist_ok=True)
S = 512

def save(img, name):
    img.save(os.path.join(OUT, name))

def radial(inner, outer, power=1.0):
    img = Image.new("RGBA", (S, S), (255, 255, 255, 0))
    px = img.load()
    c = (S - 1) / 2
    for y in range(S):
        for x in range(S):
            d = math.hypot(x - c, y - c) / c
            a = 0.0 if d >= outer else (1.0 if d <= inner else (1 - (d - inner) / (outer - inner)) ** power)
            px[x, y] = (255, 255, 255, int(255 * a))
    return img

def smooth(a, b, x):
    t = min(1.0, max(0.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)

def orb_body():
    # Translucent body: alpha about 0.6 at the centre rising to about 0.85 near the rim, soft edge at 0.94.
    img = Image.new("RGBA", (S, S), (255, 255, 255, 0))
    px = img.load()
    c = (S - 1) / 2
    for y in range(S):
        for x in range(S):
            d = math.hypot(x - c, y - c) / c
            a = (0.60 + 0.25 * smooth(0.3, 0.9, d)) * (1 - smooth(0.88, 0.96, d))
            px[x, y] = (255, 255, 255, int(255 * a))
    return img

def orb_rim():
    # Thin bright ring just inside the edge (peak at 0.90) with a soft outer glow out to the image border.
    img = Image.new("RGBA", (S, S), (255, 255, 255, 0))
    px = img.load()
    c = (S - 1) / 2
    for y in range(S):
        for x in range(S):
            d = math.hypot(x - c, y - c) / c
            ring = math.exp(-((d - 0.90) / 0.018) ** 2)
            outer = 0.35 * math.exp(-((d - 0.90) / 0.05) ** 2) if d > 0.90 else 0.0
            inner = 0.25 * math.exp(-((d - 0.90) / 0.06) ** 2) if d <= 0.90 else 0.0
            a = min(1.0, ring + outer + inner) * (1 - smooth(0.985, 1.0, d))
            px[x, y] = (255, 255, 255, int(255 * a))
    return img

save(orb_body(), "orb.png")      # translucent body
save(orb_rim(), "orb_rim.png")   # bright rim with soft outer glow
save(radial(0.0, 1.0, 2.2), "glow.png")           # soft glow behind the orb

halo = Image.new("RGBA", (S * 2, S * 2), (255, 255, 255, 0))
ImageDraw.Draw(halo).ellipse([8, 8, S * 2 - 9, S * 2 - 9], outline=(255, 255, 255, 255), width=6)
save(halo.resize((S, S), Image.LANCZOS), "halo.png")   # thin ring

pill = Image.new("RGBA", (S * 2, S), (255, 255, 255, 0))
ImageDraw.Draw(pill).rounded_rectangle([8, 8, S * 2 - 9, S - 9], radius=(S - 16) // 2, outline=(255, 255, 255, 255), width=16)
save(pill.resize((S, S // 2), Image.LANCZOS), "pill.png")   # wide outlined capsule, 2:1 (outline 16 px of 512)

btn = Image.new("RGBA", (S * 2, S * 2), (255, 255, 255, 0))
ImageDraw.Draw(btn).rounded_rectangle([28, 28, S * 2 - 29, S * 2 - 29], radius=220, outline=(255, 255, 255, 255), width=44)
save(btn.resize((S, S), Image.LANCZOS), "button.png")   # rounded-square outlined arrow frame (radius about 110, outline 22 px at 512)

BW, BH = S * 6, S   # wide outlined bar: 6:1 (1536 x 256 after downsizing), fully rounded ends
bar_o = Image.new("RGBA", (BW * 2, BH * 2), (255, 255, 255, 0))
ImageDraw.Draw(bar_o).rounded_rectangle([14, 14, BW * 2 - 15, BH * 2 - 15], radius=BH - 14, outline=(255, 255, 255, 255), width=56)
save(bar_o.resize((BW, BH), Image.LANCZOS).resize((BW // 2, BH // 2), Image.LANCZOS), "bar_outline.png")

bfl = Image.new("RGBA", (BW * 2, BH * 2), (255, 255, 255, 0))
ImageDraw.Draw(bfl).rounded_rectangle([60, 60, BW * 2 - 61, BH * 2 - 61], radius=BH - 60, fill=(0, 0, 0, 102))
save(bfl.resize((BW, BH), Image.LANCZOS).resize((BW // 2, BH // 2), Image.LANCZOS), "bar_fill.png")   # dark translucent inside of the progress track (6:1)

pf = Image.new("RGBA", (S * 2, S), (255, 255, 255, 0))
ImageDraw.Draw(pf).rounded_rectangle([8, 8, S * 2 - 9, S - 9], radius=(S - 16) // 2, fill=(255, 255, 255, 255))
save(pf.resize((S, S // 2), Image.LANCZOS), "pill_fill.png")   # filled capsule, 2:1 (marks the chosen Glow level)

PW, PH = 1100, 200   # timer panel: about 5.5:1, white outline 12 px, slightly dark translucent fill, fully rounded
panel = Image.new("RGBA", (PW * 2, PH * 2), (255, 255, 255, 0))
pd = ImageDraw.Draw(panel)
pd.rounded_rectangle([12, 12, PW * 2 - 13, PH * 2 - 13], radius=PH - 12, fill=(20, 20, 24, 120))
pd.rounded_rectangle([12, 12, PW * 2 - 13, PH * 2 - 13], radius=PH - 12, outline=(255, 255, 255, 255), width=24)
panel = panel.resize((PW, PH), Image.LANCZOS)
save(panel, "panel.png")

conn = Image.new("RGBA", (6, 120), (255, 255, 255, 255))   # thin vertical connector line from the panel / track down to the orb
save(conn, "connector.png")

ring = Image.new("RGBA", (S * 2, S * 2), (255, 255, 255, 0))
ImageDraw.Draw(ring).ellipse([16, 16, S * 2 - 17, S * 2 - 17], outline=(255, 255, 255, 255), width=32)
save(ring.resize((S, S), Image.LANCZOS), "circle.png")   # outlined circle for the tick button (outline matches the pills)

# Filled half discs: the round ends of the progress fill. The fill is a left cap, a stretched middle and a right cap,
# so its ends stay round at any length (a single stretched image would squash them).
for name, box in (("cap_left.png", [0, 0, S * 2 - 1, S * 2 - 1]), ("cap_right.png", [-S, 0, S - 1, S * 2 - 1])):
    cap = Image.new("RGBA", (S, S * 2), (255, 255, 255, 0))
    ImageDraw.Draw(cap).ellipse(box, fill=(255, 255, 255, 255))
    save(cap.resize((S // 2, S), Image.LANCZOS), name)   # 1:2 half disc

# Dark translucent fills that sit behind the white outlines so the controls read on a bright camera view (alpha 0.4 black).
FILL = (0, 0, 0, 102)
bf = Image.new("RGBA", (S * 2, S * 2), (255, 255, 255, 0))
ImageDraw.Draw(bf).rounded_rectangle([68, 68, S * 2 - 69, S * 2 - 69], radius=176, fill=FILL)
save(bf.resize((S, S), Image.LANCZOS), "button_fill.png")   # inside the rounded-square arrow frame
cf = Image.new("RGBA", (S * 2, S * 2), (255, 255, 255, 0))
ImageDraw.Draw(cf).ellipse([48, 48, S * 2 - 49, S * 2 - 49], fill=FILL)
save(cf.resize((S, S), Image.LANCZOS), "circle_fill.png")   # inside the gear's outlined circle

dot = Image.new("RGBA", (S, S), (255, 255, 255, 0))
ImageDraw.Draw(dot).ellipse([96, 96, S - 96, S - 96], fill=(255, 255, 255, 255))
save(dot.filter(ImageFilter.GaussianBlur(1)), "dot.png")

def stroke_icon(name, draw_fn):
    img = Image.new("RGBA", (S * 2, S * 2), (255, 255, 255, 0))
    draw_fn(ImageDraw.Draw(img))
    save(img.resize((S, S), Image.LANCZOS), name)

stroke_icon("chevron_left.png", lambda d: d.line([(640, 280), (400, 512), (640, 744)], fill=(255, 255, 255, 255), width=70, joint="curve"))
stroke_icon("chevron_right.png", lambda d: d.line([(384, 280), (624, 512), (384, 744)], fill=(255, 255, 255, 255), width=70, joint="curve"))
stroke_icon("tick.png", lambda d: d.line([(300, 540), (450, 690), (740, 360)], fill=(255, 255, 255, 255), width=70, joint="curve"))

def gear(d):
    cx = cy = 512
    for i in range(8):
        a = math.radians(i * 45)
        x1, y1 = cx + math.cos(a) * 300, cy + math.sin(a) * 300
        d.line([(cx + math.cos(a) * 200, cy + math.sin(a) * 200), (x1, y1)], fill=(255, 255, 255, 255), width=96)
    d.ellipse([cx - 240, cy - 240, cx + 240, cy + 240], outline=(255, 255, 255, 255), width=70)
stroke_icon("gear.png", gear)

bar = Image.new("RGBA", (S, 32), (255, 255, 255, 0))
ImageDraw.Draw(bar).rounded_rectangle([0, 0, S - 1, 31], radius=16, fill=(255, 255, 255, 255))
save(bar, "bar.png")

save(Image.new("RGBA", (8, 8), (255, 255, 255, 255)), "white.png")   # plain solid white for the room dim overlay (tinted by script)
print("images written to", os.path.abspath(OUT))
