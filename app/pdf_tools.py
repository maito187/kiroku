"""Herramientas adicionales de PDF: dividir, comprimir, exportar a imágenes e imágenes a PDF."""

import difflib
import io
import os
import re
import tempfile
import zipfile
from typing import Any, Callable, Dict, List, Optional, Sequence, Tuple

import pymupdf
from PIL import Image, ImageOps, UnidentifiedImageError

from app.converter import parse_page_range
from app.file_utils import open_valid_pdf as _open_valid_pdf
from app.file_utils import reserve_unique_path as _reserve_unique_path
from app.file_utils import safe_stem as _safe_stem

MAX_SPLIT_PAGES = 2000
MAX_IMAGES_TO_PDF = 30
MAX_IMAGE_EXPORT_PAGES = 150
MAX_IMAGE_PIXELS = 12_000_000


def split_pdf(
    pdf_path: str,
    output_dir: str,
    mode: str = "extract",
    page_range: Optional[str] = None,
    output_name: Optional[str] = None,
) -> Tuple[str, Dict[str, Any]]:
    """Extrae páginas elegidas a un nuevo PDF o separa cada página en un ZIP."""
    if mode not in {"extract", "each"}:
        raise ValueError("Modo de división no compatible. Usa 'extract' o 'each'.")

    destination = None
    staging = None
    completed = False

    try:
        with _open_valid_pdf(pdf_path) as source:
            total_source_pages = source.page_count
            if total_source_pages > MAX_SPLIT_PAGES:
                raise ValueError(f"El PDF supera el límite de {MAX_SPLIT_PAGES} páginas.")

            selected = parse_page_range(page_range, total_source_pages)
            page_indices = list(range(total_source_pages)) if selected is None else selected

            base_stem = _safe_stem(output_name, "documento_dividido", ".pdf" if mode == "extract" else ".zip")

            if mode == "extract":
                destination = _reserve_unique_path(output_dir, base_stem, ".pdf")
                fd, staging = tempfile.mkstemp(prefix=".split_", suffix=".tmp", dir=output_dir)
                os.close(fd)

                with pymupdf.open() as out_doc:
                    for idx in page_indices:
                        out_doc.insert_pdf(source, from_page=idx, to_page=idx, links=True, annots=True, widgets=True)
                    out_doc.save(staging, garbage=4, deflate=True)

                with pymupdf.open(staging) as check:
                    if check.page_count != len(page_indices):
                        raise ValueError("No se pudieron guardar todas las páginas extraídas.")

                os.replace(staging, destination)
                completed = True
                return destination, {
                    "output_filename": os.path.basename(destination),
                    "total_pages": len(page_indices),
                    "source_pages": total_source_pages,
                    "mode": mode,
                    "file_size": os.path.getsize(destination),
                }

            # Modo 'each': cada página en un PDF independiente dentro de un ZIP
            if base_stem.lower().endswith(".pdf"):
                base_stem = base_stem[:-4] or "paginas_separadas"

            if len(page_indices) == 1:
                destination = _reserve_unique_path(output_dir, f"{base_stem}_pag_{page_indices[0] + 1}", ".pdf")
                fd, staging = tempfile.mkstemp(prefix=".split_", suffix=".tmp", dir=output_dir)
                os.close(fd)
                idx = page_indices[0]
                with pymupdf.open() as out_doc:
                    out_doc.insert_pdf(source, from_page=idx, to_page=idx, links=True, annots=True, widgets=True)
                    out_doc.save(staging, garbage=4, deflate=True)
                os.replace(staging, destination)
                completed = True
                return destination, {
                    "output_filename": os.path.basename(destination),
                    "total_pages": 1,
                    "source_pages": total_source_pages,
                    "files_created": 1,
                    "mode": mode,
                    "file_size": os.path.getsize(destination),
                }

            destination = _reserve_unique_path(output_dir, base_stem, ".zip")
            fd, staging = tempfile.mkstemp(prefix=".splitzip_", suffix=".tmp", dir=output_dir)
            os.close(fd)

            pad = max(3, len(str(total_source_pages)))
            with zipfile.ZipFile(staging, "w", compression=zipfile.ZIP_DEFLATED) as archive:
                for idx in page_indices:
                    with pymupdf.open() as single_doc:
                        single_doc.insert_pdf(source, from_page=idx, to_page=idx, links=True, annots=True, widgets=True)
                        pdf_bytes = single_doc.tobytes(garbage=4, deflate=True)
                    entry_name = f"{base_stem}_pagina_{str(idx + 1).zfill(pad)}.pdf"
                    archive.writestr(entry_name, pdf_bytes)

            os.replace(staging, destination)
            completed = True
            return destination, {
                "output_filename": os.path.basename(destination),
                "total_pages": len(page_indices),
                "source_pages": total_source_pages,
                "files_created": len(page_indices),
                "mode": mode,
                "file_size": os.path.getsize(destination),
            }
    finally:
        if staging and os.path.exists(staging):
            os.remove(staging)
        if destination and not completed and os.path.exists(destination):
            os.remove(destination)


