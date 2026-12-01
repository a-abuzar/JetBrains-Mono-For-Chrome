"""Generate crisp extension icons and Chrome Web Store promo assets."""

import os
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
ICONS_DIR = ROOT / "assets" / "icons"
STORE_DIR = ROOT / "store-assets"
TTF_CANDIDATES = [
    Path(os.environ["JBM_TTF_DIR"]) if os.environ.get("JBM_TTF_DIR") else None,
    ROOT / "assets" / "fonts",
    Path(r"C:\Users\abuza\.gemini\antigravity\brain\019f4349-638d-4857-96f9-1fd1943cd48c\scratch\jbm\fonts\ttf"),
    Path(os.path.expandvars(r"%LOCALAPPDATA%\Microsoft\Windows\Fonts")),
    Path("/usr/share/fonts/truetype/jetbrains-mono"),
]

BG_DARK = (14, 18, 27, 255)
CARD_DARK = (17, 22, 34, 255)
BORDER_SLATE = (48, 62, 89, 255)
INK_WHITE = (241, 245, 249, 255)
INK_MUTED = (148, 163, 184, 255)
ACCENT = (255, 120, 73, 255)
EMERALD = (34, 197, 94, 255)
SKY = (125, 211, 252, 255)
AMBER = (251, 191, 36, 255)


def load_font(name: str, size: int) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    for folder in TTF_CANDIDATES:
        if folder and (folder / name).exists():
            return ImageFont.truetype(str(folder / name), size=size)
    return ImageFont.load_default()


