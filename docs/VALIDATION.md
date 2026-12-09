# Pruebas y validación

## Suites ejecutadas (v2.2.5)

1. **Motor Android WebView offline (`tests/android_offline.test.cjs`)**
   ```powershell
   .\tools\node.exe tests\android_offline.test.cjs
   ```
   - **21 comprobaciones aprobadas** usando `pdf-lib`, `pdf.js`, `JSZip`, `pdf-helpers.js` y `app.js` con red deshabilitada (`networkCalls === 0` en arranque y herramientas de documentos):
     - Validación de archivos vacíos (0 bytes), límites de tamaño (`80 MB` PDF / `25 MB` imagen), cabeceras inválidas y errores amigables en español para PDFs cifrados o dañados.
     - Geometría del editor en páginas con `CropBox` distinto de cero y rotaciones `0°`, `90°`, `180°`, `270°`.
     - Unión, extracción por rangos, división en ZIP, rotación/reordenamiento offline, marca de agua + numeración de páginas offline, recorte de márgenes offline, compresión suave y retención de buffer tras transferencia a worker de PDF.js.
     - PDF a Word (`.docx`) en texto editable con escape XML, réplica visual preservando orientación horizontal (`landscape`), y flujo OCR offline con progreso y texto en español.
     - Guardado por fragmentos (`> 1.5 MB`), rechazo por espacio insuficiente, historial con detección de archivos movidos/eliminados y sincronización/cancelación de descargas multimedia.

2. **Núcleo Python y regresiones API**
   ```powershell
   python -m unittest discover -s tests -v
   python -m tests.check_pdf
   ```
   - `unittest`: **141 pruebas aprobadas** (`OK`, incluyendo las 9 nuevas rutas API de herramientas PDF desbloqueadas: rotar, ordenar, marca de agua, numeración, proteger AES-256, desbloquear, recortar, reparar y comparar).
   - `tests.check_pdf`: **21/21 comprobaciones aprobadas**.

3. **Compilación Android Release, Lint y Firma**
   ```powershell
   gradle :app:lintRelease :app:assembleRelease --no-daemon
   apksigner.bat verify --verbose artifacts\Kiroku-Android-v2.2.5.apk
   ```
   - `lintRelease`: **0 errores**, 8 advertencias.
   - APK universal firmado generado en `artifacts/Kiroku-Android-v2.2.5.apk` y `artifacts/Kiroku-Android.apk` (`219,784,824` bytes · `209.6 MB`, SHA-256 `6d178dcadbdec0e450fcb3b462a7947410876369004100929cff1df1d8031096`), verificado con esquema v2.
   - Instalador Windows generado en `artifacts/Kiroku-Setup.exe` (`134,559,038` bytes · `128.3 MB`, SHA-256 `7590d8f81b4507c79ba85a148a7de776dcb0406af9cc09c5d6521d550957c9fc`).

## Limitación de validación pendiente

- En esta sesión no hubo dispositivo físico ni emulador conectado (`adb devices` sin dispositivos). Quedan pendientes las pruebas en hardware real: instalación y actualización sobre versión previa, gestos en WebView real, reconocimiento OCR en Android con `Tesseract4Android`, `MediaDownloadService` con red real e intents del sistema para abrir/compartir archivos.