def _downsample_pdf_images(doc: pymupdf.Document, max_dpi: int, jpeg_quality: int) -> None:
    """Re-codifica imágenes grandes dentro del PDF preservando texto vectorial."""
    seen_xrefs = set()
    max_side = int(max_dpi * 11)  # ~11 pulgadas para página carta/A4 a max_dpi
    for page in doc:
        for img_info in page.get_images(full=True):
            xref = img_info[0]
            if xref in seen_xrefs:
                continue
            seen_xrefs.add(xref)
            try:
                extracted = doc.extract_image(xref)
                if not extracted or not extracted.get("image"):
                    continue
                if extracted.get("smask", 0) > 0:
                    continue
                raw = extracted["image"]
                with Image.open(io.BytesIO(raw)) as pil_img:
                    if pil_img.mode in ("RGBA", "LA", "P") and "transparency" in pil_img.info:
                        continue
                    w, h = pil_img.size
                    if w < 64 or h < 64:
                        continue
                    rgb = pil_img.convert("RGB")
                    if max(w, h) > max_side:
                        scale = max_side / float(max(w, h))
                        rgb = rgb.resize(
                            (max(1, int(round(w * scale))), max(1, int(round(h * scale)))),
                            Image.Resampling.LANCZOS,
                        )
                    buf = io.BytesIO()
                    rgb.save(buf, format="JPEG", quality=jpeg_quality, optimize=True)
                    new_bytes = buf.getvalue()
                    if len(new_bytes) < len(raw):
                        page.replace_image(xref, stream=new_bytes)
            except Exception:
                continue


def compress_pdf(
    pdf_path: str,
    output_dir: str,
    level: str = "medium",
    output_name: Optional[str] = None,
) -> Tuple[str, Dict[str, Any]]:
    """Reduce el peso del PDF conservando el documento legible y el original intacto."""
    if level not in {"low", "medium", "high"}:
        raise ValueError("Nivel de compresión inválido. Usa 'low', 'medium' o 'high'.")

    destination = None
    staging_lossless = None
    staging_reencoded = None
    completed = False

    try:
        original_size = os.path.getsize(pdf_path)
        clean_stem = _safe_stem(output_name, "documento_comprimido", ".pdf")
        destination = _reserve_unique_path(output_dir, clean_stem, ".pdf")

        # Paso 1: limpieza estructural sin pérdida
        with _open_valid_pdf(pdf_path) as doc:
            total_pages = doc.page_count
            fd1, staging_lossless = tempfile.mkstemp(prefix=".comp0_", suffix=".tmp", dir=output_dir)
            os.close(fd1)
            doc.save(staging_lossless, garbage=4, deflate=True, clean=True)

        best_staging = staging_lossless
        best_size = os.path.getsize(staging_lossless)

        # Paso 2: si el nivel es medium/high, optimiza imágenes embebidas si logra menor tamaño
        if level in {"medium", "high"}:
            max_dpi = 150 if level == "medium" else 105
            jpeg_quality = 75 if level == "medium" else 55
            with _open_valid_pdf(pdf_path) as doc2:
                _downsample_pdf_images(doc2, max_dpi=max_dpi, jpeg_quality=jpeg_quality)
                fd2, staging_reencoded = tempfile.mkstemp(prefix=".comp1_", suffix=".tmp", dir=output_dir)
                os.close(fd2)
                doc2.save(staging_reencoded, garbage=4, deflate=True, clean=True)
            reencoded_size = os.path.getsize(staging_reencoded)
            if reencoded_size < best_size:
                best_staging = staging_reencoded
                best_size = reencoded_size

        with pymupdf.open(best_staging) as verify:
            if verify.page_count != total_pages:
                raise ValueError("La verificación del PDF comprimido falló.")

        os.replace(best_staging, destination)
        completed = True
        final_size = os.path.getsize(destination)
        saved_bytes = max(0, original_size - final_size)
        saved_percent = round((saved_bytes / original_size) * 100.0, 1) if original_size > 0 else 0.0

        return destination, {
            "output_filename": os.path.basename(destination),
            "total_pages": total_pages,
            "original_size": original_size,
            "file_size": final_size,
            "saved_bytes": saved_bytes,
            "saved_percent": saved_percent,
            "level": level,
        }
    finally:
        for tmp in (staging_lossless, staging_reencoded):
            if tmp and os.path.exists(tmp):
                os.remove(tmp)
        if destination and not completed and os.path.exists(destination):
            os.remove(destination)


