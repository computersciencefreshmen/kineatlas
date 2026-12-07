"""Generate static 1200x630 Open Graph sharing images for AnatoFlow (EN & ZH)."""

from __future__ import annotations

import math
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

WIDTH = 1200
HEIGHT = 630

BG = "#F8F7F6"
SURFACE = "#FFFFFF"
BORDER = "#E7E1DD"
INK = "#211D1B"
INK_SEC = "#5E5853"
INK_MUTED = "#8E8781"
CRIMSON = "#BB4D4D"
CRIMSON_SOFT = "#F9ECEC"
ORIGIN_BLUE = "#2E66B8"
INSERTION_GREEN = "#2E8B57"
OCHRE = "#C99A49"
GRID_DOT = "#DDD6D0"

ROOT = Path(__file__).resolve().parent.parent
PUBLIC_DIR = ROOT / "public"

CJK_BOLD_CANDIDATES = [
    r"C:\Windows\Fonts\msyhbd.ttc",
    r"C:\Windows\Fonts\msyh.ttc",
    r"C:\Windows\Fonts\simhei.ttf",
    "/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc",
    "/usr/share/fonts/truetype/noto/NotoSansCJK-Bold.ttc",
    "/System/Library/Fonts/PingFang.ttc",
    "/System/Library/Fonts/STHeiti Medium.ttc",
]

CJK_REGULAR_CANDIDATES = [
    r"C:\Windows\Fonts\msyh.ttc",
    r"C:\Windows\Fonts\msyhbd.ttc",
    "/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc",
    "/usr/share/fonts/truetype/noto/NotoSansCJK-Regular.ttc",
    "/System/Library/Fonts/PingFang.ttc",
]

LATIN_BOLD_CANDIDATES = [
    r"C:\Windows\Fonts\arialbd.ttf",
    r"C:\Windows\Fonts\segoeui.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
    "/System/Library/Fonts/Helvetica.ttc",
]

MONO_CANDIDATES = [
    r"C:\Windows\Fonts\consolab.ttf",
    r"C:\Windows\Fonts\consola.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf",
    "/System/Library/Fonts/Menlo.ttc",
]


def load_font(candidates: list[str], size: int) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    for p in candidates:
        if Path(p).exists():
            try:
                return ImageFont.truetype(p, size=size)
            except OSError:
                continue
    return ImageFont.load_default()


def wrap_text(draw: ImageDraw.ImageDraw, text: str, font: ImageFont.ImageFont, max_width: int) -> list[str]:
    words = list(text) if any("\u4e00" <= ch <= "\u9fff" for ch in text) else text.split(" ")
    is_cjk = any("\u4e00" <= ch <= "\u9fff" for ch in text)
    lines: list[str] = []
    current = ""
    for token in words:
        candidate = f"{current}{token}" if is_cjk else (f"{current} {token}".strip())
        bbox = draw.textbbox((0, 0), candidate, font=font)
        if bbox[2] - bbox[0] <= max_width or not current:
            current = candidate
        else:
            lines.append(current)
            current = token
    if current:
        lines.append(current)
    return lines


