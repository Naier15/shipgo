#!/usr/bin/env python3
"""Сборка визитки SHIPGO (600×1050 px @ 300 DPI, 51×89 mm, вертикаль).

Макет: бархатный фон, жёлтые полосы слева и справа, QR над надписью, SHIPGO + слоган по центру,
логотип в QR на бархатной плашке со скруглением 20%, контакты столбиком внизу.
"""

from __future__ import annotations

import base64
import shutil
from dataclasses import dataclass
from io import BytesIO
from pathlib import Path
from xml.sax.saxutils import escape

import qrcode
from PIL import Image, ImageChops, ImageColor, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent
REPO = ROOT.parent
LOGO_PATH = REPO / "front/public/logo/ShipGo2.png"
OUT_DIR = ROOT / "output"
OUTPUT_NAME = "shipgo-card-02-minimal-white.png"
OUTPUT_SVG = "shipgo_card.svg"

W, H = 600, 1050
DPI = (300, 300)

NAME = "SHIPGO"
TAGLINE = "Обслуживание и ремонт судов"
EMAIL = "info@shipgo.ru"
PHONE = "+7 (914) 716-61-83"
PHONE_ALT = "+7 (914) 662-90-08"
PERSON = "Роман"
PERSON_ALT = "Алексей"
WEB = "shipgo.ru"
QR_URL = "https://shipgo.ru"

YELLOW = (255, 212, 0)
WHITE = (255, 255, 255)
VELVET_HI = (24, 22, 28)
VELVET_LO = (4, 3, 6)
VELVET_QR_BG = (7, 6, 9)
TAGLINE_VELVET = (190, 188, 195)
LOGO_PLATE_CORNER_FRAC = 0.2
LOGO_PLATE_BORDER_WIDTH = 2
LOGO_PLATE_BORDER_COLOR = WHITE
CONTENT_SCALE = 0.9
QR_SIZE_SCALE = 1.0
# Стиль модулей QR: square | rounded | dots | soft
QR_STYLE = "square"
QR_COMPARE_STYLES = ("rounded", "dots", "soft")

# Шрифты: avenir | futura | helvetica | helvetica_classic | arial | arial_narrow | condensed | …
FONT_PRESET = "futura"
NAME_TAG_GAP = 12
FONT_COMPARE_VARIANTS = (
    "helvetica",
    "helvetica_classic",
    "arial",
    "arial_narrow",
    "condensed",
)

@dataclass(frozen=True)
class Typeface:
    path: str
    index: int = 0


@dataclass(frozen=True)
class FontFaces:
    title: Typeface
    tagline: Typeface
    contact: Typeface