def pdf_to_images(
    pdf_path: str,
    output_dir: str,
    image_format: str = "jpg",
    dpi: int = 150,
    page_range: Optional[str] = None,
    output_name: Optional[str] = None,
) -> Tuple[str, Dict[str, Any]]:
    """Convierte cada página seleccionada del PDF en JPG o PNG (ZIP si hay varias)."""
    fmt = image_format.strip().lower()
    if fmt == "jpeg":
        fmt = "jpg"
    if fmt not in {"jpg", "png"}:
        raise ValueError("Formato de imagen inválido. Usa JPG o PNG.")
    if not 72 <= int(dpi) <= 300:
        raise ValueError("La resolución debe estar entre 72 y 300 DPI.")

    destination = None
    staging = None
    completed = False

    try:
        with _open_valid_pdf(pdf_path) as doc:
            total_pages = doc.page_count
            selected = parse_page_range(page_range, total_pages)
            page_indices = list(range(total_pages)) if selected is None else selected

            if len(page_indices) > MAX_IMAGE_EXPORT_PAGES:
                raise ValueError(
                    f"Selecciona como máximo {MAX_IMAGE_EXPORT_PAGES} páginas para exportar a imágenes."
                )

            scale = float(dpi) / 72.0
            matrix = pymupdf.Matrix(scale, scale)
            base_stem = _safe_stem(output_name, "paginas_pdf", ".zip")
            if base_stem.lower().endswith((".jpg", ".jpeg", ".png")):
                base_stem = os.path.splitext(base_stem)[0] or "paginas_pdf"

            if len(page_indices) == 1:
                ext = "." + fmt
                idx = page_indices[0]
                destination = _reserve_unique_path(output_dir, f"{base_stem}_pag_{idx + 1}", ext)
                fd, staging = tempfile.mkstemp(prefix=".pdfimg_", suffix=".tmp", dir=output_dir)
                os.close(fd)
                pix = doc[idx].get_pixmap(matrix=matrix, alpha=False)
                img_bytes = pix.tobytes("jpeg", jpg_quality=92) if fmt == "jpg" else pix.tobytes("png")
                with open(staging, "wb") as out_stream:
                    out_stream.write(img_bytes)
                os.replace(staging, destination)
                completed = True
                return destination, {
                    "output_filename": os.path.basename(destination),
                    "total_pages": 1,
                    "images_created": 1,
                    "format": fmt,
                    "dpi": int(dpi),
                    "file_size": os.path.getsize(destination),
                }

            destination = _reserve_unique_path(output_dir, base_stem, ".zip")
            fd, staging = tempfile.mkstemp(prefix=".pdfimgzip_", suffix=".tmp", dir=output_dir)
            os.close(fd)
            pad = max(3, len(str(total_pages)))
            with zipfile.ZipFile(staging, "w", compression=zipfile.ZIP_DEFLATED) as archive:
                for idx in page_indices:
                    pix = doc[idx].get_pixmap(matrix=matrix, alpha=False)
                    if fmt == "jpg":
                        img_bytes = pix.tobytes("jpeg", jpg_quality=92)
                    else:
                        img_bytes = pix.tobytes("png")
                    entry_name = f"{base_stem}_pagina_{str(idx + 1).zfill(pad)}.{fmt}"
                    archive.writestr(entry_name, img_bytes)

            os.replace(staging, destination)
            completed = True
            return destination, {
                "output_filename": os.path.basename(destination),
                "total_pages": len(page_indices),
                "images_created": len(page_indices),
                "format": fmt,
                "dpi": int(dpi),
                "file_size": os.path.getsize(destination),
            }
    finally:
        if staging and os.path.exists(staging):
            os.remove(staging)
        if destination and not completed and os.path.exists(destination):
            os.remove(destination)