def draw_anatomical_diagram(draw: ImageDraw.ImageDraw, x0: int, y0: int, w: int, h: int, lang: str) -> None:
    # Card frame
    draw.rounded_rectangle([x0, y0, x0 + w, y0 + h], radius=24, fill=SURFACE, outline=BORDER, width=2)

    # Blueprint dot grid inside card
    for gx in range(x0 + 24, x0 + w - 16, 22):
        for gy in range(y0 + 24, y0 + h - 16, 22):
            draw.ellipse([gx - 1, gy - 1, gx + 1, gy + 1], fill=GRID_DOT)

    # Bone / lever diagram (humerus + flexing forearm + biceps belly + vectors)
    cx = x0 + int(w * 0.36)
    cy_top = y0 + 96
    cy_elbow = y0 + 305
    angle_rad = math.radians(-38)
    forearm_len = 165
    hx = cx + int(forearm_len * math.cos(angle_rad))
    hy = cy_elbow + int(forearm_len * math.sin(angle_rad))

    # Reference ghost arc (onion skin)
    draw.arc(
        [cx - 145, cy_elbow - 145, cx + 145, cy_elbow + 145],
        start=-55,
        end=25,
        fill="#E0D8D2",
        width=4,
    )

    # Humerus bone shaft
    draw.line([(cx, cy_top), (cx, cy_elbow)], fill="#D7CFC8", width=18)
    draw.line([(cx, cy_top), (cx, cy_elbow)], fill=INK, width=3)
    # Radius/ulna lever
    draw.line([(cx, cy_elbow), (hx, hy)], fill="#D7CFC8", width=14)
    draw.line([(cx, cy_elbow), (hx, hy)], fill=INK, width=3)

    # Joint fulcrums
    draw.ellipse([cx - 12, cy_top - 12, cx + 12, cy_top + 12], fill=SURFACE, outline=INK, width=3)
    draw.ellipse([cx - 13, cy_elbow - 13, cx + 13, cy_elbow + 13], fill=SURFACE, outline=INK, width=4)

    # Fusiform muscle belly polygon (biceps / tendon vector)
    origin_pt = (cx + 16, cy_top + 14)
    ins_pt = (cx + 56, cy_elbow - 42)
    belly_pts = [
        origin_pt,
        (cx + 42, cy_top + 52),
        (cx + 68, cy_top + 108),
        (cx + 64, cy_top + 158),
        ins_pt,
        (cx + 28, cy_top + 152),
        (cx + 22, cy_top + 104),
        (cx + 18, cy_top + 54),
    ]
    draw.polygon(belly_pts, fill="#E8B7B7", outline=CRIMSON)
    # Tendon cords
    draw.line([(cx + 16, cy_top + 14), (cx + 30, cy_top + 48)], fill=OCHRE, width=5)
    draw.line([ins_pt, (cx + 48, cy_elbow - 24)], fill=OCHRE, width=5)

    # Striation lines inside muscle
    for offset in (-8, 0, 8):
        draw.line(
            [
                (cx + 32 + offset, cy_top + 58),
                (cx + 46 + offset, cy_top + 106),
                (cx + 44 + offset, cy_top + 150),
            ],
            fill=CRIMSON,
            width=2,
        )

    # Force vector arrow (crimson)
    arrow_start = (cx + 46, cy_top + 164)
    arrow_end = (cx + 34, cy_top + 86)
    draw.line([arrow_start, arrow_end], fill=CRIMSON, width=4)
    draw.polygon(
        [
            arrow_end,
            (arrow_end[0] - 8, arrow_end[1] + 13),
            (arrow_end[0] + 9, arrow_end[1] + 11),
        ],
        fill=CRIMSON,
    )

    # Origin (blue) and Insertion (green) anchor dots
    draw.ellipse([origin_pt[0] - 8, origin_pt[1] - 8, origin_pt[0] + 8, origin_pt[1] + 8], fill=ORIGIN_BLUE, outline=SURFACE, width=2)
    draw.ellipse([ins_pt[0] - 8, ins_pt[1] - 8, ins_pt[0] + 8, ins_pt[1] + 8], fill=INSERTION_GREEN, outline=SURFACE, width=2)

    # Legend pills inside card bottom
    legend_font = load_font(CJK_BOLD_CANDIDATES if lang == "zh" else LATIN_BOLD_CANDIDATES, 14)
    pills = [
        (ORIGIN_BLUE, "起点 Origin" if lang == "zh" else "Origin"),
        (INSERTION_GREEN, "止点 Insertion" if lang == "zh" else "Insertion"),
        (CRIMSON, "力线 Vector" if lang == "zh" else "Force Vector"),
    ]
    px = x0 + 24
    py = y0 + h - 48
    for color, label in pills:
        draw.ellipse([px, py + 4, px + 10, py + 14], fill=color)
        draw.text((px + 16, py), label, fill=INK_SEC, font=legend_font)
        bbox = draw.textbbox((0, 0), label, font=legend_font)
        px += (bbox[2] - bbox[0]) + 32

    # Telemetry pill top-right inside card
    mono_font = load_font(MONO_CANDIDATES, 14)
    badge_text = "60 FPS · SVG KINEMATICS"
    tb = draw.textbbox((0, 0), badge_text, font=mono_font)
    bw = tb[2] - tb[0] + 24
    bx = x0 + w - bw - 20
    by = y0 + 20
    draw.rounded_rectangle([bx, by, bx + bw, by + 30], radius=15, fill=CRIMSON_SOFT, outline="#E5B9B9", width=1)
    draw.text((bx + 12, by + 6), badge_text, fill=CRIMSON, font=mono_font)