def open_font(face: Typeface, size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(face.path, size, index=face.index)


def font_family_css(font: ImageFont.FreeTypeFont) -> str:
    family = font.getname()[0]
    if family in {"Charter", "Georgia", "Times New Roman", "Baskerville"}:
        return f'"{family}", "Georgia", serif'
    return f'"{family}", "Helvetica Neue", "Arial", sans-serif'


def _first_existing(*paths: str) -> str | None:
    return next((p for p in paths if Path(p).exists()), None)


def resolve_font_faces(preset: str = FONT_PRESET) -> FontFaces:
    """Набор гарнитур для заголовка, слогана и контактов (+ резерв на Linux)."""
    local = ROOT / "fonts"
    custom_title = _first_existing(str(local / "Title-Bold.ttf"), str(local / "ShipgoTitle.ttf"))
    custom_body = _first_existing(str(local / "Body-Regular.ttf"), str(local / "ShipgoText.ttf"))
    if custom_title and custom_body:
        body = Typeface(custom_body, 0)
        return FontFaces(Typeface(custom_title, 0), body, body)

    avenir = "/System/Library/Fonts/Avenir Next.ttc"
    avenir_cond = "/System/Library/Fonts/Avenir Next Condensed.ttc"
    helvetica = "/System/Library/Fonts/HelveticaNeue.ttc"
    helvetica_classic = "/System/Library/Fonts/Helvetica.ttc"
    gill = "/System/Library/Fonts/Supplemental/GillSans.ttc"
    futura = "/System/Library/Fonts/Supplemental/Futura.ttc"
    charter = "/System/Library/Fonts/Supplemental/Charter.ttc"
    arial_b = "/System/Library/Fonts/Supplemental/Arial Bold.ttf"
    arial = "/System/Library/Fonts/Supplemental/Arial.ttf"
    arial_narrow_b = "/System/Library/Fonts/Supplemental/Arial Narrow Bold.ttf"
    arial_narrow = "/System/Library/Fonts/Supplemental/Arial Narrow.ttf"
    dejavu_b = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
    dejavu = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"

    if preset == "avenir" and Path(avenir).exists():
        return FontFaces(
            Typeface(avenir, 8),
            Typeface(avenir, 5),
            Typeface(avenir, 7),
        )
    if preset == "helvetica" and Path(helvetica).exists():
        return FontFaces(
            Typeface(helvetica, 1),
            Typeface(helvetica, 10),
            Typeface(helvetica, 0),
        )
    if preset == "helvetica_classic" and Path(helvetica_classic).exists():
        return FontFaces(
            Typeface(helvetica_classic, 1),
            Typeface(helvetica_classic, 0),
            Typeface(helvetica_classic, 0),
        )
    if preset == "gill" and Path(gill).exists():
        return FontFaces(
            Typeface(gill, 6),
            Typeface(gill, 4),
            Typeface(gill, 0),
        )
    if preset == "futura" and Path(futura).exists():
        # Futura без кириллицы — слоган и контакты геометричным Avenir Next.
        if Path(avenir).exists():
            tag_face, contact_face = Typeface(avenir, 5), Typeface(avenir, 7)
        elif Path(helvetica).exists():
            tag_face, contact_face = Typeface(helvetica, 10), Typeface(helvetica, 0)
        else:
            tag_face, contact_face = Typeface(arial, 0), Typeface(arial, 0)
        return FontFaces(Typeface(futura, 2), tag_face, contact_face)
    if preset == "condensed" and Path(avenir_cond).exists():
        return FontFaces(
            Typeface(avenir_cond, 8),
            Typeface(avenir_cond, 2),
            Typeface(avenir_cond, 7),
        )
    if preset == "charter" and Path(charter).exists():
        return FontFaces(
            Typeface(charter, 3),
            Typeface(charter, 0),
            Typeface(charter, 0),
        )
    if preset == "arial" and Path(arial_b).exists() and Path(arial).exists():
        return FontFaces(Typeface(arial_b, 0), Typeface(arial, 0), Typeface(arial, 0))
    if preset == "arial_narrow" and Path(arial_narrow_b).exists() and Path(arial_narrow).exists():
        return FontFaces(
            Typeface(arial_narrow_b, 0),
            Typeface(arial_narrow, 0),
            Typeface(arial_narrow, 0),
        )
    bold = _first_existing(arial_b, dejavu_b, arial, dejavu)
    reg = _first_existing(arial, dejavu, bold)
    if not bold or not reg:
        raise FileNotFoundError("Не найдены шрифты (ни пресет, ни Arial/DejaVu).")
    return FontFaces(Typeface(bold, 0), Typeface(reg, 0), Typeface(reg, 0))


def create_velvet_background(width: int, height: int) -> Image.Image:
    """Почти чёрный бархатный фон: градиент + лёгкая виньетка."""
    img = Image.new("RGB", (width, height))
    draw = ImageDraw.Draw(img)
    for y in range(height):
        t = y / max(height - 1, 1)
        color = tuple(int(VELVET_HI[i] * (1 - t) + VELVET_LO[i] * t) for i in range(3))
        draw.line((0, y, width, y), fill=color)
    vignette = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    vdraw = ImageDraw.Draw(vignette)
    vdraw.ellipse((-width * 0.15, -height * 0.35, width * 1.15, height * 1.35), fill=(0, 0, 0, 70))
    return Image.alpha_composite(img.convert("RGBA"), vignette).convert("RGB")


def load_fonts(preset: str | None = None) -> dict[str, ImageFont.FreeTypeFont | FontFaces]:
    faces = resolve_font_faces(preset or FONT_PRESET)
    return {
        "faces": faces,
        "title": open_font(faces.title, 72),
        "title_sm": open_font(faces.title, 58),
        "subtitle": open_font(faces.tagline, 26),
        "body": open_font(faces.contact, 34),
        "body_sm": open_font(faces.contact, 28),
        "label": open_font(faces.contact, 22),
    }


def load_logo_fit_box(max_w: int, max_h: int, *, crop_transparent: bool = True) -> Image.Image:
    """Логотип в прямоугольник max_w×max_h (пропорции сохраняются)."""
    logo = Image.open(LOGO_PATH).convert("RGBA")
    if crop_transparent:
        box = logo.getbbox()
        if box:
            logo = logo.crop(box)
    w, h = logo.size
    scale = min(max_w / w, max_h / h)
    new_w = max(1, int(w * scale))
    new_h = max(1, int(h * scale))
    return logo.resize((new_w, new_h), Image.Resampling.LANCZOS)


def _qr_color_to_rgb(color: str | tuple[int, int, int]) -> tuple[int, int, int]:
    if isinstance(color, tuple):
        return color[:3]
    return ImageColor.getrgb(color)


def rounded_rect_mask(
    width: int,
    height: int,
    radius: int | None = None,
    *,
    corner_frac: float | None = None,
) -> Image.Image:
    """Маска: одинаковое скругление всех четырёх углов."""
    mask = Image.new("L", (width, height), 0)
    draw = ImageDraw.Draw(mask)
    if corner_frac is not None:
        # 20% от стороны — одинаковый радиус для всех четырёх углов (плашка квадратная).
        r = max(2, round(min(width, height) * corner_frac))
        r = min(r, width // 2, height // 2)
        draw.rounded_rectangle((0, 0, width, height), radius=r, fill=255)
    else:
        r = min(width, height) // 2 if radius is None else radius
        r = min(r, width // 2, height // 2)
        draw.rounded_rectangle((0, 0, width, height), radius=r, fill=255)
    return mask


def logo_plate_corner_radius(side: int) -> int:
    r = max(2, round(side * LOGO_PLATE_CORNER_FRAC))
    return min(r, side // 2)


def draw_logo_plate_border(
    draw: ImageDraw.ImageDraw,
    x: int,
    y: int,
    side: int,
    *,
    color: tuple[int, int, int] = LOGO_PLATE_BORDER_COLOR,
    width: int = LOGO_PLATE_BORDER_WIDTH,
) -> None:
    r = logo_plate_corner_radius(side)
    inset = width / 2
    draw.rounded_rectangle(
        (x + inset, y + inset, x + side - inset, y + side - inset),
        radius=max(1, r - int(inset)),
        outline=color,
        width=width,
    )


def clip_rgba_corners(
    img: Image.Image,
    radius: int | None = None,
    *,
    corner_frac: float | None = None,
) -> Image.Image:
    if img.mode != "RGBA":
        img = img.convert("RGBA")
    w, h = img.size
    mask = rounded_rect_mask(w, h, radius, corner_frac=corner_frac)
    r, g, b, a = img.split()
    return Image.merge("RGBA", (r, g, b, ImageChops.multiply(a, mask)))


def make_qr(
    size: int,
    fg: str,
    bg: str,
    box_color: tuple[int, int, int] | None = None,
    *,
    embed_logo: bool = False,
    logo_max_frac: float = 0.26,
    logo_pad_px: int = 4,
    logo_plate_bg: tuple[int, int, int] | None = None,
    transparent_bg: bool = False,
    error_correction_high: bool = False,
) -> Image.Image:
    border = 4
    ec = (
        qrcode.constants.ERROR_CORRECT_H
        if embed_logo or error_correction_high
        else qrcode.constants.ERROR_CORRECT_M
    )
    qr = qrcode.QRCode(version=None, error_correction=ec, box_size=1, border=border)
    qr.add_data(QR_URL)
    qr.make(fit=True)
    modules_side = qr.modules_count + 2 * border
    box_size = max(1, size // modules_side)
    qr.box_size = box_size
    img = qr.make_image(fill_color=fg, back_color=bg).convert("RGBA")
    rendered = img.size[0]
    if rendered != size:
        pad_rgb = _qr_color_to_rgb(bg)
        canvas = Image.new("RGBA", (size, size), pad_rgb + (255,))
        offset = (size - rendered) // 2
        canvas.paste(img, (offset, offset))
        img = canvas

    if transparent_bg:
        fg_rgb = _qr_color_to_rgb(fg)
        px = list(img.get_flattened_data())
        cleared = [
            (r, g, b, 255) if (r, g, b) == fg_rgb else (0, 0, 0, 0)
            for r, g, b, a in px
        ]
        img.putdata(cleared)

    if embed_logo:
        plate_rgb = logo_plate_bg if logo_plate_bg is not None else VELVET_QR_BG
        logo_max = max(8, int(size * logo_max_frac))
        logo = load_logo_fit_box(logo_max, logo_max)
        inner_pad = max(2, logo_pad_px)
        plate_side = max(logo.width, logo.height) + 2 * inner_pad
        plate = Image.new("RGBA", (plate_side, plate_side), plate_rgb + (255,))
        plate.paste(logo, ((plate_side - logo.width) // 2, (plate_side - logo.height) // 2), logo)
        plate = clip_rgba_corners(plate, corner_frac=LOGO_PLATE_CORNER_FRAC)
        ox = (size - plate_side) // 2
        oy = (size - plate_side) // 2
        img.paste(plate, (ox, oy), plate)

    if box_color:
        pad = 16
        framed = Image.new("RGBA", (size + pad * 2, size + pad * 2), (0, 0, 0, 0))
        draw = ImageDraw.Draw(framed)
        draw.rounded_rectangle((0, 0, framed.width - 1, framed.height - 1), radius=12, fill=box_color)
        framed.paste(img, (pad, pad), img)
        return framed
    return img


def paste_qr_logo_velvet_plate(
    card: Image.Image,
    velvet: Image.Image,
    qr_x: int,
    qr_y: int,
    qr_size: int,
    *,
    logo_max_frac: float = 0.26,
    logo_pad_px: int = 3,
) -> None:
    """Логотип в центре QR; подложка — кусок того же бархата, что и визитка."""
    logo_max = max(8, int(qr_size * logo_max_frac))
    logo = load_logo_fit_box(logo_max, logo_max)
    inner_pad = max(2, logo_pad_px)
    plate_side = max(logo.width, logo.height) + 2 * inner_pad
    plate_x = qr_x + (qr_size - plate_side) // 2
    plate_y = qr_y + (qr_size - plate_side) // 2
    patch = velvet.crop((plate_x, plate_y, plate_x + plate_side, plate_y + plate_side))
    plate = Image.new("RGBA", (plate_side, plate_side), (0, 0, 0, 0))
    plate.paste(patch.convert("RGBA"), (0, 0))
    plate.paste(logo, ((plate_side - logo.width) // 2, (plate_side - logo.height) // 2), logo)
    plate = clip_rgba_corners(plate, corner_frac=LOGO_PLATE_CORNER_FRAC)
    card.paste(plate, (plate_x, plate_y), plate)
    draw_logo_plate_border(ImageDraw.Draw(card), plate_x, plate_y, plate_side)


ICON_SIZE = 30
ICON_GAP = 12
LUCIDE_CONTACT = {"mail": "mail", "phone": "phone", "globe": "globe", "user": "user"}


def _lucide_scale(v: float, pad: float, scale: float) -> float:
    return pad + v * scale


def _draw_lucide_path(
    draw: ImageDraw.ImageDraw,
    d: str,
    pad: float,
    scale: float,
    rgba: tuple[int, int, int, int],
    sw: int,
    *,
    steps: int = 100,
) -> None:
    from svgpathtools import parse_path

    path = parse_path(d)
    pts = []
    for i in range(steps + 1):
        p = path.point(i / steps)
        pts.append((_lucide_scale(p.real, pad, scale), _lucide_scale(p.imag, pad, scale)))
    if len(pts) < 2:
        return
    draw.line(pts, fill=rgba, width=sw, joint="curve")
    cap = max(1, sw // 2)
    for px, py in (pts[0], pts[-1]):
        draw.ellipse((px - cap, py - cap, px + cap, py + cap), fill=rgba)


def rasterize_lucide_icon(
    name: str,
    size: int,
    color: tuple[int, int, int],
    *,
    stroke_width: float = 2.0,
) -> Image.Image:
    """Иконка из пакета lucide (path, rect, circle — как в lucide-react)."""
    from lucide import _load_icon

    svg = _load_icon(name)
    pad = max(2, size // 10)
    scale = (size - 2 * pad) / 24.0
    rgba = color + (255,)
    sw = max(2, round(size * stroke_width / 24))

    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    for el in svg.iter():
        tag = str(el.tag).split("}")[-1]
        if tag == "path" and el.get("d"):
            _draw_lucide_path(draw, el.get("d"), pad, scale, rgba, sw)
        elif tag == "rect":
            x = float(el.get("x", 0))
            y = float(el.get("y", 0))
            w = float(el.get("width", 0))
            h = float(el.get("height", 0))
            rx = float(el.get("rx", 0) or 0)
            box = (
                _lucide_scale(x, pad, scale),
                _lucide_scale(y, pad, scale),
                _lucide_scale(x + w, pad, scale),
                _lucide_scale(y + h, pad, scale),
            )
            radius = _lucide_scale(rx, 0, scale) if rx else 0
            draw.rounded_rectangle(box, radius=radius, outline=rgba, width=sw)
        elif tag == "circle":
            cx = float(el.get("cx", 0))
            cy = float(el.get("cy", 0))
            r = float(el.get("r", 0))
            box = (
                _lucide_scale(cx - r, pad, scale),
                _lucide_scale(cy - r, pad, scale),
                _lucide_scale(cx + r, pad, scale),
                _lucide_scale(cy + r, pad, scale),
            )
            draw.ellipse(box, outline=rgba, width=sw)
        elif tag == "line":
            x1 = float(el.get("x1", 0))
            y1 = float(el.get("y1", 0))
            x2 = float(el.get("x2", 0))
            y2 = float(el.get("y2", 0))
            draw.line(
                (
                    _lucide_scale(x1, pad, scale),
                    _lucide_scale(y1, pad, scale),
                    _lucide_scale(x2, pad, scale),
                    _lucide_scale(y2, pad, scale),
                ),
                fill=rgba,
                width=sw,
            )
    return img


def paste_lucide_icon(
    img: Image.Image,
    x: int,
    y: int,
    size: int,
    color: tuple[int, int, int],
    lucide_name: str,
) -> None:
    icon = rasterize_lucide_icon(lucide_name, size, color)
    img.paste(icon, (x, y), icon)


def draw_contact_row(
    draw: ImageDraw.ImageDraw,
    img: Image.Image,
    x: int,
    y: int,
    text: str,
    font: ImageFont.FreeTypeFont,
    color: tuple[int, int, int],
    icon: str,
    *,
    icon_size: int = ICON_SIZE,
) -> None:
    bbox = draw.textbbox((x, y), text, font=font)
    text_h = bbox[3] - bbox[1]
    icon_y = y + max(0, (text_h - icon_size) // 2)
    paste_lucide_icon(img, x, icon_y, icon_size, color, LUCIDE_CONTACT[icon])
    draw.text((x + icon_size + ICON_GAP, y), text, font=font, fill=color)


def draw_contact_group_centered(
    img: Image.Image,
    draw: ImageDraw.ImageDraw,
    cx: int,
    y: int,
    items: list[tuple[str, str]],
    font: ImageFont.FreeTypeFont,
    color: tuple[int, int, int],
    *,
    item_gap: int = 40,
    icon_size: int = ICON_SIZE,
) -> None:
    row_widths: list[int] = []
    for text, _icon in items:
        tw = int(draw.textlength(text, font=font))
        row_widths.append(icon_size + ICON_GAP + tw)
    total_w = sum(row_widths) + item_gap * (len(items) - 1)
    x = cx - total_w // 2
    for (text, icon), row_w in zip(items, row_widths):
        draw_contact_row(draw, img, x, y, text, font, color, icon, icon_size=icon_size)
        x += row_w + item_gap


def draw_contact_group_stacked_centered(
    img: Image.Image,
    draw: ImageDraw.ImageDraw,
    cx: int,
    y: int,
    items: list[tuple[str, str]],
    font: ImageFont.FreeTypeFont,
    color: tuple[int, int, int],
    *,
    row_gap: int = 12,
    icon_size: int = ICON_SIZE,
) -> None:
    """Контакты столбиком, каждая строка по центру."""
    for text, icon in items:
        tw = int(draw.textlength(text, font=font))
        row_w = icon_size + ICON_GAP + tw
        x = cx - row_w // 2
        draw_contact_row(draw, img, x, y, text, font, color, icon, icon_size=icon_size)
        bbox = draw.textbbox((x, y), text, font=font)
        row_h = max(icon_size, bbox[3] - bbox[1])
        y += row_h + row_gap


def tag_line_metrics(draw: ImageDraw.ImageDraw, font: ImageFont.FreeTypeFont) -> tuple[int, int]:
    box = draw.textbbox((0, 0), TAGLINE, font=font)
    return int(draw.textlength(TAGLINE, font=font)), box[3] - box[1]


def tag_font_matching_width(
    draw: ImageDraw.ImageDraw,
    face: Typeface,
    target_w: int,
) -> ImageFont.FreeTypeFont:
    best = open_font(face, 14)
    best_diff = 10**9
    for size in range(8, 72):
        font = open_font(face, size)
        tw = int(draw.textlength(TAGLINE, font=font))
        diff = abs(tw - target_w)
        if diff < best_diff:
            best_diff = diff
            best = font
    return best


def rgb_css(color: tuple[int, int, int]) -> str:
    return f"rgb({color[0]},{color[1]},{color[2]})"


def qr_module_matrix() -> tuple[list[list[bool]], int]:
    border = 4
    qr = qrcode.QRCode(
        version=None,
        error_correction=qrcode.constants.ERROR_CORRECT_H,
        box_size=1,
        border=border,
    )
    qr.add_data(QR_URL)
    qr.make(fit=True)
    return qr.get_matrix(), border


def _draw_qr_module(
    draw: ImageDraw.ImageDraw,
    x: float,
    y: float,
    module: float,
    style: str,
    fill: tuple[int, int, int],
) -> None:
    rgb = fill
    if style == "square":
        draw.rectangle((x, y, x + module, y + module), fill=rgb)
        return
    if style == "rounded":
        r = max(0.8, module * 0.42)
        draw.rounded_rectangle((x, y, x + module, y + module), radius=r, fill=rgb)
        return
    if style == "dots":
        inset = module * 0.13
        draw.ellipse((x + inset, y + inset, x + module - inset, y + module - inset), fill=rgb)
        return
    if style == "soft":
        inset = module * 0.2
        inner = module - 2 * inset
        r = max(0.6, inner * 0.38)
        draw.rounded_rectangle(
            (x + inset, y + inset, x + module - inset, y + module - inset),
            radius=r,
            fill=rgb,
        )
        return
    draw.rectangle((x, y, x + module, y + module), fill=rgb)


def make_qr_styled(
    size: int,
    fg: str | tuple[int, int, int],
    style: str = QR_STYLE,
) -> Image.Image:
    """QR с прозрачным фоном; модули в стиле style (сканируемость — ECC H)."""
    if style == "square":
        qr_bg = f"#{VELVET_QR_BG[0]:02x}{VELVET_QR_BG[1]:02x}{VELVET_QR_BG[2]:02x}"
        return make_qr(
            size,
            fg if isinstance(fg, str) else "white",
            qr_bg,
            embed_logo=False,
            transparent_bg=True,
            error_correction_high=True,
        )
    matrix, _border = qr_module_matrix()
    rows = len(matrix)
    module = size / rows
    fg_rgb = _qr_color_to_rgb(fg if not isinstance(fg, str) else "white")
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    for y, row in enumerate(matrix):
        for x, on in enumerate(row):
            if on:
                _draw_qr_module(draw, x * module, y * module, module, style, fg_rgb)
    return img


def make_logo_plate_image(
    velvet: Image.Image,
    plate_x: int,
    plate_y: int,
    qr_size: int,
    *,
    logo_max_frac: float = 0.27,
    logo_pad_px: int = 3,
) -> Image.Image:
    logo_max = max(8, int(qr_size * logo_max_frac))
    logo = load_logo_fit_box(logo_max, logo_max)
    inner_pad = max(2, logo_pad_px)
    plate_side = max(logo.width, logo.height) + 2 * inner_pad
    patch = velvet.crop((plate_x, plate_y, plate_x + plate_side, plate_y + plate_side))
    plate = Image.new("RGBA", (plate_side, plate_side), (0, 0, 0, 0))
    plate.paste(patch.convert("RGBA"), (0, 0))
    plate.paste(logo, ((plate_side - logo.width) // 2, (plate_side - logo.height) // 2), logo)
    return clip_rgba_corners(plate, corner_frac=LOGO_PLATE_CORNER_FRAC)


@dataclass
class CardLayout:
    velvet: Image.Image
    qr_size: int
    side_top: int
    qr_x: int
    name_x: int
    name_y: int
    tag_x: int
    tag_y: int
    title_font: ImageFont.FreeTypeFont
    sub_font: ImageFont.FreeTypeFont
    contact_font: ImageFont.FreeTypeFont
    name_baseline_y: float
    tag_baseline_y: float
    plate_x: int
    plate_y: int
    plate_side: int
    contact_y: int
    contact_items: list[tuple[str, str]]
    contact_item_gap: int
    contact_icon_size: int
    contact_vertical: bool
    contact_row_gap: int


def compute_card_layout(
    fonts: dict,
    *,
    phone: str | None = None,
    person: str | None = None,
) -> CardLayout:
    velvet = create_velvet_background(W, H)
    draw = ImageDraw.Draw(velvet)
    faces: FontFaces = fonts["faces"]  # type: ignore[assignment]

    side_margin = 36
    name_tag_gap = NAME_TAG_GAP
    qr_text_gap = 44
    content_top = 28
    phone_text = phone or PHONE
    if person:
        phone_text = f"{phone_text}  |  {person}"
    contact_items = [(WEB, "globe"), (EMAIL, "mail"), (phone_text, "phone")]
    contact_font = open_font(faces.contact, 28)
    contact_icon_size = 30
    contact_row_gap = 16
    contact_rows_h = 0
    for text, _ in contact_items:
        bbox = draw.textbbox((0, 0), text, font=contact_font)
        contact_rows_h += max(contact_icon_size, bbox[3] - bbox[1]) + contact_row_gap
    contact_rows_h -= contact_row_gap
    contact_y = H - 32 - contact_rows_h

    max_text_w = W - 2 * side_margin
    text_target_h = min(240, max(120, contact_y - content_top - 80))
    title_font, sub_font = pick_unified_text_block_fonts(
        draw,
        faces.title,
        faces.tagline,
        text_target_h,
        max_text_w,
        inner_gap=name_tag_gap,
    )
    title_font = open_font(faces.title, max(8, round(title_font.size * CONTENT_SCALE)))
    sub_font = open_font(faces.tagline, max(8, round(sub_font.size * CONTENT_SCALE)))
    name_w = int(draw.textlength(NAME, font=title_font))
    _, tag_h = tag_line_metrics(draw, sub_font)
    name_probe = draw.textbbox((0, 0), NAME, font=title_font)
    name_h = name_probe[3] - name_probe[1]
    text_block_h = name_h + name_tag_gap + tag_h
    text_block_top = H // 2 - text_block_h // 2
    name_y = text_block_top - name_probe[1]
    name_baseline_y = name_y + name_probe[3]
    tag_y = text_block_top + name_h + name_tag_gap - draw.textbbox((0, 0), TAGLINE, font=sub_font)[1]
    tag_w, _ = tag_line_metrics(draw, sub_font)
    name_x = (W - name_w) // 2
    tag_x = (W - tag_w) // 2

    max_qr_w = W - 12 - 12  # жёлтые полосы 6px + небольшой отступ
    max_qr_h = text_block_top - content_top - qr_text_gap
    qr_size = max(1, round(min(max_qr_w, max_qr_h) * QR_SIZE_SCALE))
    qr_x = (W - qr_size) // 2
    side_top = text_block_top - qr_text_gap - qr_size

    logo_max = max(8, int(qr_size * 0.27))
    logo = load_logo_fit_box(logo_max, logo_max)
    inner_pad = 3
    plate_side = max(logo.width, logo.height) + 2 * inner_pad
    plate_x = qr_x + (qr_size - plate_side) // 2
    plate_y = side_top + (qr_size - plate_side) // 2

    return CardLayout(
        velvet=velvet,
        qr_size=qr_size,
        side_top=side_top,
        qr_x=qr_x,
        name_x=name_x,
        name_y=name_y,
        tag_x=tag_x,
        tag_y=tag_y,
        title_font=title_font,
        sub_font=sub_font,
        contact_font=contact_font,
        name_baseline_y=name_baseline_y,
        tag_baseline_y=tag_y + draw.textbbox((0, 0), TAGLINE, font=sub_font)[3],
        plate_x=plate_x,
        plate_y=plate_y,
        plate_side=plate_side,
        contact_y=contact_y,
        contact_items=contact_items,
        contact_item_gap=36,
        contact_icon_size=contact_icon_size,
        contact_vertical=True,
        contact_row_gap=contact_row_gap,
    )


def lucide_icon_svg_elements(name: str, size: int, color: tuple[int, int, int]) -> list[str]:
    from lucide import _load_icon

    pad = max(2, size // 10)
    scale = (size - 2 * pad) / 24.0
    stroke = rgb_css(color)
    sw = max(2, round(size * 2.0 / 24))
    elements: list[str] = []
    for el in _load_icon(name).iter():
        tag = str(el.tag).split("}")[-1]
        if tag == "path" and el.get("d"):
            elements.append(
                f'<path d="{escape(el.get("d"))}" fill="none" stroke="{stroke}" '
                f'stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round" '
                f'vector-effect="non-scaling-stroke"/>'
            )
        elif tag == "rect":
            x, y, w, h = (float(el.get(k, 0)) for k in ("x", "y", "width", "height"))
            rx = float(el.get("rx", 0) or 0)
            elements.append(
                f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="none" '
                f'stroke="{stroke}" stroke-width="{sw}" vector-effect="non-scaling-stroke"/>'
            )
        elif tag == "circle":
            cx, cy, r = float(el.get("cx", 0)), float(el.get("cy", 0)), float(el.get("r", 0))
            elements.append(
                f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="none" stroke="{stroke}" '
                f'stroke-width="{sw}" vector-effect="non-scaling-stroke"/>'
            )
        elif tag == "line":
            x1, y1, x2, y2 = (
                float(el.get("x1", 0)),
                float(el.get("y1", 0)),
                float(el.get("x2", 0)),
                float(el.get("y2", 0)),
            )
            elements.append(
                f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{stroke}" '
                f'stroke-width="{sw}" stroke-linecap="round" vector-effect="non-scaling-stroke"/>'
            )
    inner = "\n".join(elements)
    return [
        f'<g transform="translate({pad},{pad}) scale({scale:.6f})">',
        inner,
        "</g>",
    ]


def generate_shipgo_card_svg(fonts: dict, layout: CardLayout) -> str:
    matrix, _border = qr_module_matrix()
    rows = len(matrix)
    module = layout.qr_size / rows

    plate = make_logo_plate_image(
        layout.velvet,
        layout.plate_x,
        layout.plate_y,
        layout.qr_size,
    )
    buf = BytesIO()
    plate.save(buf, format="PNG")
    plate_b64 = base64.b64encode(buf.getvalue()).decode("ascii")
    corner_r = logo_plate_corner_radius(layout.plate_side)

    qr_rects: list[str] = []
    for y, row in enumerate(matrix):
        for x, on in enumerate(row):
            if not on:
                continue
            px = layout.qr_x + x * module
            py = layout.side_top + y * module
            qr_rects.append(
                f'<rect x="{px:.4f}" y="{py:.4f}" width="{module:.4f}" height="{module:.4f}" fill="white"/>'
            )

    contact_rows: list[str] = []
    probe = ImageDraw.Draw(Image.new("RGB", (1, 1)))
    cx = W // 2
    row_y = layout.contact_y
    for text, icon in layout.contact_items:
        tw = int(probe.textlength(text, font=layout.contact_font))
        row_w = layout.contact_icon_size + ICON_GAP + tw
        x = cx - row_w // 2
        bbox = probe.textbbox((0, 0), text, font=layout.contact_font)
        text_h = bbox[3] - bbox[1]
        icon_y = row_y + max(0, (text_h - layout.contact_icon_size) // 2)
        icon_frag = "\n".join(
            lucide_icon_svg_elements(
                LUCIDE_CONTACT[icon],
                layout.contact_icon_size,
                WHITE,
            )
        )
        text_x = x + layout.contact_icon_size + ICON_GAP
        text_y = row_y - bbox[1]
        contact_rows.append(
            f'<g transform="translate({x},{icon_y})">{icon_frag}</g>'
            f'<text x="{text_x}" y="{text_y}" font-family={font_family_css(layout.contact_font)} '
            f'font-size="{layout.contact_font.size}" fill="{rgb_css(WHITE)}">{escape(text)}</text>'
        )
        row_y += max(layout.contact_icon_size, text_h) + layout.contact_row_gap

    title_family = font_family_css(layout.title_font)
    sub_family = font_family_css(layout.sub_font)
    tag_y = layout.tag_baseline_y

    return f"""<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"
     width="51mm" height="89mm" viewBox="0 0 {W} {H}">
  <defs>
    <linearGradient id="velvet" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="{rgb_css(VELVET_HI)}"/>
      <stop offset="100%" stop-color="{rgb_css(VELVET_LO)}"/>
    </linearGradient>
    <radialGradient id="vignette" cx="50%" cy="38%" r="72%">
      <stop offset="0%" stop-color="rgb(0,0,0)" stop-opacity="0"/>
      <stop offset="100%" stop-color="rgb(0,0,0)" stop-opacity="0.27"/>
    </radialGradient>
    <clipPath id="logo-plate-clip">
      <rect x="{layout.plate_x}" y="{layout.plate_y}" width="{layout.plate_side}" height="{layout.plate_side}"
            rx="{corner_r}" ry="{corner_r}"/>
    </clipPath>
  </defs>
  <rect width="{W}" height="{H}" fill="url(#velvet)"/>
  <rect width="{W}" height="{H}" fill="url(#vignette)"/>
  <rect x="0" y="0" width="6" height="{H}" fill="{rgb_css(YELLOW)}"/>
  <rect x="{W - 6}" y="0" width="6" height="{H}" fill="{rgb_css(YELLOW)}"/>
  <text x="{layout.name_x}" y="{layout.name_baseline_y}" font-family={title_family} font-weight="700"
        font-size="{layout.title_font.size}" fill="{rgb_css(WHITE)}">{escape(NAME)}</text>
  <text x="{layout.tag_x}" y="{tag_y}" font-family={sub_family}
        font-size="{layout.sub_font.size}" fill="{rgb_css(TAGLINE_VELVET)}">{escape(TAGLINE)}</text>
  <g id="qr-modules">
    {"".join(qr_rects)}
  </g>
  <image x="{layout.plate_x}" y="{layout.plate_y}" width="{layout.plate_side}" height="{layout.plate_side}"
         clip-path="url(#logo-plate-clip)" preserveAspectRatio="xMidYMid meet"
         xlink:href="data:image/png;base64,{plate_b64}"/>
  <rect x="{layout.plate_x}" y="{layout.plate_y}" width="{layout.plate_side}" height="{layout.plate_side}"
        rx="{corner_r}" ry="{corner_r}" fill="none" stroke="{rgb_css(LOGO_PLATE_BORDER_COLOR)}"
        stroke-width="{LOGO_PLATE_BORDER_WIDTH}"/>
  <g id="contacts">
    {"".join(contact_rows)}
  </g>
</svg>
"""


def pick_unified_text_block_fonts(
    draw: ImageDraw.ImageDraw,
    title_face: Typeface,
    tagline_face: Typeface,
    target_h: int,
    max_text_w: int,
    inner_gap: int = 22,
) -> tuple[ImageFont.FreeTypeFont, ImageFont.FreeTypeFont]:
    """SHIPGO + слоган (одна строка) — максимальная высота блока до target_h (QR)."""
    best_title = open_font(title_face, 72)
    best_tag = open_font(tagline_face, 26)
    best_block_h = 0
    for title_size in range(58, 200, 2):
        title_font = open_font(title_face, title_size)
        name_w = int(draw.textlength(NAME, font=title_font))
        if name_w > max_text_w:
            break
        name_box = draw.textbbox((0, 0), NAME, font=title_font)
        name_h = name_box[3] - name_box[1]
        tag_room = target_h - name_h - inner_gap
        if tag_room < 12:
            continue
        tag_font = tag_font_matching_width(draw, tagline_face, name_w)
        tw, th = tag_line_metrics(draw, tag_font)
        if th > tag_room or max(name_w, tw) > max_text_w:
            continue
        block_h = name_h + inner_gap + th
        if block_h > target_h:
            continue
        if block_h > best_block_h:
            best_block_h = block_h
            best_title, best_tag = title_font, tag_font
    return best_title, best_tag


def generate_shipgo_card(
    fonts: dict,
    *,
    qr_style: str | None = None,
    phone: str | None = None,
    person: str | None = None,
) -> Image.Image:
    """Канонический макет визитки (не менять раскладку без явного запроса)."""
    style = qr_style or QR_STYLE
    layout = compute_card_layout(fonts, phone=phone, person=person)
    img = layout.velvet.copy()
    draw = ImageDraw.Draw(img)
    draw.rectangle((0, 0, 6, H), fill=YELLOW)
    draw.rectangle((W - 6, 0, W, H), fill=YELLOW)

    draw.text((layout.name_x, layout.name_y), NAME, font=layout.title_font, fill=WHITE)
    draw.text((layout.tag_x, layout.tag_y), TAGLINE, font=layout.sub_font, fill=TAGLINE_VELVET)

    qr = make_qr_styled(layout.qr_size, "white", style)
    velvet_under_qr = img.copy()
    img.paste(qr, (layout.qr_x, layout.side_top), qr)
    paste_qr_logo_velvet_plate(
        img,
        velvet_under_qr,
        layout.qr_x,
        layout.side_top,
        layout.qr_size,
        logo_max_frac=0.27,
        logo_pad_px=3,
    )
    draw_contact_group_stacked_centered(
        img,
        draw,
        W // 2,
        layout.contact_y,
        layout.contact_items,
        layout.contact_font,
        WHITE,
        row_gap=layout.contact_row_gap,
        icon_size=layout.contact_icon_size,
    )
    return img


def export_card(
    preset: str,
    *,
    write_svg: bool,
    qr_style: str | None = None,
    output_name: str | None = None,
    phone: str | None = None,
    person: str | None = None,
) -> Path:
    fonts = load_fonts(preset)
    layout = compute_card_layout(fonts, phone=phone, person=person)
    card = generate_shipgo_card(fonts, qr_style=qr_style, phone=phone, person=person)
    if output_name:
        path = OUT_DIR / output_name
    elif preset == FONT_PRESET and (qr_style or QR_STYLE) == QR_STYLE:
        path = OUT_DIR / OUTPUT_NAME
    else:
        path = OUT_DIR / f"shipgo-font-{preset}.png"
    card.save(path, dpi=DPI, optimize=True)
    if write_svg:
        svg_path = OUT_DIR / OUTPUT_SVG
        svg_path.write_text(generate_shipgo_card_svg(fonts, layout), encoding="utf-8")
        print(svg_path)
    return path


def _logo_ink_image(image: Image.Image, *, white: bool) -> Image.Image:
    rgba = image.convert("RGBA")
    mask = Image.new("L", rgba.size, 0)
    src = rgba.load()
    dst = mask.load()
    width, height = rgba.size
    for y in range(height):
        for x in range(width):
            red, green, blue, alpha = src[x, y]
            if alpha < 128:
                continue
            is_white = red + green + blue >= 380
            if is_white == white:
                dst[x, y] = 255
    return mask


def _draw_potrace_mask(canvas, image: Image.Image, map_point) -> None:
    import potrace

    # Bitmap внутри инвертирует картинку и обводит «чёрное», поэтому краска заранее белая.
    ink = Image.eval(image, lambda value: 255 - value)
    traced = potrace.Bitmap(ink, blacklevel=0.5).trace(turdsize=2, alphamax=1.0, opttolerance=0.2)
    path = canvas.beginPath()
    drew = False
    for curve in traced:
        if curve.start_point is None:
            continue
        path.moveTo(*map_point(curve.start_point.x, curve.start_point.y))
        for seg in curve:
            if seg.is_corner:
                path.lineTo(*map_point(seg.c.x, seg.c.y))
                path.lineTo(*map_point(seg.end_point.x, seg.end_point.y))
            else:
                path.curveTo(
                    *map_point(seg.c1.x, seg.c1.y),
                    *map_point(seg.c2.x, seg.c2.y),
                    *map_point(seg.end_point.x, seg.end_point.y),
                )
        path.close()
        drew = True
    if drew:
        canvas.drawPath(path, stroke=0, fill=1, fillMode=1)


def _draw_lucide_pdf(canvas, name: str, origin_x: float, origin_y: float, size: int, to_pdf) -> None:
    from lucide import _load_icon
    from svgpathtools import Arc, CubicBezier, Line, QuadraticBezier, parse_path

    pad = max(2, size // 10)
    scale = (size - 2 * pad) / 24.0
    stroke = max(2, round(size * 2.0 / 24))
    canvas.saveState()
    canvas.setLineWidth(stroke)
    canvas.setLineCap(1)
    canvas.setLineJoin(1)

    def point(vx: float, vy: float) -> tuple[float, float]:
        return to_pdf(origin_x + pad + vx * scale, origin_y + pad + vy * scale)

    svg = _load_icon(name)
    for el in svg.iter():
        tag = str(el.tag).split("}")[-1]
        if tag == "path" and el.get("d"):
            path = canvas.beginPath()
            last = None
            for seg in parse_path(el.get("d")):
                start = (seg.start.real, seg.start.imag)
                if last != start:
                    path.moveTo(*point(*start))
                if isinstance(seg, Line):
                    path.lineTo(*point(seg.end.real, seg.end.imag))
                elif isinstance(seg, CubicBezier):
                    path.curveTo(
                        *point(seg.control1.real, seg.control1.imag),
                        *point(seg.control2.real, seg.control2.imag),
                        *point(seg.end.real, seg.end.imag),
                    )
                elif isinstance(seg, QuadraticBezier):
                    c1 = seg.start + 2 / 3 * (seg.control - seg.start)
                    c2 = seg.end + 2 / 3 * (seg.control - seg.end)
                    path.curveTo(
                        *point(c1.real, c1.imag),
                        *point(c2.real, c2.imag),
                        *point(seg.end.real, seg.end.imag),
                    )
                elif isinstance(seg, Arc):
                    for step in range(1, 17):
                        pt = seg.point(step / 16)
                        path.lineTo(*point(pt.real, pt.imag))
                else:
                    path.lineTo(*point(seg.end.real, seg.end.imag))
                last = (seg.end.real, seg.end.imag)
            canvas.drawPath(path, stroke=1, fill=0)
        elif tag == "circle":
            cx = float(el.get("cx", 0))
            cy = float(el.get("cy", 0))
            radius = float(el.get("r", 0)) * scale
            px, py = point(cx, cy)
            canvas.circle(px, py, radius, stroke=1, fill=0)
        elif tag == "line":
            canvas.line(
                *point(float(el.get("x1", 0)), float(el.get("y1", 0))),
                *point(float(el.get("x2", 0)), float(el.get("y2", 0))),
            )
        elif tag == "rect":
            rx = float(el.get("x", 0))
            ry = float(el.get("y", 0))
            rw = float(el.get("width", 0))
            rh = float(el.get("height", 0))
            x0, y0 = point(rx, ry + rh)
            x1, y1 = point(rx + rw, ry)
            radius = float(el.get("rx", 0) or 0) * scale
            canvas.roundRect(x0, y0, x1 - x0, y1 - y0, radius, stroke=1, fill=0)
    canvas.restoreState()


def _register_card_fonts(faces: FontFaces) -> dict[str, str]:
    from fontTools.ttLib import TTFont
    from reportlab.pdfbase import pdfmetrics
    from reportlab.pdfbase.ttfonts import TTFont as ReportlabTTFont

    cache = ROOT / "output" / ".vector-fonts"
    cache.mkdir(parents=True, exist_ok=True)
    names: dict[str, str] = {}
    for key, face in (("title", faces.title), ("tagline", faces.tagline), ("contact", faces.contact)):
        dest = cache / f"{key}-{Path(face.path).stem}-{face.index}.ttf"
        if not dest.exists():
            TTFont(face.path, fontNumber=face.index).save(str(dest))
        font_name = f"Shipgo{key}"
        if font_name not in pdfmetrics.getRegisteredFontNames():
            pdfmetrics.registerFont(ReportlabTTFont(font_name, str(dest)))
        names[key] = font_name
    return names


def export_vector_pdf(
    output_name: str,
    *,
    phone: str,
    person: str,
    qr_style: str = "dots",
) -> Path:
    """Векторный PDF того же макета, что PNG: кривые, текст и шрифты, без растра страницы."""
    from reportlab.lib.colors import Color
    from reportlab.pdfgen import canvas as pdf_canvas

    fonts = load_fonts(FONT_PRESET)
    faces: FontFaces = fonts["faces"]  # type: ignore[assignment]
    layout = compute_card_layout(fonts, phone=phone, person=person)
    font_names = _register_card_fonts(faces)

    page_w = W * 72 / 300
    page_h = H * 72 / 300
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    path = OUT_DIR / output_name
    pdf = pdf_canvas.Canvas(str(path), pagesize=(page_w, page_h))
    pdf.scale(72 / 300, 72 / 300)

    def to_pdf(x: float, y: float) -> tuple[float, float]:
        return x, H - y

    def rl_color(rgb: tuple[int, int, int], alpha: float = 1) -> Color:
        return Color(rgb[0] / 255, rgb[1] / 255, rgb[2] / 255, alpha=alpha)

    pdf.setFillColor(rl_color(VELVET_LO))
    pdf.rect(0, 0, W, H, stroke=0, fill=1)
    pdf.linearGradient(0, H, 0, 0, (rl_color(VELVET_HI), rl_color(VELVET_LO)), extend=False)

    pdf.setFillColor(rl_color(YELLOW))
    pdf.rect(0, 0, 6, H, stroke=0, fill=1)
    pdf.rect(W - 6, 0, 6, H, stroke=0, fill=1)

    matrix, _border = qr_module_matrix()
    rows = len(matrix)
    module = layout.qr_size / rows
    pdf.setFillColor(rl_color(WHITE))
    for row_index, row in enumerate(matrix):
        for col_index, on in enumerate(row):
            if not on:
                continue
            if qr_style == "dots":
                inset = module * 0.13
                radius = (module - 2 * inset) / 2
                cx = layout.qr_x + col_index * module + module / 2
                cy = layout.side_top + row_index * module + module / 2
                px, py = to_pdf(cx, cy)
                pdf.circle(px, py, radius, stroke=0, fill=1)
            else:
                x0, y0 = to_pdf(layout.qr_x + col_index * module, layout.side_top + (row_index + 1) * module)
                pdf.rect(x0, y0, module, module, stroke=0, fill=1)

    logo = Image.open(LOGO_PATH).convert("RGBA")
    crop_box = logo.getbbox() or (0, 0, logo.width, logo.height)
    cropped = logo.crop(crop_box)
    fitted = load_logo_fit_box(max(8, int(layout.qr_size * 0.27)), max(8, int(layout.qr_size * 0.27)))
    logo_x = layout.plate_x + (layout.plate_side - fitted.width) / 2
    logo_y = layout.plate_y + (layout.plate_side - fitted.height) / 2
    scale_x = fitted.width / cropped.width
    scale_y = fitted.height / cropped.height
    def map_logo(px: float, py: float) -> tuple[float, float]:
        return to_pdf(logo_x + px * scale_x, logo_y + py * scale_y)

    plate_radius = logo_plate_corner_radius(layout.plate_side)
    plate_bottom = to_pdf(layout.plate_x, layout.plate_y + layout.plate_side)[1]
    pdf.saveState()
    clip = pdf.beginPath()
    clip.roundRect(layout.plate_x, plate_bottom, layout.plate_side, layout.plate_side, plate_radius)
    pdf.clipPath(clip, stroke=0, fill=0)
    pdf.setFillColor(rl_color((6, 5, 8)))
    pdf.rect(layout.plate_x, plate_bottom, layout.plate_side, layout.plate_side, stroke=0, fill=1)
    pdf.setFillColor(rl_color(WHITE))
    _draw_potrace_mask(pdf, _logo_ink_image(cropped, white=True), map_logo)
    pdf.setFillColor(rl_color((0, 0, 0)))
    _draw_potrace_mask(pdf, _logo_ink_image(cropped, white=False), map_logo)
    pdf.restoreState()
    pdf.setStrokeColor(rl_color(LOGO_PLATE_BORDER_COLOR))
    pdf.setLineWidth(LOGO_PLATE_BORDER_WIDTH)
    pdf.roundRect(layout.plate_x, plate_bottom, layout.plate_side, layout.plate_side, plate_radius, stroke=1, fill=0)

    pdf.setFillColor(rl_color(WHITE))
    title_ascent, _title_descent = layout.title_font.getmetrics()
    pdf.setFont(font_names["title"], layout.title_font.size)
    pdf.drawString(layout.name_x, H - (layout.name_y + title_ascent), NAME)

    pdf.setFillColor(rl_color(TAGLINE_VELVET))
    tag_ascent, _tag_descent = layout.sub_font.getmetrics()
    pdf.setFont(font_names["tagline"], layout.sub_font.size)
    pdf.drawString(layout.tag_x, H - (layout.tag_y + tag_ascent), TAGLINE)

    probe = ImageDraw.Draw(Image.new("RGB", (1, 1)))
    contact_ascent, _contact_descent = layout.contact_font.getmetrics()
    pdf.setFillColor(rl_color(WHITE))
    pdf.setStrokeColor(rl_color(WHITE))
    pdf.setFont(font_names["contact"], layout.contact_font.size)
    row_y = layout.contact_y
    for text, icon in layout.contact_items:
        text_width = probe.textlength(text, font=layout.contact_font)
        row_w = layout.contact_icon_size + ICON_GAP + text_width
        row_x = W / 2 - row_w / 2
        bbox = probe.textbbox((0, 0), text, font=layout.contact_font)
        text_h = bbox[3] - bbox[1]
        icon_y = row_y + max(0, (text_h - layout.contact_icon_size) / 2)
        _draw_lucide_pdf(pdf, LUCIDE_CONTACT[icon], row_x, icon_y, layout.contact_icon_size, to_pdf)
        pdf.setFillColor(rl_color(WHITE))
        pdf.drawString(row_x + layout.contact_icon_size + ICON_GAP, H - (row_y + contact_ascent), text)
        row_y += max(layout.contact_icon_size, text_h) + layout.contact_row_gap

    pdf.save()
    return path


def export_vector_qr_pdf(output_name: str = "shipgo-qr.pdf", *, qr_style: str = "dots") -> Path:
    """QR с визитки отдельной страницей: тот же размер в миллиметрах, вектор."""
    from reportlab.lib.colors import Color
    from reportlab.pdfgen import canvas as pdf_canvas

    fonts = load_fonts(FONT_PRESET)
    layout = compute_card_layout(fonts)
    side = layout.qr_size
    page = side * 72 / 300
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    path = OUT_DIR / output_name
    pdf = pdf_canvas.Canvas(str(path), pagesize=(page, page))
    pdf.scale(72 / 300, 72 / 300)

    def to_pdf(x: float, y: float) -> tuple[float, float]:
        return x - layout.qr_x, side - (y - layout.side_top)

    def rl_color(rgb: tuple[int, int, int]) -> Color:
        return Color(rgb[0] / 255, rgb[1] / 255, rgb[2] / 255)

    mid = (layout.side_top + side / 2) / H
    backdrop = tuple(int(VELVET_HI[i] * (1 - mid) + VELVET_LO[i] * mid) for i in range(3))
    pdf.setFillColor(rl_color(backdrop))
    pdf.rect(0, 0, side, side, stroke=0, fill=1)

    matrix, _border = qr_module_matrix()
    rows = len(matrix)
    module = side / rows
    pdf.setFillColor(rl_color(WHITE))
    for row_index, row in enumerate(matrix):
        for col_index, on in enumerate(row):
            if not on:
                continue
            if qr_style == "dots":
                inset = module * 0.13
                radius = (module - 2 * inset) / 2
                cx = layout.qr_x + col_index * module + module / 2
                cy = layout.side_top + row_index * module + module / 2
                px, py = to_pdf(cx, cy)
                pdf.circle(px, py, radius, stroke=0, fill=1)
            else:
                x0, y0 = to_pdf(layout.qr_x + col_index * module, layout.side_top + (row_index + 1) * module)
                pdf.rect(x0, y0, module, module, stroke=0, fill=1)

    logo = Image.open(LOGO_PATH).convert("RGBA")
    crop_box = logo.getbbox() or (0, 0, logo.width, logo.height)
    cropped = logo.crop(crop_box)
    fitted = load_logo_fit_box(max(8, int(side * 0.27)), max(8, int(side * 0.27)))
    logo_x = layout.plate_x + (layout.plate_side - fitted.width) / 2
    logo_y = layout.plate_y + (layout.plate_side - fitted.height) / 2
    scale_x = fitted.width / cropped.width
    scale_y = fitted.height / cropped.height

    def map_logo(px: float, py: float) -> tuple[float, float]:
        return to_pdf(logo_x + px * scale_x, logo_y + py * scale_y)

    plate_radius = logo_plate_corner_radius(layout.plate_side)
    plate_bottom = to_pdf(layout.plate_x, layout.plate_y + layout.plate_side)[1]
    pdf.saveState()
    clip = pdf.beginPath()
    clip.roundRect(layout.plate_x - layout.qr_x, plate_bottom, layout.plate_side, layout.plate_side, plate_radius)
    pdf.clipPath(clip, stroke=0, fill=0)
    pdf.setFillColor(rl_color((6, 5, 8)))
    pdf.rect(layout.plate_x - layout.qr_x, plate_bottom, layout.plate_side, layout.plate_side, stroke=0, fill=1)
    pdf.setFillColor(rl_color(WHITE))
    _draw_potrace_mask(pdf, _logo_ink_image(cropped, white=True), map_logo)
    pdf.setFillColor(rl_color((0, 0, 0)))
    _draw_potrace_mask(pdf, _logo_ink_image(cropped, white=False), map_logo)
    pdf.restoreState()
    pdf.setStrokeColor(rl_color(LOGO_PLATE_BORDER_COLOR))
    pdf.setLineWidth(LOGO_PLATE_BORDER_WIDTH)
    pdf.roundRect(
        layout.plate_x - layout.qr_x,
        plate_bottom,
        layout.plate_side,
        layout.plate_side,
        plate_radius,
        stroke=1,
        fill=0,
    )

    pdf.save()
    return path


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    print(export_card(FONT_PRESET, write_svg=True, qr_style=QR_STYLE))
    shutil.copy(OUT_DIR / OUTPUT_NAME, OUT_DIR / "shipgo-qr-square.png")
    print(OUT_DIR / "shipgo-qr-square.png")
    for style in QR_COMPARE_STYLES:
        print(
            export_card(
                FONT_PRESET,
                write_svg=False,
                qr_style=style,
                output_name=f"shipgo-qr-{style}.png",
            )
        )
    for preset in FONT_COMPARE_VARIANTS:
        if preset == FONT_PRESET:
            continue
        try:
            print(export_card(preset, write_svg=False))
        except OSError as err:
            print(f"skip font preset {preset!r}: {err}")


if __name__ == "__main__":
    main()