def images_to_pdf(
    image_paths: Sequence[str],
    output_dir: str,
    page_size: str = "a4",
    margin: str = "small",
    output_name: Optional[str] = None,
) -> Tuple[str, Dict[str, Any]]:
    """Convierte una secuencia de imágenes en un único documento PDF."""
    if not image_paths or not 1 <= len(image_paths) <= MAX_IMAGES_TO_PDF:
        raise ValueError(f"Selecciona entre 1 y {MAX_IMAGES_TO_PDF} imágenes para crear el PDF.")
    if page_size not in {"auto", "a4", "letter"}:
        raise ValueError("Tamaño de página inválido. Usa 'auto', 'a4' o 'letter'.")
    if margin not in {"none", "small", "normal"}:
        raise ValueError("Margen inválido. Usa 'none', 'small' o 'normal'.")

    margin_pts = {"none": 0.0, "small": 24.0, "normal": 48.0}[margin]
    destination = None
    staging = None
    completed = False

    try:
        clean_stem = _safe_stem(output_name, "imagenes_a_pdf", ".pdf")
        destination = _reserve_unique_path(output_dir, clean_stem, ".pdf")
        fd, staging = tempfile.mkstemp(prefix=".imgpdf_", suffix=".tmp", dir=output_dir)
        os.close(fd)

        with pymupdf.open() as out_doc:
            for pos, img_path in enumerate(image_paths, 1):
                try:
                    with Image.open(img_path) as raw_img:
                        if raw_img.width * raw_img.height > MAX_IMAGE_PIXELS:
                            raise ValueError(
                                f"La imagen {pos} supera el máximo de 12 megapíxeles."
                            )
                        oriented = ImageOps.exif_transpose(raw_img)
                        if oriented.mode in ("RGBA", "LA") or (
                            oriented.mode == "P" and "transparency" in oriented.info
                        ):
                            rgba = oriented.convert("RGBA")
                            bg = Image.new("RGB", rgba.size, (255, 255, 255))
                            bg.paste(rgba, mask=rgba.split()[3])
                            rgb = bg
                        elif oriented.mode != "RGB":
                            rgb = oriented.convert("RGB")
                        else:
                            rgb = oriented

                        img_w, img_h = rgb.size
                        buf = io.BytesIO()
                        rgb.save(buf, format="JPEG", quality=92, optimize=True)
                        jpeg_bytes = buf.getvalue()
                except (UnidentifiedImageError, OSError, Image.DecompressionBombError) as exc:
                    raise ValueError(f"La imagen número {pos} está dañada o no es compatible.") from exc

                if page_size == "auto":
                    # Tamaño proporcional en puntos (máx ~792 pt de lado mayor si es enorme)
                    scale = min(1.0, 842.0 / max(img_w, img_h))
                    pw = max(72.0, img_w * scale) + 2 * margin_pts
                    ph = max(72.0, img_h * scale) + 2 * margin_pts
                elif page_size == "letter":
                    pw, ph = (792.0, 612.0) if img_w > img_h else (612.0, 792.0)
                else:  # a4
                    pw, ph = (842.0, 595.0) if img_w > img_h else (595.0, 842.0)

                page = out_doc.new_page(width=pw, height=ph)
                avail_w = max(10.0, pw - 2 * margin_pts)
                avail_h = max(10.0, ph - 2 * margin_pts)
                fit_scale = min(avail_w / img_w, avail_h / img_h)
                draw_w = img_w * fit_scale
                draw_h = img_h * fit_scale
                x0 = (pw - draw_w) / 2.0
                y0 = (ph - draw_h) / 2.0
                page.insert_image(pymupdf.Rect(x0, y0, x0 + draw_w, y0 + draw_h), stream=jpeg_bytes)

            out_doc.save(staging, garbage=4, deflate=True)

        with pymupdf.open(staging) as check:
            if check.page_count != len(image_paths):
                raise ValueError("No se pudieron incluir todas las imágenes en el PDF.")

        os.replace(staging, destination)
        completed = True
        return destination, {
            "output_filename": os.path.basename(destination),
            "total_pages": len(image_paths),
            "images_included": len(image_paths),
            "page_size": page_size,
            "file_size": os.path.getsize(destination),
        }
    finally:
        if staging and os.path.exists(staging):
            os.remove(staging)
        if destination and not completed and os.path.exists(destination):
            os.remove(destination)


def _atomic_pdf_transform(
    pdf_path: str,
    output_dir: str,
    default_stem: str,
    output_name: Optional[str],
    transform_fn: Callable[[pymupdf.Document], Dict[str, Any]],
    save_kwargs: Optional[Dict[str, Any]] = None,
    verify_encrypted: Optional[bool] = None,
) -> Tuple[str, Dict[str, Any]]:
    """Aplica una transformación sobre un PDF válido guardando de forma atómica."""
    destination = None
    staging = None
    completed = False
    kwargs = {"garbage": 4, "deflate": True} if save_kwargs is None else dict(save_kwargs)

    try:
        with _open_valid_pdf(pdf_path) as doc:
            extra_stats = transform_fn(doc) or {}
            clean_stem = _safe_stem(output_name, default_stem, ".pdf")
            destination = _reserve_unique_path(output_dir, clean_stem, ".pdf")
            fd, staging = tempfile.mkstemp(prefix=".pdftool_", suffix=".tmp", dir=output_dir)
            os.close(fd)
            doc.save(staging, **kwargs)

        with pymupdf.open(staging) as check:
            if verify_encrypted is True:
                if not check.needs_pass:
                    raise ValueError("No se pudo cifrar el PDF.")
            elif verify_encrypted is False and check.needs_pass:
                raise ValueError("El PDF siguió protegido con contraseña.")
            elif verify_encrypted is None and check.page_count < 1:
                raise ValueError("El PDF resultante no contiene páginas.")
            out_pages = check.page_count

        os.replace(staging, destination)
        completed = True
        stats = {
            "output_filename": os.path.basename(destination),
            "total_pages": out_pages,
            "file_size": os.path.getsize(destination),
        }
        stats.update(extra_stats)
        return destination, stats
    finally:
        if staging and os.path.exists(staging):
            os.remove(staging)
        if destination and not completed and os.path.exists(destination):
            os.remove(destination)