def render_og(lang: str, out_path: Path) -> None:
    img = Image.new("RGB", (WIDTH, HEIGHT), BG)
    draw = ImageDraw.Draw(img)

    # Top accent bar
    draw.rectangle([0, 0, WIDTH, 8], fill=CRIMSON)

    # Subtle outer frame border
    draw.rounded_rectangle([28, 28, WIDTH - 28, HEIGHT - 28], radius=28, outline=BORDER, width=2)

    # Left column typography
    left_x = 74
    max_text_w = 610

    brand_font = load_font(CJK_BOLD_CANDIDATES if lang == "zh" else LATIN_BOLD_CANDIDATES, 26)
    mono_font = load_font(MONO_CANDIDATES, 16)
    title_font = load_font(CJK_BOLD_CANDIDATES if lang == "zh" else LATIN_BOLD_CANDIDATES, 44 if lang == "zh" else 42)
    sub_font = load_font(CJK_REGULAR_CANDIDATES if lang == "zh" else LATIN_BOLD_CANDIDATES, 20 if lang == "zh" else 20)
    pill_font = load_font(CJK_BOLD_CANDIDATES if lang == "zh" else LATIN_BOLD_CANDIDATES, 14)

    # Brand mark + name
    draw.ellipse([left_x, 78, left_x + 26, 104], fill=CRIMSON)
    draw.ellipse([left_x + 7, 85, left_x + 19, 97], fill=SURFACE)
    draw.text((left_x + 38, 76), "AnatoFlow · 肌动流" if lang == "zh" else "AnatoFlow", fill=INK, font=brand_font)

    # Domain badge pill
    domain_txt = "anatoflow.com"
    db = draw.textbbox((0, 0), domain_txt, font=mono_font)
    dw = db[2] - db[0] + 28
    draw.rounded_rectangle([left_x, 128, left_x + dw, 162], radius=17, fill=SURFACE, outline=BORDER, width=2)
    draw.text((left_x + 14, 136), domain_txt, fill=CRIMSON, font=mono_font)

    # Main Title
    if lang == "zh":
        title = "实时人体解剖与生物力学图谱"
        subtitle = "16 组实时参数化肌群与关节模型 · 15 章图谱\n60 FPS 运动学推演 · 16 份训练与康复现场卡"
        tags = ["16 组动态模型", "起点 → 止点 → 肌力矢量", "1 分钟康复筛查"]
    else:
        title = "Living Human Anatomy & Tissue Motion Atlas"
        subtitle = "16 Live Parametric Rigs · 15 Chapters · 60 FPS Kinematics"
        tags = ["16 Live Rigs", "Origin → Insertion → Vector", "1-Min Rehab Screens"]

    title_lines = wrap_text(draw, title, title_font, max_text_w)
    ty = 192
    for line in title_lines:
        draw.text((left_x, ty), line, fill=INK, font=title_font)
        ty += 58 if lang == "zh" else 54

    # Subtitle
    sub_lines: list[str] = []
    for raw_line in subtitle.split("\n"):
        sub_lines.extend(wrap_text(draw, raw_line, sub_font, max_text_w))
    sy = ty + 18
    for line in sub_lines:
        draw.text((left_x, sy), line, fill=INK_SEC, font=sub_font)
        sy += 34

    # Feature tags along bottom-left (strictly within left_x..692)
    px = left_x
    py = 516
    for tag in tags:
        tb = draw.textbbox((0, 0), tag, font=pill_font)
        tw = tb[2] - tb[0] + 24
        if px + tw > 696:
            break
        draw.rounded_rectangle([px, py, px + tw, py + 36], radius=18, fill=SURFACE, outline=BORDER, width=1)
        draw.text((px + 12, py + 9), tag, fill=INK_SEC, font=pill_font)
        px += tw + 10

    # Right column vector anatomical diagram card
    draw_anatomical_diagram(draw, 720, 74, 420, 482, lang)

    out_path.parent.mkdir(parents=True, exist_ok=True)
    img.save(out_path, format="PNG", optimize=True)


def main() -> None:
    render_og("en", PUBLIC_DIR / "og-default.png")
    render_og("zh", PUBLIC_DIR / "og-zh.png")
    print("Generated public/og-default.png and public/og-zh.png (1200x630)")


if __name__ == "__main__":
    main()
