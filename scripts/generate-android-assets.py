#!/usr/bin/env python3
"""
Generates production Android mipmap icons, splash screens, and Google Play Console
graphics (512x512 store icon & 1024x500 feature graphic) from AnatoFlow's brand icons.
"""

from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
RES_DIR = ROOT / "android" / "app" / "src" / "main" / "res"
STORE_DIR = ROOT / "store-assets" / "google-play"

ICON_SRC = ROOT / "public" / "icons" / "icon-512.png"
MASKABLE_SRC = ROOT / "public" / "icons" / "icon-maskable-512.png"

BG_WARM_STONE = (250, 248, 245, 255)  # #FAF8F5
INK_DARK = (33, 29, 27, 255)          # #211D1B
INK_MUTED = (94, 88, 83, 255)         # #5E5853
CRIMSON = (187, 77, 77, 255)          # #BB4D4D
BLUE_ORIGIN = (46, 102, 184, 255)     # #2E66B8
GREEN_INSERT = (46, 139, 87, 255)     # #2E8B57
BORDER_HAIR = (231, 225, 221, 255)    # #E7E1DD

MIPMAP_SIZES = {
    "mipmap-mdpi": (48, 108),
    "mipmap-hdpi": (72, 162),
    "mipmap-xhdpi": (96, 216),
    "mipmap-xxhdpi": (144, 324),
    "mipmap-xxxhdpi": (192, 432),
}

SPLASH_SPECS = {
    "drawable/splash.png": (1280, 1920),
    "drawable-port-mdpi/splash.png": (320, 480),
    "drawable-port-hdpi/splash.png": (480, 800),
    "drawable-port-xhdpi/splash.png": (720, 1280),
    "drawable-port-xxhdpi/splash.png": (1080, 1920),
    "drawable-port-xxxhdpi/splash.png": (1440, 2560),
    "drawable-land-mdpi/splash.png": (480, 320),
    "drawable-land-hdpi/splash.png": (800, 480),
    "drawable-land-xhdpi/splash.png": (1280, 720),
    "drawable-land-xxhdpi/splash.png": (1920, 1080),
    "drawable-land-xxxhdpi/splash.png": (2560, 1440),
}