def rotate_pdf(
    pdf_path: str,
    output_dir: str,
    angle: int = 90,
    page_range: Optional[str] = None,
    output_name: Optional[str] = None,
) -> Tuple[str, Dict[str, Any]]:
    """Rota páginas seleccionadas del PDF en múltiplos de 90 grados."""
    if angle not in {90, 180, 270}:
        raise ValueError("El ángulo de rotación debe ser 90, 180 o 270 grados.")

    def _transform(doc: pymupdf.Document) -> Dict[str, Any]:
        selected = parse_page_range(page_range, doc.page_count)
        indices = list(range(doc.page_count)) if selected is None else selected
        for idx in indices:
            page = doc[idx]
            page.set_rotation((page.rotation + angle) % 360)
        return {"rotated_pages": len(indices), "angle": angle}

    return _atomic_pdf_transform(pdf_path, output_dir, "documento_rotado", output_name, _transform)


def _hex_to_rgb01(hex_color: str) -> Tuple[float, float, float]:
    clean = (hex_color or "#64748b").strip()
    if not re.fullmatch(r"#[0-9a-fA-F]{6}", clean):
        raise ValueError("Color inválido. Usa formato hexadecimal como #64748b.")
    return tuple(int(clean[i : i + 2], 16) / 255.0 for i in (1, 3, 5))


def watermark_pdf(
    pdf_path: str,
    output_dir: str,
    text: str,
    opacity: float = 0.25,
    font_size: int = 44,
    position: str = "diagonal",
    color_hex: str = "#64748b",
    page_range: Optional[str] = None,
    output_name: Optional[str] = None,
) -> Tuple[str, Dict[str, Any]]:
    """Inserta una marca de agua de texto en las páginas seleccionadas."""
    clean_text = (text or "").strip()
    if not clean_text or len(clean_text) > 120:
        raise ValueError("Escribe un texto de marca de agua entre 1 y 120 caracteres.")
    if not 0.05 <= float(opacity) <= 0.95:
        raise ValueError("La opacidad debe estar entre 0.05 y 0.95.")
    if not 8 <= int(font_size) <= 140:
        raise ValueError("El tamaño de fuente debe estar entre 8 y 140.")
    if position not in {"diagonal", "center", "top", "bottom"}:
        raise ValueError("Posición inválida. Usa diagonal, center, top o bottom.")
    rgb = _hex_to_rgb01(color_hex)

    def _transform(doc: pymupdf.Document) -> Dict[str, Any]:
        selected = parse_page_range(page_range, doc.page_count)
        indices = list(range(doc.page_count)) if selected is None else selected
        for idx in indices:
            page = doc[idx]
            rect = page.rect
            text_len = pymupdf.get_text_length(clean_text, fontname="helv", fontsize=font_size)
            cx = rect.x0 + rect.width / 2.0
            if position == "top":
                pt = pymupdf.Point(max(rect.x0 + 18, cx - text_len / 2.0), rect.y0 + font_size + 24)
                page.insert_text(pt, clean_text, fontname="helv", fontsize=font_size, color=rgb, fill_opacity=opacity, overlay=True)
            elif position == "bottom":
                pt = pymupdf.Point(max(rect.x0 + 18, cx - text_len / 2.0), rect.y1 - 24)
                page.insert_text(pt, clean_text, fontname="helv", fontsize=font_size, color=rgb, fill_opacity=opacity, overlay=True)
            elif position == "center":
                pt = pymupdf.Point(max(rect.x0 + 18, cx - text_len / 2.0), rect.y0 + rect.height / 2.0)
                page.insert_text(pt, clean_text, fontname="helv", fontsize=font_size, color=rgb, fill_opacity=opacity, overlay=True)
            else:
                cy = rect.y0 + rect.height / 2.0
                origin = pymupdf.Point(cx - text_len / 2.0, cy)
                morph = (pymupdf.Point(cx, cy), pymupdf.Matrix(-35))
                page.insert_text(origin, clean_text, fontname="helv", fontsize=font_size, color=rgb, fill_opacity=opacity, morph=morph, overlay=True)
        return {"watermarked_pages": len(indices)}

    return _atomic_pdf_transform(pdf_path, output_dir, "marca_agua", output_name, _transform)


