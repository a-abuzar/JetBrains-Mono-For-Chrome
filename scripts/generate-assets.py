"""Generate consistent extension icons and Chrome Web Store promo assets."""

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

# JetBrains New UI / Neutral Graphite + Azure Blue palette
BG_CANVAS = (18, 19, 22, 255)       # #121316
SURFACE = (26, 28, 34, 255)         # #1A1C22
WELL_DARK = (13, 14, 18, 255)       # #0D0E12
BORDER = (42, 46, 56, 255)          # #2A2E38
BORDER_SUBTLE = (33, 36, 44, 255)   # #21242C
INK_WHITE = (243, 244, 246, 255)    # #F3F4F6
INK_MUTED = (156, 163, 175, 255)    # #9CA3AF
INK_DIM = (107, 114, 128, 255)      # #6B7280
ACCENT = (76, 139, 245, 255)        # #4C8BF5
SYNTAX_KW = (192, 132, 252, 255)    # #C084FC
SYNTAX_FN = (125, 211, 252, 255)    # #7DD3FC
SYNTAX_STR = (134, 239, 172, 255)   # #86EFAC
SYNTAX_CM = (113, 113, 122, 255)    # #71717A


def load_font(name: str, size: int) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    for folder in TTF_CANDIDATES:
        if folder and (folder / name).exists():
            return ImageFont.truetype(str(folder / name), size=size)
    return ImageFont.load_default()


def draw_icon(size: int) -> Image.Image:
    """Render a minimal, crisp '>_ ' squircle icon matching the inline SVG mark."""
    scale = 8 if size <= 32 else 4
    s = size * scale
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    pad = int(s * 0.04) if size <= 32 else int(s * 0.05)
    radius = int(s * 0.22)
    border_w = max(scale, int(s * 0.04))

    draw.rounded_rectangle(
        [pad, pad, s - pad - 1, s - pad - 1],
        radius=radius,
        fill=SURFACE,
        outline=BORDER,
        width=border_w,
    )

    # Thickened slightly at small sizes so 16x16 stays razor sharp
    stroke = int(s * (0.12 if size <= 32 else 0.105))
    cap_r = stroke // 2

    # Crisp ">" prompt chevron (white)
    x_left = int(s * 0.23)
    x_tip = int(s * 0.50)
    y_top = int(s * 0.29)
    y_mid = int(s * 0.48)
    y_bot = int(s * 0.67)

    draw.line([(x_left, y_top), (x_tip, y_mid), (x_left, y_bot)], fill=INK_WHITE, width=stroke)
    for px, py in [(x_left, y_top), (x_tip, y_mid), (x_left, y_bot)]:
        draw.ellipse([px - cap_r, py - cap_r, px + cap_r, py + cap_r], fill=INK_WHITE)

    # Crisp "_" cursor bar (accent blue)
    bar_x1 = int(s * 0.52)
    bar_x2 = int(s * 0.78)
    bar_y = int(s * 0.67)
    draw.rounded_rectangle(
        [bar_x1, bar_y - cap_r, bar_x2, bar_y + cap_r],
        radius=cap_r,
        fill=ACCENT,
    )

    return img.resize((size, size), Image.Resampling.LANCZOS)


def draw_promo_small() -> Image.Image:
    """Create 440x280 Chrome Web Store small promotional tile (24-bit RGB)."""
    w, h = 440, 280
    img = Image.new("RGB", (w, h), BG_CANVAS[:3])
    draw = ImageDraw.Draw(img)

    draw.rounded_rectangle(
        [20, 20, w - 20, h - 20],
        radius=14,
        fill=SURFACE[:3],
        outline=BORDER[:3],
        width=1,
    )

    icon = draw_icon(44).convert("RGBA")
    img.paste(icon, (40, 40), icon)

    font_title = load_font("JetBrainsMono-Bold.ttf", 21)
    font_sub = load_font("JetBrainsMono-Regular.ttf", 12)
    font_code = load_font("JetBrainsMono-Medium.ttf", 13)

    draw.text((98, 42), "JetBrains Mono", font=font_title, fill=INK_WHITE[:3])
    draw.text((98, 69), "for Chrome", font=font_sub, fill=INK_MUTED[:3])

    draw.rounded_rectangle(
        [40, 108, w - 40, 206],
        radius=9,
        fill=WELL_DARK[:3],
        outline=BORDER_SUBTLE[:3],
        width=1,
    )
    draw.text((54, 123), "const mono = (code) =>", font=font_code, fill=SYNTAX_FN[:3])
    draw.text((54, 148), "  code !== 0 && code >= 10;", font=font_code, fill=INK_WHITE[:3])
    draw.text((54, 174), "// ->  =>  ===  !==  0O 1lI", font=font_code, fill=SYNTAX_CM[:3])

    draw.text((40, 224), "Offline WOFF2 · Ligatures · Per-Site Rules", font=font_sub, fill=INK_DIM[:3])
    return img