def draw_icon(size: int) -> Image.Image:
    """Render an anti-aliased extension icon with JetBrains-style geometric mark."""
    scale = 4
    s = size * scale
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    pad = int(s * 0.06)
    radius = int(s * 0.22)
    draw.rounded_rectangle(
        [pad, pad, s - pad - 1, s - pad - 1],
        radius=radius,
        fill=CARD_DARK,
        outline=BORDER_SLATE,
        width=max(scale, int(s * 0.045)),
    )

    # Top-left accent dot / terminal status indicator for larger icons
    if size >= 32:
        dot_r = max(2, int(s * 0.045))
        dx = int(s * 0.23)
        dy = int(s * 0.23)
        draw.ellipse([dx - dot_r, dy - dot_r, dx + dot_r, dy + dot_r], fill=ACCENT)

    # Crisp geometric "=>" arrow ligature + signature JetBrains-style underscore
    stroke = max(scale * 2, int(s * 0.095))
    # Equals bars
    eq_x1 = int(s * 0.22)
    eq_x2 = int(s * 0.56)
    y_top = int(s * 0.40)
    y_bot = int(s * 0.54)
    draw.rounded_rectangle(
        [eq_x1, y_top - stroke // 2, eq_x2, y_top + stroke // 2],
        radius=stroke // 2,
        fill=INK_WHITE,
    )
    draw.rounded_rectangle(
        [eq_x1, y_bot - stroke // 2, eq_x2, y_bot + stroke // 2],
        radius=stroke // 2,
        fill=INK_WHITE,
    )

    # Arrowhead ">"
    tip_x = int(s * 0.78)
    tip_y = int(s * 0.47)
    wing_x = int(s * 0.55)
    wing_top = int(s * 0.29)
    wing_bot = int(s * 0.65)
    draw.line(
        [(wing_x, wing_top), (tip_x, tip_y), (wing_x, wing_bot)],
        fill=ACCENT,
        width=stroke,
        joint="curve",
    )
    # Round line caps manually for clean geometric joins
    cap_r = stroke // 2
    for px, py in [(wing_x, wing_top), (tip_x, tip_y), (wing_x, wing_bot)]:
        draw.ellipse([px - cap_r, py - cap_r, px + cap_r, py + cap_r], fill=ACCENT)

    # Signature lower prompt bar "_"
    bar_y = int(s * 0.76)
    draw.rounded_rectangle(
        [int(s * 0.22), bar_y - stroke // 2, int(s * 0.56), bar_y + stroke // 2],
        radius=stroke // 2,
        fill=INK_WHITE,
    )

    return img.resize((size, size), Image.Resampling.LANCZOS)


def draw_promo_small() -> Image.Image:
    """Create 440x280 Chrome Web Store small promotional tile (24-bit RGB)."""
    w, h = 440, 280
    img = Image.new("RGB", (w, h), BG_DARK[:3])
    draw = ImageDraw.Draw(img)

    # Subtle grid accents
    for x in range(0, w, 28):
        draw.line([(x, 0), (x, h)], fill=(20, 26, 40), width=1)
    for y in range(0, h, 28):
        draw.line([(0, y), (w, y)], fill=(20, 26, 40), width=1)

    # Badge card
    draw.rounded_rectangle([24, 24, w - 24, h - 24], radius=16, fill=(17, 22, 34), outline=(42, 54, 79), width=2)

    icon = draw_icon(48).convert("RGBA")
    img.paste(icon, (44, 44), icon)

    font_title = load_font("JetBrainsMono-Bold.ttf", 22)
    font_sub = load_font("JetBrainsMono-Regular.ttf", 12)
    font_code = load_font("JetBrainsMono-Medium.ttf", 14)

    draw.text((106, 46), "JetBrains Mono", font=font_title, fill=INK_WHITE[:3])
    draw.text((106, 74), "for Google Chrome · MV3", font=font_sub, fill=ACCENT[:3])

    # Code specimen pill
    draw.rounded_rectangle([44, 114, w - 44, 212], radius=10, fill=(8, 11, 16), outline=(30, 41, 59), width=1)
    draw.text((58, 128), "const mono = (code) =>", font=font_code, fill=SKY[:3])
    draw.text((58, 152), "  code !== 0 && code >= 10;", font=font_code, fill=INK_WHITE[:3])
    draw.text((58, 178), "// -> => === !== 0O 1lI", font=font_code, fill=AMBER[:3])

    draw.text((44, 226), "Offline WOFF2 · Ligatures · Per-Site Rules", font=font_sub, fill=INK_MUTED[:3])
    return img


def draw_promo_marquee() -> Image.Image:
    """Create 1400x560 Chrome Web Store marquee promotional tile (24-bit RGB)."""
    w, h = 1400, 560
    img = Image.new("RGB", (w, h), BG_DARK[:3])
    draw = ImageDraw.Draw(img)

    for x in range(0, w, 40):
        draw.line([(x, 0), (x, h)], fill=(19, 25, 38), width=1)
    for y in range(0, h, 40):
        draw.line([(0, y), (w, y)], fill=(19, 25, 38), width=1)

    icon = draw_icon(96).convert("RGBA")
    img.paste(icon, (88, 92), icon)

    font_h1 = load_font("JetBrainsMono-Bold.ttf", 48)
    font_sub = load_font("JetBrainsMono-Regular.ttf", 22)
    font_pill = load_font("JetBrainsMono-Medium.ttf", 17)
    font_code = load_font("JetBrainsMono-Medium.ttf", 22)
    font_cm = load_font("JetBrainsMono-Italic.ttf", 20)

    draw.text((206, 94), "JetBrains Mono", font=font_h1, fill=INK_WHITE[:3])
    draw.text((208, 154), "for Google Chrome", font=font_sub, fill=ACCENT[:3])
    draw.text(
        (88, 224),
        "Upgrade every monospace block, code snippet,\nand online editor on the web to JetBrains Mono.",
        font=font_sub,
        fill=INK_MUTED[:3],
        spacing=10,
    )

    pills = ["Manifest V3", "Zero Network Calls", "Coding Ligatures", "Shadow DOM Ready"]
    px = 88
    py = 336
    max_left_x = 690
    for label in pills:
        bbox = draw.textbbox((0, 0), label, font=font_pill)
        pw = bbox[2] - bbox[0] + 28
        if px + pw > max_left_x:
            px = 88
            py += 50
        draw.rounded_rectangle([px, py, px + pw, py + 38], radius=19, fill=(23, 30, 46), outline=(50, 64, 90), width=1)
        draw.text((px + 14, py + 8), label, font=font_pill, fill=INK_WHITE[:3])
        px += pw + 12

    # Right showcase code card
    card = [740, 82, 1312, 478]
    draw.rounded_rectangle(card, radius=18, fill=(11, 15, 24), outline=(50, 64, 90), width=2)
    draw.ellipse([770, 108, 784, 122], fill=(248, 113, 113))
    draw.ellipse([794, 108, 808, 122], fill=(251, 191, 36))
    draw.ellipse([818, 108, 832, 122], fill=EMERALD[:3])
    draw.text((854, 104), "jetbrains-mono.css", font=font_pill, fill=INK_MUTED[:3])
    draw.line([(740, 142), (1312, 142)], fill=(34, 43, 61), width=1)

    lines = [
        ("// Crisp developer typography everywhere", font_cm, (100, 116, 139)),
        ("const applyFont = (el) => {", font_code, SKY[:3]),
        ("  if (el !== null && el >= 0) {", font_code, INK_WHITE[:3]),
        ('    return "JetBrains Mono";', font_code, (167, 243, 208)),
        ("  }", font_code, INK_WHITE[:3]),
        ("};", font_code, SKY[:3]),
        ("", font_code, INK_WHITE[:3]),
        ("/* ->  =>  ===  !==  <=  >=  0O  1lI */", font_code, ACCENT[:3]),
    ]
    ly = 166
    for text, fnt, col in lines:
        draw.text((772, ly), text, font=fnt, fill=col)
        ly += 36

    return img


def frame_popup_screenshot() -> None:
    """Frame raw popup capture on a 1280x800 Chrome Web Store canvas."""
    shots_dir = STORE_DIR / "screenshots"
    raw_path = shots_dir / "03-popup-controls-raw.png"
    out_path = shots_dir / "03-popup-controls.png"
    if not raw_path.exists():
        return

    canvas = Image.new("RGB", (1280, 800), BG_DARK[:3])
    draw = ImageDraw.Draw(canvas)
    for x in range(0, 1280, 40):
        draw.line([(x, 0), (x, 800)], fill=(19, 25, 38), width=1)
    for y in range(0, 800, 40):
        draw.line([(0, y), (1280, y)], fill=(19, 25, 38), width=1)

    font_h1 = load_font("JetBrainsMono-Bold.ttf", 38)
    font_sub = load_font("JetBrainsMono-Regular.ttf", 19)
    draw.text((92, 220), "Instant Popup Controls", font=font_h1, fill=INK_WHITE[:3])
    draw.text(
        (92, 286),
        "• Pause or resume any domain in one click\n"
        "• Toggle coding ligatures & slashed zero live\n"
        "• Tune base weight with real-time specimen",
        font=font_sub,
        fill=INK_MUTED[:3],
        spacing=16,
    )

    popup = Image.open(raw_path).convert("RGB")
    target_h = 660
    target_w = int(popup.width * (target_h / popup.height))
    popup_resized = popup.resize((target_w, target_h), Image.Resampling.LANCZOS)

    px = 1280 - target_w - 110
    py = (800 - target_h) // 2
    draw.rounded_rectangle(
        [px - 2, py - 2, px + target_w + 2, py + target_h + 2],
        radius=12,
        outline=(60, 76, 108),
        width=2,
    )
    canvas.paste(popup_resized, (px, py))
    canvas.save(out_path, format="PNG")
    raw_path.unlink(missing_ok=True)


def main() -> None:
    ICONS_DIR.mkdir(parents=True, exist_ok=True)
    STORE_DIR.mkdir(parents=True, exist_ok=True)

    for size in (16, 32, 48, 128):
        icon = draw_icon(size)
        icon.save(ICONS_DIR / f"icon-{size}.png", format="PNG")

    draw_promo_small().save(STORE_DIR / "promo-small-440x280.png", format="PNG")
    draw_promo_marquee().save(STORE_DIR / "promo-marquee-1400x560.png", format="PNG")
    frame_popup_screenshot()
    print("Generated icons and Chrome Web Store promotional tiles.")


if __name__ == "__main__":
    main()