def number_pages_pdf(
    pdf_path: str,
    output_dir: str,
    position: str = "bottom-right",
    start_num: int = 1,
    label_format: str = "X / Y",
    page_range: Optional[str] = None,
    output_name: Optional[str] = None,
) -> Tuple[str, Dict[str, Any]]:
    """Agrega numeración visible en cabecera o pie de cada página seleccionada."""
    allowed_pos = {"bottom-right", "bottom-center", "bottom-left", "top-right", "top-center", "top-left"}
    if position not in allowed_pos:
        raise ValueError("Posición inválida para numeración de páginas.")
    if int(start_num) < 1:
        raise ValueError("El número inicial debe ser mayor o igual a 1.")
    if label_format not in {"X", "X / Y", "Página X de Y"}:
        raise ValueError("Formato de numeración no válido.")

    def _transform(doc: pymupdf.Document) -> Dict[str, Any]:
        selected = parse_page_range(page_range, doc.page_count)
        indices = list(range(doc.page_count)) if selected is None else selected
        total_display = int(start_num) + len(indices) - 1
        fs = 11
        for offset, idx in enumerate(indices):
            page = doc[idx]
            rect = page.rect
            num = int(start_num) + offset
            if label_format == "X":
                label = str(num)
            elif label_format == "X / Y":
                label = f"{num} / {total_display}"
            else:
                label = f"Página {num} de {total_display}"
            tw = pymupdf.get_text_length(label, fontname="helv", fontsize=fs)
            if position.endswith("left"):
                x = rect.x0 + 28
            elif position.endswith("center"):
                x = rect.x0 + max(18.0, (rect.width - tw) / 2.0)
            else:
                x = max(rect.x0 + 18.0, rect.x1 - tw - 28)
            y = rect.y0 + 28 if position.startswith("top") else rect.y1 - 22
            page.insert_text(pymupdf.Point(x, y), label, fontname="helv", fontsize=fs, color=(0.25, 0.28, 0.35), overlay=True)
        return {"numbered_pages": len(indices)}

    return _atomic_pdf_transform(pdf_path, output_dir, "numerado", output_name, _transform)


def protect_pdf(
    pdf_path: str,
    output_dir: str,
    password: str,
    owner_password: Optional[str] = None,
    output_name: Optional[str] = None,
) -> Tuple[str, Dict[str, Any]]:
    """Cifra un PDF con contraseña AES-256."""
    pw = (password or "").strip()
    if len(pw) < 4 or len(pw) > 128:
        raise ValueError("La contraseña debe tener entre 4 y 128 caracteres.")
    owner = (owner_password or pw).strip() or pw

    return _atomic_pdf_transform(
        pdf_path,
        output_dir,
        "protegido",
        output_name,
        lambda _doc: {"protected": True},
        save_kwargs={
            "garbage": 4,
            "deflate": True,
            "encryption": pymupdf.PDF_ENCRYPT_AES_256,
            "user_pw": pw,
            "owner_pw": owner,
        },
        verify_encrypted=True,
    )


def unlock_pdf(
    pdf_path: str,
    output_dir: str,
    password: str = "",
    output_name: Optional[str] = None,
) -> Tuple[str, Dict[str, Any]]:
    """Quita la contraseña de un PDF cifrado usando la clave proporcionada."""
    destination = None
    staging = None
    completed = False
    try:
        try:
            doc = pymupdf.open(pdf_path)
        except (OSError, RuntimeError, ValueError) as exc:
            raise ValueError("No se pudo abrir el archivo PDF. Verifica que no esté dañado.") from exc

        with doc:
            if not doc.is_pdf:
                raise ValueError("El archivo seleccionado no es un PDF válido.")
            if doc.needs_pass:
                if not password:
                    raise ValueError("Ingresa la contraseña del PDF para desbloquearlo.")
                if doc.authenticate(password) == 0:
                    raise ValueError("Contraseña incorrecta. Verifica la clave e inténtalo de nuevo.")
            if doc.page_count == 0:
                raise ValueError("El PDF no contiene páginas.")

            clean_stem = _safe_stem(output_name, "desbloqueado", ".pdf")
            destination = _reserve_unique_path(output_dir, clean_stem, ".pdf")
            fd, staging = tempfile.mkstemp(prefix=".unlock_", suffix=".tmp", dir=output_dir)
            os.close(fd)
            doc.save(staging, garbage=4, deflate=True, encryption=pymupdf.PDF_ENCRYPT_NONE)

        with pymupdf.open(staging) as check:
            if check.needs_pass:
                raise ValueError("No se pudo eliminar la protección del documento.")
            out_pages = check.page_count

        os.replace(staging, destination)
        completed = True
        return destination, {
            "output_filename": os.path.basename(destination),
            "total_pages": out_pages,
            "file_size": os.path.getsize(destination),
            "unlocked": True,
        }
    finally:
        if staging and os.path.exists(staging):
            os.remove(staging)
        if destination and not completed and os.path.exists(destination):
            os.remove(destination)


