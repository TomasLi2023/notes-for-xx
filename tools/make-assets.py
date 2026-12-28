"""Generate the favicon, Apple touch icon and the 1200x630 share card."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
PUBLIC = ROOT / "public"
PUBLIC.mkdir(exist_ok=True)
SMILEY = ROOT / "tools" / "font-src" / "smiley" / "SmileySans-Oblique.ttf"
NOTO_SANS = Path(r"C:\Windows\Fonts\msyhbd.ttc")
NOTO_SANS_REG = Path(r"C:\Windows\Fonts\msyh.ttc")
YELLOW = "#FFE94A"
INK = "#171512"
TOMATO = "#FF5738"
PAPER = "#FFF9EF"


def icon(size: int, out: str) -> None:
    scale = 4
    s = size * scale
    im = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((0, 0, s - 1, s - 1), radius=int(s * 0.225), fill=YELLOW)
    # A small hand-made seal: black "想" and a tomato full stop.
    f = ImageFont.truetype(str(SMILEY), int(s * 0.69))
    text = "想"
    box = d.textbbox((0, 0), text, font=f)
    bw, bh = box[2] - box[0], box[3] - box[1]
    d.text(((s - bw) / 2 - box[0] - s * 0.025, (s - bh) / 2 - box[1] - s * 0.015), text, font=f, fill=INK)
    r = s * 0.065
    cx, cy = s * 0.765, s * 0.725
    d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=TOMATO)
    im = im.resize((size, size), Image.Resampling.LANCZOS)
    im.save(PUBLIC / out)


def draw_char_line(draw: ImageDraw.ImageDraw, x: float, y: float, text: str, font: ImageFont.FreeTypeFont, fill=INK, accent_comma=False):
    cursor = x
    for ch in text:
        color = TOMATO if accent_comma and ch == "，" else fill
        draw.text((cursor, y), ch, font=font, fill=color, anchor="la")
        cursor += draw.textlength(ch, font=font)
    return cursor


def share_card() -> None:
    W, H = 1200, 630
    im = Image.new("RGB", (W, H), YELLOW)
    d = ImageDraw.Draw(im)
    # Bold tomato sun, pushed off the right edge like the opening scene.
    d.ellipse((862, -185, 1442, 395), fill=TOMATO)
    # Subtle halftone dots in the paper fold.
    for yy in range(0, H, 6):
        for xx in range(0, W, 6):
            if ((xx - 0) / W) ** 2 + ((yy - H) / H) ** 2 < 0.70:
                d.point((xx, yy), fill="#F0D72F")
    # Typography.
    sans = ImageFont.truetype(str(NOTO_SANS), 24)
    sans_small = ImageFont.truetype(str(NOTO_SANS_REG), 22)
    mono = ImageFont.truetype(str(ROOT / "tools" / "font-src" / "smiley" / "SmileySans-Oblique.ttf"), 22)
    d.text((70, 49), "TO:", font=mono, fill=INK)
    d.text((112, 46), "想想", font=ImageFont.truetype(str(NOTO_SANS), 26), fill=INK)
    d.ellipse((181, 58, 190, 67), fill=INK)
    f1 = ImageFont.truetype(str(SMILEY), 154)
    f2 = ImageFont.truetype(str(SMILEY), 199)
    # Measure from real ink boxes to visually align the two lines.
    d.text((64, 126), "想想", font=f1, fill=INK)
    x1 = 64 + d.textlength("想想", font=f1)
    d.text((x1 - 17, 126), "，", font=f1, fill=TOMATO)
    d.text((102, 312), "我喜欢你。", font=f2, fill=INK)
    # Tags.
    f_tag = ImageFont.truetype(str(NOTO_SANS), 24)
    tag = "好朋友限定 · 真心话不掺水"
    tw = d.textlength(tag, font=f_tag)
    bx = (60, 549, 60 + tw + 44, 598)
    d.rounded_rectangle(bx, radius=25, outline=INK, width=2)
    d.text((82, 560), tag, font=f_tag, fill=INK)
    d.text((60 + tw + 68, 560), "点开，慢慢看。", font=sans_small, fill=INK)
    # A tiny honest stamp on the sun.
    sx, sy, sr = 1068, 116, 56
    d.ellipse((sx - sr, sy - sr, sx + sr, sy + sr), outline=INK, width=3)
    d.ellipse((sx - sr + 7, sy - sr + 7, sx + sr - 7, sy + sr - 7), outline=INK, width=1)
    stamp_f = ImageFont.truetype(str(NOTO_SANS), 17)
    d.text((sx, sy - 17), "认真", font=stamp_f, fill=INK, anchor="mm")
    d.text((sx, sy + 12), "发言", font=stamp_f, fill=INK, anchor="mm")
    im.save(PUBLIC / "og.png", optimize=True)
    print("og.png", (PUBLIC / "og.png").stat().st_size)


if __name__ == "__main__":
    icon(180, "apple-touch-icon.png")
    icon(64, "favicon.png")
    share_card()
