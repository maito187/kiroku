# Matriz de estado (v2.2.5 · Kiroku)

| Módulo | Implementación actual | Alcance pendiente |
|---|---|---|
| **PDF a Word y OCR** | Conversión de texto digital, réplica visual (con aviso no editable) y **OCR local offline** (`Tesseract4Android 4.7.0` en Español/Inglés para `.docx` y `.txt`) | Tablas complejas y escritura manuscrita requieren revisión manual |
| **Unir, Dividir, Rotar y Ordenar PDF** | Unión de 2 a 20 PDF, extracción por rangos (`1-3, 5`), separación en `.ZIP`, rotación `90°/180°/270°` y reordenamiento libre de páginas (PC y Android offline) | — |
| **Marca de agua, Numeración y Recorte PDF** | Texto con opacidad/color/posición, numeración (`X`, `X / Y`, `Página X de Y`) y recorte de márgenes `CropBox` en PC y Android offline | — |
| **Seguridad, Reparación y Comparación PDF** | Cifrado **AES-256** con contraseña, desbloqueo con clave conocida, reconstrucción `xref` para PDFs recuperables y comparación de texto página a página (`.txt` + vista previa diff) en PC | Firma digital criptográfica con certificado X.509 / PAdES |
| **Comprimir PDF** | 3 niveles (`Suave` con texto seleccionable, `Equilibrada` 130 DPI y `Máxima` 96 DPI rasterizada), progreso y cancelación | Compresión vectorial sin rasterización para imágenes embebidas pesadas |
| **PDF ↔ Imágenes** | PDF a JPG/PNG (hasta 300 DPI en PC / 200 DPI en móvil) y hasta 30 imágenes a PDF (`A4`/`Carta`/`Adaptado`) | — |
| **Editor PDF, Firma y Censura** | Zoom (`75%–250%`), modo mover/pan, añadir texto, lápiz/firma directa, resaltado, deshacer/rehacer, alineación exacta con `CropBox`/rotación, y edición/redacción real de contenido en PC | Redacción destructiva de texto nativo en Android (en móvil es superposición visual) |
| **Estudio de imágenes** | Redimensionar/Recortar/Comprimir con vista previa y proporción fija, `.ICO` (16–256 px), `PNG`/`JPG`/`WebP`/`BMP`, quitar fondo con OpenCV/color | Segmentación neuronal en fondos complejos multi-tono |
| **Video y música** | Descarga MP4/MP3 en PC y `ForegroundService` (`dataSync`) en Android con notificación, progreso, botón cancelar, reintentos y comprobación de red/espacio | Contenido privado, DRM o eliminación garantizada de marcas de agua en todos los sitios |
| **Gestión de archivos y caché** | Guardado por fragmentos (>1.5 MB), comprobación `StatFs`, nombres únicos, historial local con detección de archivos movidos/eliminados y limpieza automática de caché WebView2 en Windows | — |
| **Actualizaciones** | Consulta manual en botón cabecera conectado a GitHub Releases (`maito187/kiroku`) con verificación SHA-256 e instalador automático | — |