def reorder_pdf(
    pdf_path: str,
    output_dir: str,
    page_order: str,
    output_name: Optional[str] = None,
) -> Tuple[str, Dict[str, Any]]:
    """Reordena, duplica o filtra páginas según la secuencia indicada (ej. '3, 1-2' o 'reverse')."""
    raw = (page_order or "").strip()
    if not raw:
        raise ValueError("Indica el nuevo orden de páginas (por ejemplo: 3, 1-2 o 'reverse').")

    destination = None
    staging = None
    completed = False
    try:
        with _open_valid_pdf(pdf_path) as source:
            total = source.page_count
            if raw.lower() == "reverse":
                indices = list(range(total - 1, -1, -1))
            else:
                indices: List[int] = []
                for token in raw.split(","):
                    part = token.strip()
                    if not part:
                        raise ValueError("Formato inválido. Usa números y rangos separados por coma (ej. 3, 1-2).")
                    if "-" in part:
                        pieces = part.split("-", 1)
                        if not (pieces[0].strip().isdigit() and pieces[1].strip().isdigit()):
                            raise ValueError("Rango inválido en orden de páginas.")
                        a, b = int(pieces[0].strip()), int(pieces[1].strip())
                        if a < 1 or b < 1 or a > total or b > total:
                            raise ValueError(f"Las páginas deben estar entre 1 y {total}.")
                        step = 1 if a <= b else -1
                        for p in range(a, b + step, step):
                            indices.append(p - 1)
                    else:
                        if not part.isdigit():
                            raise ValueError("Usa solo números de página o rangos (ej. 3, 1-2).")
                        p = int(part)
                        if p < 1 or p > total:
                            raise ValueError(f"Las páginas deben estar entre 1 y {total}.")
                        indices.append(p - 1)

            if not indices or len(indices) > MAX_SPLIT_PAGES:
                raise ValueError(f"El documento resultante debe tener entre 1 y {MAX_SPLIT_PAGES} páginas.")

            clean_stem = _safe_stem(output_name, "reordenado", ".pdf")
            destination = _reserve_unique_path(output_dir, clean_stem, ".pdf")
            fd, staging = tempfile.mkstemp(prefix=".reorder_", suffix=".tmp", dir=output_dir)
            os.close(fd)
            with pymupdf.open() as out_doc:
                for idx in indices:
                    out_doc.insert_pdf(source, from_page=idx, to_page=idx, links=True, annots=True, widgets=True)
                out_doc.save(staging, garbage=4, deflate=True)

        with pymupdf.open(staging) as check:
            if check.page_count != len(indices):
                raise ValueError("No se pudieron copiar todas las páginas en el orden solicitado.")

        os.replace(staging, destination)
        completed = True
        return destination, {
            "output_filename": os.path.basename(destination),
            "total_pages": len(indices),
            "file_size": os.path.getsize(destination),
        }
    finally:
        if staging and os.path.exists(staging):
            os.remove(staging)
        if destination and not completed and os.path.exists(destination):
            os.remove(destination)


def crop_pdf(
    pdf_path: str,
    output_dir: str,
    top_pct: float = 5.0,
    right_pct: float = 5.0,
    bottom_pct: float = 5.0,
    left_pct: float = 5.0,
    page_range: Optional[str] = None,
    output_name: Optional[str] = None,
) -> Tuple[str, Dict[str, Any]]:
    """Recorta los márgenes exteriores de las páginas seleccionadas por porcentaje."""
    vals = [float(top_pct), float(right_pct), float(bottom_pct), float(left_pct)]
    if any(v < 0.0 or v > 40.0 for v in vals):
        raise ValueError("Cada margen de recorte debe estar entre 0% y 40%.")
    if left_pct + right_pct >= 85.0 or top_pct + bottom_pct >= 85.0:
        raise ValueError("El recorte combinado no puede superar el 85% de la página.")

    def _transform(doc: pymupdf.Document) -> Dict[str, Any]:
        selected = parse_page_range(page_range, doc.page_count)
        indices = list(range(doc.page_count)) if selected is None else selected
        for idx in indices:
            page = doc[idx]
            box = page.cropbox
            dx0 = box.width * (left_pct / 100.0)
            dx1 = box.width * (right_pct / 100.0)
            dy0 = box.height * (top_pct / 100.0)
            dy1 = box.height * (bottom_pct / 100.0)
            new_box = pymupdf.Rect(box.x0 + dx0, box.y0 + dy0, box.x1 - dx1, box.y1 - dy1)
            page.set_cropbox(new_box)
        return {"cropped_pages": len(indices)}

    return _atomic_pdf_transform(pdf_path, output_dir, "recortado", output_name, _transform)