def load_font(size: int, bold: bool = False):
    candidates = [
        "C:/Windows/Fonts/msyhbd.ttc" if bold else "C:/Windows/Fonts/msyh.ttc",
        "C:/Windows/Fonts/segoeuib.ttf" if bold else "C:/Windows/Fonts/segoeui.ttf",
        "C:/Windows/Fonts/arialbd.ttf" if bold else "C:/Windows/Fonts/arial.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
        if bold
        else "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    ]
    for path in candidates:
        if Path(path).exists():
            try:
                return ImageFont.truetype(path, size=size)
            except OSError:
                continue
    return ImageFont.load_default()


def make_round_icon(src: Image.Image, size: int) -> Image.Image:
    resized = src.resize((size, size), Image.Resampling.LANCZOS).convert("RGBA")
    mask = Image.new("L", (size, size), 0)
    draw = ImageDraw.Draw(mask)
    draw.ellipse((0, 0, size - 1, size - 1), fill=255)
    out = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    out.paste(resized, (0, 0), mask)
    return out


def make_splash(icon: Image.Image, width: int, height: int) -> Image.Image:
    canvas = Image.new("RGBA", (width, height), BG_WARM_STONE)
    draw = ImageDraw.Draw(canvas)

    # Subtle architectural blueprint grid
    step = max(24, min(width, height) // 18)
    for x in range(step // 2, width, step):
        for y in range(step // 2, height, step):
            draw.ellipse((x - 1, y - 1, x + 1, y + 1), fill=(33, 29, 27, 18))

    logo_size = max(96, int(min(width, height) * 0.22))
    logo = icon.resize((logo_size, logo_size), Image.Resampling.LANCZOS)
    lx = (width - logo_size) // 2
    ly = (height - logo_size) // 2 - int(logo_size * 0.14)
    canvas.paste(logo, (lx, ly), logo)

    # Crimson & ink accent wordmark bar below splash logo
    title_font = load_font(max(20, int(min(width, height) * 0.048)), bold=True)
    sub_font = load_font(max(12, int(min(width, height) * 0.022)), bold=False)

    brand_text = "AnatoFlow"
    bbox = draw.textbbox((0, 0), brand_text, font=title_font)
    tw = bbox[2] - bbox[0]
    tx = (width - tw) // 2
    ty = ly + logo_size + max(14, int(logo_size * 0.18))
    draw.text((tx, ty), brand_text, fill=INK_DARK, font=title_font)

    sub_text = "60 FPS LIVING ANATOMY & BIOMECHANICS"
    sbbox = draw.textbbox((0, 0), sub_text, font=sub_font)
    sw = sbbox[2] - sbbox[0]
    sx = (width - sw) // 2
    sy = ty + (bbox[3] - bbox[1]) + max(8, int(logo_size * 0.08))
    draw.text((sx, sy), sub_text, fill=CRIMSON, font=sub_font)

    return canvas.convert("RGB")


def make_feature_graphic(icon: Image.Image) -> Image.Image:
    width, height = 1024, 500
    canvas = Image.new("RGBA", (width, height), BG_WARM_STONE)
    draw = ImageDraw.Draw(canvas)

    # Blueprint dots across warm stone background
    for x in range(24, width, 32):
        for y in range(24, height, 32):
            draw.ellipse((x - 1, y - 1, x + 1, y + 1), fill=(33, 29, 27, 22))

    # Editorial frame border & subtle biomechanics vector curve on the right
    draw.rounded_rectangle(
        (28, 28, width - 28, height - 28),
        radius=28,
        outline=BORDER_HAIR,
        width=2,
    )

    # Biomechanical schematic arc illustration on right card
    card_rect = (636, 72, 956, 428)
    draw.rounded_rectangle(card_rect, radius=24, fill=(255, 255, 255, 255), outline=BORDER_HAIR, width=2)
    draw.arc((686, 118, 906, 338), start=195, end=355, fill=(231, 225, 221, 255), width=4)
    draw.line((704, 342, 892, 166), fill=INK_DARK, width=8)
    draw.line((724, 178, 868, 304), fill=CRIMSON, width=10)
    draw.ellipse((712, 166, 736, 190), fill=BLUE_ORIGIN)
    draw.ellipse((856, 292, 880, 316), fill=GREEN_INSERT)
    draw.ellipse((786, 244, 810, 268), fill=(255, 255, 255, 255), outline=INK_DARK, width=4)

    pill_font = load_font(17, bold=True)
    title_font = load_font(56, bold=True)
    sub_font = load_font(23, bold=False)
    metric_font = load_font(18, bold=True)

    # Brand icon + dynamically sized pill
    icon_small = icon.resize((68, 68), Image.Resampling.LANCZOS)
    canvas.paste(icon_small, (72, 76), icon_small)
    pill_text = "60 FPS LIVING ANATOMY ATLAS"
    pill_bbox = draw.textbbox((0, 0), pill_text, font=pill_font)
    pw = pill_bbox[2] - pill_bbox[0]
    ph = pill_bbox[3] - pill_bbox[1]
    pill_x0, pill_y0 = 156, 91
    pill_x1, pill_y1 = pill_x0 + pw + 36, pill_y0 + ph + 20
    draw.rounded_rectangle((pill_x0, pill_y0, pill_x1, pill_y1), radius=20, fill=(249, 236, 236, 255), outline=(187, 77, 77, 80), width=1)
    draw.text((pill_x0 + 18, pill_y0 + 9), pill_text, fill=CRIMSON, font=pill_font)

    # Main headline
    draw.text((72, 172), "AnatoFlow", fill=INK_DARK, font=title_font)
    draw.text((72, 248), "See How Muscles Pull, Lengthen & Stabilize.", fill=CRIMSON, font=load_font(22, bold=True))
    draw.text((72, 294), "16 Parametric Rigs  ·  50-Question Exam Bank", fill=INK_MUTED, font=sub_font)
    draw.text((72, 332), "6 Dissection Layers  ·  16 Rehab Field Cards", fill=INK_MUTED, font=sub_font)

    # Color key pills on right schematic card
    draw.text((674, 376), "Origin -> Force -> Insertion", fill=INK_MUTED, font=metric_font)

    return canvas.convert("RGB")


def main():
    icon_base = Image.open(ICON_SRC).convert("RGBA")
    maskable_base = Image.open(MASKABLE_SRC).convert("RGBA")

    if RES_DIR.exists():
        for folder, (legacy_px, fg_px) in MIPMAP_SIZES.items():
            out_dir = RES_DIR / folder
            out_dir.mkdir(parents=True, exist_ok=True)
            icon_base.resize((legacy_px, legacy_px), Image.Resampling.LANCZOS).save(
                out_dir / "ic_launcher.png"
            )
            make_round_icon(icon_base, legacy_px).save(
                out_dir / "ic_launcher_round.png"
            )
            maskable_base.resize((fg_px, fg_px), Image.Resampling.LANCZOS).save(
                out_dir / "ic_launcher_foreground.png"
            )

        for rel_path, (w, h) in SPLASH_SPECS.items():
            target = RES_DIR / rel_path
            target.parent.mkdir(parents=True, exist_ok=True)
            make_splash(icon_base, w, h).save(target, format="PNG")

    STORE_DIR.mkdir(parents=True, exist_ok=True)
    icon_base.resize((512, 512), Image.Resampling.LANCZOS).save(
        STORE_DIR / "icon-512x512.png", format="PNG"
    )
    make_feature_graphic(icon_base).save(
        STORE_DIR / "feature-graphic-1024x500.png", format="PNG"
    )
    print("Generated Android mipmaps, splash screens, and Google Play store graphics.")


if __name__ == "__main__":
    main()