def draw_promo_marquee() -> Image.Image:
    """Create 1400x560 Chrome Web Store marquee promotional tile (24-bit RGB)."""
    w, h = 1400, 560
    img = Image.new("RGB", (w, h), BG_CANVAS[:3])
    draw = ImageDraw.Draw(img)

    icon = draw_icon(84).convert("RGBA")
    img.paste(icon, (88, 108), icon)

    font_h1 = load_font("JetBrainsMono-Bold.ttf", 46)
    font_sub = load_font("JetBrainsMono-Regular.ttf", 21)
    font_meta = load_font("JetBrainsMono-Medium.ttf", 16)
    font_code = load_font("JetBrainsMono-Medium.ttf", 21)
    font_cm = load_font("JetBrainsMono-Italic.ttf", 19)

    draw.text((192, 108), "JetBrains Mono", font=font_h1, fill=INK_WHITE[:3])
    draw.text((194, 166), "for Google Chrome", font=font_sub, fill=ACCENT[:3])
    draw.text(
        (88, 232),
        "Replace monospace and code fonts across\nwebsites and editors with JetBrains Mono.",
        font=font_sub,
        fill=INK_MUTED[:3],
        spacing=10,
    )

    highlights = [
        "All 16 offline WOFF2 weights",
        "Monaco, CodeMirror & Ace cursor calibration",
        "Coding ligatures & per-site rules",
    ]
    hy = 344
    for item in highlights:
        draw.ellipse([90, hy + 7, 98, hy + 15], fill=ACCENT[:3])
        draw.text((112, hy), item, font=font_meta, fill=INK_MUTED[:3])
        hy += 34

    # Clean right showcase code window
    card = [740, 86, 1312, 474]
    draw.rounded_rectangle(card, radius=14, fill=SURFACE[:3], outline=BORDER[:3], width=1)
    draw.line([(740, 136), (1312, 136)], fill=BORDER_SUBTLE[:3], width=1)
    draw.text((766, 102), "editor.ts — JetBrains Mono", font=font_meta, fill=INK_MUTED[:3])

    draw.rounded_rectangle([760, 152, 1292, 454], radius=10, fill=WELL_DARK[:3], outline=BORDER_SUBTLE[:3], width=1)

    lines = [
        ("// Crisp code typography across every site", font_cm, SYNTAX_CM[:3]),
        ("const applyFont = (node: Element) => {", font_code, SYNTAX_KW[:3]),
        ("  if (node !== null && count >= 1) {", font_code, INK_WHITE[:3]),
        ('    return "JetBrains Mono";', font_code, SYNTAX_STR[:3]),
        ("  }", font_code, INK_WHITE[:3]),
        ("};", font_code, SYNTAX_KW[:3]),
        ("/* ->  =>  ===  !==  <=  >=  0O 1lI */", font_code, SYNTAX_FN[:3]),
    ]
    ly = 174
    for text, fnt, col in lines:
        draw.text((782, ly), text, font=fnt, fill=col)
        ly += 38

    return img


def frame_popup_screenshot() -> None:
    """Frame raw popup capture on a 1280x800 Chrome Web Store canvas."""
    shots_dir = STORE_DIR / "screenshots"
    raw_path = shots_dir / "03-popup-controls-raw.png"
    out_path = shots_dir / "03-popup-controls.png"
    if not raw_path.exists():
        return

    canvas = Image.new("RGB", (1280, 800), BG_CANVAS[:3])
    draw = ImageDraw.Draw(canvas)

    icon = draw_icon(56).convert("RGBA")
    canvas.paste(icon, (96, 224), icon)

    font_h1 = load_font("JetBrainsMono-Bold.ttf", 34)
    font_sub = load_font("JetBrainsMono-Regular.ttf", 18)
    draw.text((96, 304), "Quick Popup Controls", font=font_h1, fill=INK_WHITE[:3])
    draw.text(
        (96, 366),
        "Pause or allow any domain in one click\n"
        "Toggle ligatures & slashed zero live\n"
        "Preview OpenType changes immediately",
        font=font_sub,
        fill=INK_MUTED[:3],
        spacing=16,
    )

    popup = Image.open(raw_path).convert("RGB")
    target_h = 640
    target_w = int(popup.width * (target_h / popup.height))
    popup_resized = popup.resize((target_w, target_h), Image.Resampling.LANCZOS)

    px = 1280 - target_w - 116
    py = (800 - target_h) // 2
    draw.rounded_rectangle(
        [px - 1, py - 1, px + target_w + 1, py + target_h + 1],
        radius=10,
        outline=BORDER[:3],
        width=1,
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
    print("Generated consistent icons and Chrome Web Store promotional tiles.")


if __name__ == "__main__":
    main()