def repair_pdf(
    pdf_path: str,
    output_dir: str,
    output_name: Optional[str] = None,
) -> Tuple[str, Dict[str, Any]]:
    """Intenta reconstruir la tabla de referencias y páginas de un PDF dañado."""
    destination = None
    staging = None
    completed = False
    try:
        try:
            source = pymupdf.open(pdf_path)
        except (OSError, RuntimeError, ValueError) as exc:
            raise ValueError("El archivo está demasiado dañado o no tiene estructura PDF recuperable.") from exc

        with source:
            if not source.is_pdf or source.page_count == 0:
                raise ValueError("No se encontraron páginas recuperables en este archivo.")
            if source.needs_pass:
                raise ValueError("El PDF está protegido con contraseña. Desbloquéalo antes de repararlo.")

            clean_stem = _safe_stem(output_name, "reparado", ".pdf")
            destination = _reserve_unique_path(output_dir, clean_stem, ".pdf")
            fd, staging = tempfile.mkstemp(prefix=".repair_", suffix=".tmp", dir=output_dir)
            os.close(fd)

            with pymupdf.open() as rebuilt:
                for idx in range(source.page_count):
                    rebuilt.insert_pdf(source, from_page=idx, to_page=idx)
                rebuilt.save(staging, garbage=4, deflate=True, clean=True)

        with pymupdf.open(staging) as check:
            if check.page_count < 1:
                raise ValueError("No se pudieron recuperar páginas válidas.")
            out_pages = check.page_count

        os.replace(staging, destination)
        completed = True
        return destination, {
            "output_filename": os.path.basename(destination),
            "total_pages": out_pages,
            "file_size": os.path.getsize(destination),
        }
    finally:
        if staging and os.path.exists(staging):
            os.remove(staging)
        if destination and not completed and os.path.exists(destination):
            os.remove(destination)


def compare_pdf(
    pdf_a_path: str,
    pdf_b_path: str,
    output_dir: str,
    name_a: str = "Archivo A",
    name_b: str = "Archivo B",
    output_name: Optional[str] = None,
) -> Tuple[str, Dict[str, Any]]:
    """Compara el texto página por página entre dos PDFs y genera un informe .txt."""
    destination = None
    staging = None
    completed = False
    try:
        with _open_valid_pdf(pdf_a_path, position=1) as doc_a, _open_valid_pdf(pdf_b_path, position=2) as doc_b:
            pages_a = doc_a.page_count
            pages_b = doc_b.page_count
            max_pages = max(pages_a, pages_b)
            report_lines: List[str] = [
                f"Comparación de PDF — Kiroku",
                f"Archivo A: {name_a} ({pages_a} páginas)",
                f"Archivo B: {name_b} ({pages_b} páginas)",
                "=" * 60,
                "",
            ]
            changed_pages: List[int] = []
            preview_diffs: List[str] = []

            for idx in range(max_pages):
                lines_a = doc_a[idx].get_text("text").splitlines() if idx < pages_a else []
                lines_b = doc_b[idx].get_text("text").splitlines() if idx < pages_b else []
                diff = list(
                    difflib.unified_diff(
                        lines_a,
                        lines_b,
                        fromfile=f"{name_a} (pág. {idx + 1})",
                        tofile=f"{name_b} (pág. {idx + 1})",
                        lineterm="",
                    )
                )
                if diff:
                    changed_pages.append(idx + 1)
                    report_lines.append(f"--- Página {idx + 1} ---")
                    report_lines.extend(diff)
                    report_lines.append("")
                    for entry in diff:
                        if len(preview_diffs) < 40 and entry and not entry.startswith(("+++", "---", "@@")):
                            preview_diffs.append(f"Pág. {idx + 1}: {entry[:140]}")

            if not changed_pages:
                report_lines.append("Sin diferencias de texto detectadas entre ambos documentos.")

        clean_stem = _safe_stem(output_name, "comparacion_pdf", ".txt")
        destination = _reserve_unique_path(output_dir, clean_stem, ".txt")
        fd, staging = tempfile.mkstemp(prefix=".cmp_", suffix=".tmp", dir=output_dir)
        os.close(fd)
        with open(staging, "w", encoding="utf-8") as out:
            out.write("\n".join(report_lines))
        os.replace(staging, destination)
        completed = True
        return destination, {
            "output_filename": os.path.basename(destination),
            "pages_a": pages_a,
            "pages_b": pages_b,
            "changed_pages": changed_pages,
            "total_pages": max_pages,
            "identical": len(changed_pages) == 0,
            "preview_diffs": preview_diffs,
            "file_size": os.path.getsize(destination),
        }
    finally:
        if staging and os.path.exists(staging):
            os.remove(staging)
        if destination and not completed and os.path.exists(destination):
            os.remove(destination)
