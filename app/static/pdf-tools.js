/* ============================================================
   Kiroku - Suite de Herramientas PDF Desbloqueadas y Actualizador
   ============================================================ */
(() => {
    function init() {
        if (!window.DocuMorph || init.ready) return;
        init.ready = true;

        const api = window.DocuMorph;
        const container = document.getElementById('pdfToolsView');
        if (!container) return;

        const TOOL_META = {
            split: {
                title: 'Dividir PDF', tab: 'Dividir', mode: 'uploaded',
                pill: 'Extraer páginas o separar documentos',
                heading: 'Divide un <span class="gradient-text-red">PDF</span> por rangos o páginas sueltas',
                desc: 'Extrae solo las páginas que necesitas en un nuevo PDF o separa cada página en archivos individuales dentro de un ZIP.',
                accept: '.pdf', multiple: false, cta: 'Dividir PDF ahora',
            },
            compress: {
                title: 'Comprimir PDF', tab: 'Comprimir', mode: 'uploaded',
                pill: 'Optimización inteligente sin perder lectura',
                heading: 'Reduce el peso de tu <span class="gradient-text-blue">PDF</span> al instante',
                desc: 'Limpia objetos redundantes y optimiza imágenes incrustadas conservando el archivo original intacto.',
                accept: '.pdf', multiple: false, cta: 'Comprimir PDF ahora',
            },
            'pdf-to-images': {
                title: 'PDF a Imágenes', tab: 'PDF a JPG/PNG', mode: 'uploaded',
                pill: 'Exportación nítida a JPG o PNG',
                heading: 'Convierte páginas <span class="gradient-text-red">PDF</span> en imágenes <span class="gradient-text-blue">JPG / PNG</span>',
                desc: 'Exporta una página concreta o todas las páginas en alta resolución (hasta 300 DPI) en un paquete ZIP.',
                accept: '.pdf', multiple: false, cta: 'Exportar páginas a imágenes',
            },
            'images-to-pdf': {
                title: 'Imágenes a PDF', tab: 'JPG/PNG a PDF', mode: 'images',
                pill: 'JPG, PNG, WebP, BMP o TIFF en un solo PDF',
                heading: 'Une tus <span class="gradient-text-blue">imágenes</span> en un documento <span class="gradient-text-red">PDF</span>',
                desc: 'Ordena hasta 30 fotos o capturas, elige tamaño de página y márgenes y genera un PDF listo para compartir.',
                accept: '.png,.jpg,.jpeg,.webp,.bmp,.gif,.tif,.tiff', multiple: true, cta: 'Crear PDF con las imágenes',
            },
            rotate: {
                title: 'Rotar PDF', tab: 'Rotar', mode: 'uploaded',
                pill: 'Rotación vectorial sin pérdida',
                heading: 'Gira las páginas de tu <span class="gradient-text-red">PDF</span> a tu gusto',
                desc: 'Rota todas las páginas o un rango específico en 90°, 180° o 270° conservando texto e imágenes intactos.',
                accept: '.pdf', multiple: false, cta: 'Rotar PDF ahora',
            },
            reorder: {
                title: 'Ordenar PDF', tab: 'Ordenar', mode: 'uploaded',
                pill: 'Reorganización e inversión de páginas',
                heading: 'Reordena o invierte las páginas de tu <span class="gradient-text-blue">PDF</span>',
                desc: 'Escribe el nuevo orden (ej. 3, 1-2, 5) o invierte el documento completo de fin a inicio.',
                accept: '.pdf', multiple: false, cta: 'Guardar nuevo orden',
            },
            watermark: {
                title: 'Marca de agua', tab: 'Marca de agua', mode: 'uploaded',
                pill: 'Sello de texto personalizable',
                heading: 'Estampa una <span class="gradient-text-red">marca de agua</span> sobre tu PDF',
                desc: 'Configura texto, posición (diagonal, centrada, cabecera o pie), transparencia, color y tamaño.',
                accept: '.pdf', multiple: false, cta: 'Aplicar marca de agua',
            },
            'page-numbers': {
                title: 'Números de página', tab: 'Numerar', mode: 'uploaded',
                pill: 'Numeración automática limpia',
                heading: 'Añade <span class="gradient-text-blue">números de página</span> a tu PDF',
                desc: 'Elige esquina o centro en pie o cabecera, número inicial y estilo de numeración.',
                accept: '.pdf', multiple: false, cta: 'Numerar páginas',
            },
            protect: {
                title: 'Proteger PDF', tab: 'Proteger', mode: 'uploaded',
                pill: 'Cifrado local fuerte AES-256',
                heading: 'Protege tu <span class="gradient-text-blue">PDF</span> con contraseña',
                desc: 'Cifra el documento localmente con AES-256 para impedir su apertura sin autorización.',
                accept: '.pdf', multiple: false, cta: 'Cifrar y proteger PDF',
            },
            unlock: {
                title: 'Desbloquear PDF', tab: 'Desbloquear', mode: 'direct_single',
                pill: 'Eliminación local de contraseña',
                heading: 'Quita la contraseña de tu <span class="gradient-text-red">PDF</span> protegido',
                desc: 'Introduce la clave actual del archivo para guardar una copia desbloqueada lista para editar.',
                accept: '.pdf', multiple: false, cta: 'Desbloquear PDF',
            },
            crop: {
                title: 'Recortar PDF', tab: 'Recortar', mode: 'uploaded',
                pill: 'Ajuste limpio de márgenes',
                heading: 'Recorta los márgenes de tu <span class="gradient-text-red">PDF</span>',
                desc: 'Ajusta el encuadre superior, inferior y lateral en porcentaje manteniendo el contenido vectorial.',
                accept: '.pdf', multiple: false, cta: 'Recortar márgenes',
            },
            repair: {
                title: 'Reparar PDF', tab: 'Reparar', mode: 'direct_single',
                pill: 'Reconstrucción de referencias XRef y flujos',
                heading: 'Repara y limpia un <span class="gradient-text-blue">PDF</span> dañado',
                desc: 'Reconstruye la estructura interna y tabla de referencias cuando el archivo tenga páginas recuperables.',
                accept: '.pdf', multiple: false, cta: 'Reparar PDF ahora',
            },
            compare: {
                title: 'Comparar PDF', tab: 'Comparar', mode: 'compare',
                pill: 'Análisis de diferencias página por página',
                heading: 'Compara dos documentos <span class="gradient-text-blue">PDF</span>',
                desc: 'Detecta cambios de texto entre dos versiones de un PDF y descarga un informe completo de diferencias.',
                accept: '.pdf', multiple: true, cta: 'Comparar ambos PDF',
            },
        };

        let activeTool = 'split';
        let uploadedPdf = null;
        let rawPdfFile = null;
        let compareFiles = [];
        let imageFiles = [];
        let splitMode = 'extract';
        let compressLevel = 'medium';
        let exportFmt = 'jpg';
        let isBusy = false;

        function resetState() {
            uploadedPdf = null;
            rawPdfFile = null;
            compareFiles = [];
            imageFiles.forEach(x => URL.revokeObjectURL(x.previewUrl));
            imageFiles = [];
        }

        function renderShell() {
            const meta = TOOL_META[activeTool];
            const tabsHtml = Object.entries(TOOL_META)
                .map(([key, item]) => `<button type="button" class="pdf-tool-tab ${activeTool === key ? 'active' : ''}" data-pt-tool="${key}">${api.escapeHtml(item.tab)}</button>`)
                .join('');
            const dropTitle = meta.mode === 'images'
                ? 'Toca o arrastra tus imágenes aquí'
                : meta.mode === 'compare'
                    ? 'Selecciona los 2 archivos PDF a comparar'
                    : 'Toca o arrastra tu archivo PDF aquí';
            const dropSub = meta.mode === 'images'
                ? 'Hasta 30 imágenes · PNG, JPG, WebP, BMP, TIFF · máx. 50 MB c/u'
                : meta.mode === 'compare'
                    ? 'Elige 2 documentos PDF (Versión A y Versión B) · máx. 50 MB c/u'
                    : 'Máximo 50 MB · Procesamiento 100% privado en tu equipo';

            container.innerHTML = `
                <div class="converter-top-bar">
                    <button class="btn-back-tools" id="ptBackBtn" type="button">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg>
                        <span>Todas las herramientas</span>
                    </button>
                    <div class="pdf-tools-switcher" role="tablist" aria-label="Herramientas PDF">${tabsHtml}</div>
                    <div class="active-tool-indicator">
                        <span class="live-status-dot"></span>
                        <span>Herramienta: <strong>${api.escapeHtml(meta.title)}</strong></span>
                    </div>
                </div>

                <section class="hero-section">
                    <div class="pill-badge">
                        <span class="badge-dot"></span>
                        <span>${api.escapeHtml(meta.pill)}</span>
                    </div>
                    <h1 class="hero-title">${meta.heading}</h1>
                    <p class="hero-desc">${api.escapeHtml(meta.desc)}</p>
                </section>

                <section class="converter-card" id="ptDropzoneCard">
                    <div class="dropzone" id="ptDropzone" role="button" tabindex="0">
                        <input type="file" id="ptFileInput" accept="${meta.accept}" ${meta.multiple ? 'multiple' : ''} class="file-input-hidden" tabindex="-1">
                        <div class="dropzone-visual">
                            <div class="icon-orb orb-pdf">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                                    <polyline points="14 2 14 8 20 8"></polyline>
                                </svg>
                            </div>
                        </div>
                        <h2 class="dropzone-heading">${dropTitle}</h2>
                        <p class="dropzone-sub">${dropSub}</p>
                    </div>
                </section>

                <section class="queue-section studio-workspace" id="ptWorkspace" style="display: none;">
                    <div class="workspace-canvas" id="ptCanvasArea"></div>
                    <aside class="workspace-sidebar">
                        <div class="sidebar-top" id="ptSidebarControls"></div>
                        <div class="sidebar-action-wrap">
                            <button class="btn-convert-gradient" id="ptExecuteBtn" type="button">
                                <span class="btn-convert-sparkle">✦</span>
                                <span id="ptExecuteLabel">${api.escapeHtml(meta.cta)}</span>
                                <svg class="convert-arrow-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                                    <line x1="5" y1="12" x2="19" y2="12"></line>
                                    <polyline points="12 5 19 12 12 19"></polyline>
                                </svg>
                            </button>
                        </div>
                    </aside>
                </section>

                <section class="results-section" id="ptResultsSection" style="display: none;"></section>
            `;

            bindShellEvents();
            refreshWorkspace();
        }

        function bindShellEvents() {
            document.getElementById('ptBackBtn')?.addEventListener('click', () => {
                if (!isBusy) api.switchView('catalog');
            });

            container.querySelectorAll('[data-pt-tool]').forEach(btn => {
                btn.addEventListener('click', () => {
                    if (isBusy) return;
                    const nextTool = btn.getAttribute('data-pt-tool');
                    if (nextTool && nextTool !== activeTool) openTool(nextTool);
                });
            });

            const dropzone = document.getElementById('ptDropzone');
            const input = document.getElementById('ptFileInput');
            if (dropzone && input) {
                dropzone.addEventListener('click', (e) => {
                    if (e.target !== input) input.click();
                });
                dropzone.addEventListener('keydown', (e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        input.click();
                    }
                });
                dropzone.addEventListener('dragover', (e) => {
                    e.preventDefault();
                    dropzone.classList.add('drag-active');
                });
                dropzone.addEventListener('dragleave', () => dropzone.classList.remove('drag-active'));
                dropzone.addEventListener('drop', (e) => {
                    e.preventDefault();
                    dropzone.classList.remove('drag-active');
                    if (e.dataTransfer?.files?.length) handleSelectedFiles(e.dataTransfer.files);
                });
                input.addEventListener('change', () => {
                    if (input.files?.length) {
                        handleSelectedFiles(input.files);
                        input.value = '';
                    }
                });
            }

            document.getElementById('ptExecuteBtn')?.addEventListener('click', executeActiveTool);
        }

        async function handleSelectedFiles(fileList) {
            const files = Array.from(fileList);
            if (!files.length) return;
            const meta = TOOL_META[activeTool];

            if (meta.mode === 'images') {
                const validImgs = files.filter(f => /\.(png|jpe?g|webp|bmp|gif|tiff?)$/i.test(f.name) || f.type.startsWith('image/'));
                if (!validImgs.length) {
                    api.showToast('Selecciona imágenes válidas (PNG, JPG, WebP, BMP, TIFF).', 'error');
                    return;
                }
                for (const f of validImgs) {
                    if (imageFiles.length >= 30) {
                        api.showToast('Máximo 30 imágenes por documento PDF.', 'info');
                        break;
                    }
                    if (f.size > 50 * 1024 * 1024) {
                        api.showToast(`${f.name} supera el límite de 50 MB.`, 'error');
                        continue;
                    }
                    imageFiles.push({ file: f, previewUrl: URL.createObjectURL(f) });
                }
                refreshWorkspace();
                return;
            }

            if (meta.mode === 'compare') {
                for (const f of files) {
                    if (!f.name.toLowerCase().endsWith('.pdf')) {
                        api.showToast('Selecciona únicamente archivos PDF (.pdf).', 'error');
                        continue;
                    }
                    if (f.size > 50 * 1024 * 1024) {
                        api.showToast(`${f.name} supera el límite de 50 MB.`, 'error');
                        continue;
                    }
                    if (compareFiles.length < 2) compareFiles.push(f);
                    else compareFiles[1] = f;
                }
                if (compareFiles.length === 1) {
                    api.showToast('Archivo A cargado. Selecciona ahora el segundo PDF (Archivo B).', 'info');
                }
                refreshWorkspace();
                return;
            }

            const pdfFile = files[0];
            if (!pdfFile.name.toLowerCase().endsWith('.pdf')) {
                api.showToast('Selecciona un archivo PDF (.pdf).', 'error');
                return;
            }
            if (pdfFile.size > 50 * 1024 * 1024) {
                api.showToast('El PDF supera el límite de 50 MB.', 'error');
                return;
            }

            if (meta.mode === 'direct_single') {
                rawPdfFile = pdfFile;
                refreshWorkspace();
                api.showToast('Archivo listo para procesar.', 'success');
                return;
            }

            const formData = new FormData();
            formData.append('files', pdfFile);
            api.showToast('Analizando PDF...', 'info');

            try {
                const res = await api.secureFetch('/api/upload', { method: 'POST', body: formData });
                if (!res.ok) {
                    const err = await res.json().catch(() => ({}));
                    throw new Error(err.detail || 'Error al subir el PDF');
                }
                const data = await res.json();
                const info = (data.files || [])[0];
                if (!info || info.error) {
                    throw new Error(info ? info.error : 'No se pudo leer el PDF');
                }
                uploadedPdf = info;
                refreshWorkspace();
                api.showToast(`PDF listo (${info.total_pages} páginas)`, 'success');
            } catch (err) {
                api.showToast(err.message, 'error');
            }
        }

        function refreshWorkspace() {
            const dropCard = document.getElementById('ptDropzoneCard');
            const workspace = document.getElementById('ptWorkspace');
            const results = document.getElementById('ptResultsSection');
            const canvasArea = document.getElementById('ptCanvasArea');
            const controls = document.getElementById('ptSidebarControls');
            if (!dropCard || !workspace || !canvasArea || !controls) return;

            const meta = TOOL_META[activeTool];
            const hasData = meta.mode === 'images'
                ? imageFiles.length > 0
                : meta.mode === 'compare'
                    ? compareFiles.length > 0
                    : meta.mode === 'direct_single'
                        ? Boolean(rawPdfFile)
                        : Boolean(uploadedPdf);

            dropCard.style.display = hasData ? 'none' : 'block';
            workspace.style.display = hasData ? 'grid' : 'none';
            if (results) results.style.display = 'none';
            if (!hasData) return;

            if (meta.mode === 'images') {
                canvasArea.innerHTML = `
                    <div class="workspace-top-bar">
                        <div class="canvas-status-chip">
                            <span class="status-pulse-dot"></span>
                            <span class="status-text">${imageFiles.length} ${imageFiles.length === 1 ? 'imagen lista' : 'imágenes listas'}</span>
                        </div>
                        <div class="workspace-top-actions">
                            <button type="button" class="btn-workspace-add" id="ptAddImagesBtn">+ Añadir más</button>
                            <button type="button" class="btn-workspace-clear" id="ptClearImagesBtn">Limpiar</button>
                        </div>
                    </div>
                    <div class="pt-images-grid">
                        ${imageFiles.map((item, idx) => `
                            <div class="pt-img-card">
                                <img src="${item.previewUrl}" alt="${api.escapeHtml(item.file.name)}">
                                <div class="pt-img-name" title="${api.escapeHtml(item.file.name)}">${idx + 1}. ${api.escapeHtml(item.file.name)}</div>
                                <div class="pt-img-actions">
                                    <button type="button" class="pt-img-btn" data-img-up="${idx}" ${idx === 0 ? 'disabled' : ''}>↑</button>
                                    <button type="button" class="pt-img-btn" data-img-down="${idx}" ${idx === imageFiles.length - 1 ? 'disabled' : ''}>↓</button>
                                    <button type="button" class="pt-img-btn danger" data-img-del="${idx}">✕</button>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                `;
                document.getElementById('ptAddImagesBtn')?.addEventListener('click', () => document.getElementById('ptFileInput')?.click());
                document.getElementById('ptClearImagesBtn')?.addEventListener('click', () => { resetState(); refreshWorkspace(); });
                canvasArea.querySelectorAll('[data-img-up]').forEach(btn => btn.addEventListener('click', () => {
                    const idx = Number(btn.getAttribute('data-img-up'));
                    if (idx > 0) { [imageFiles[idx - 1], imageFiles[idx]] = [imageFiles[idx], imageFiles[idx - 1]]; refreshWorkspace(); }
                }));
                canvasArea.querySelectorAll('[data-img-down]').forEach(btn => btn.addEventListener('click', () => {
                    const idx = Number(btn.getAttribute('data-img-down'));
                    if (idx < imageFiles.length - 1) { [imageFiles[idx + 1], imageFiles[idx]] = [imageFiles[idx], imageFiles[idx + 1]]; refreshWorkspace(); }
                }));
                canvasArea.querySelectorAll('[data-img-del]').forEach(btn => btn.addEventListener('click', () => {
                    const idx = Number(btn.getAttribute('data-img-del'));
                    const [removed] = imageFiles.splice(idx, 1);
                    if (removed) URL.revokeObjectURL(removed.previewUrl);
                    refreshWorkspace();
                }));
                controls.innerHTML = `
                    <h2 class="sidebar-main-title">Imágenes a PDF</h2>
                    <div class="pt-field-row">
                        <label for="ptImgPageSize">Tamaño de página</label>
                        <select id="ptImgPageSize" class="pt-select">
                            <option value="a4" selected>A4 (estándar)</option>
                            <option value="letter">Carta (Letter)</option>
                            <option value="auto">Adaptar al tamaño de cada foto</option>
                        </select>
                    </div>
                    <div class="pt-field-row">
                        <label for="ptImgMargin">Margen</label>
                        <select id="ptImgMargin" class="pt-select">
                            <option value="small" selected>Margen pequeño</option>
                            <option value="none">Sin margen (borde completo)</option>
                            <option value="normal">Margen amplio</option>
                        </select>
                    </div>
                    <div class="pt-field-row">
                        <label for="ptOutputName">Nombre del archivo final</label>
                        <input type="text" id="ptOutputName" class="custom-text-input" value="imagenes_unidas.pdf">
                    </div>
                `;
                return;
            }

            if (meta.mode === 'compare') {
                canvasArea.innerHTML = `
                    <div class="workspace-top-bar">
                        <div class="canvas-status-chip">
                            <span class="status-pulse-dot"></span>
                            <span class="status-text">${compareFiles.length} / 2 PDF seleccionados</span>
                        </div>
                        <div class="workspace-top-actions">
                            <button type="button" class="btn-workspace-add" id="ptAddCompareBtn">${compareFiles.length < 2 ? '+ Elegir segundo PDF' : 'Cambiar segundo PDF'}</button>
                            <button type="button" class="btn-workspace-clear" id="ptClearCompareBtn">Limpiar</button>
                        </div>
                    </div>
                    <div style="display:grid;gap:12px;">
                        ${[0, 1].map(i => {
                            const f = compareFiles[i];
                            return `<div class="pt-doc-preview-card">
                                <div class="pt-doc-meta">
                                    <h3>Archivo ${i === 0 ? 'A (Base)' : 'B (Comparado)'}: ${f ? api.escapeHtml(f.name) : 'Pendiente de seleccionar'}</h3>
                                    <p>${f ? `⚖️ ${api.formatBytes(f.size)}` : 'Pulsa "+ Elegir segundo PDF" para añadirlo.'}</p>
                                </div>
                            </div>`;
                        }).join('')}
                    </div>
                `;
                document.getElementById('ptAddCompareBtn')?.addEventListener('click', () => document.getElementById('ptFileInput')?.click());
                document.getElementById('ptClearCompareBtn')?.addEventListener('click', () => { resetState(); refreshWorkspace(); });
                controls.innerHTML = `
                    <h2 class="sidebar-main-title">Comparar PDF</h2>
                    <p class="sidebar-subtitle">Compara el texto página por página entre ambos documentos.</p>
                    <div class="pt-field-row">
                        <label for="ptOutputName">Nombre del informe (.txt)</label>
                        <input type="text" id="ptOutputName" class="custom-text-input" value="comparacion_pdf.txt">
                    </div>
                `;
                return;
            }

            if (meta.mode === 'direct_single') {
                const stem = rawPdfFile.name.replace(/\.pdf$/i, '');
                canvasArea.innerHTML = `
                    <div class="workspace-top-bar">
                        <div class="canvas-status-chip">
                            <span class="status-pulse-dot"></span>
                            <span class="status-text">Archivo seleccionado</span>
                        </div>
                        <div class="workspace-top-actions">
                            <button type="button" class="btn-workspace-add" id="ptReplaceDirectBtn">Cambiar PDF</button>
                        </div>
                    </div>
                    <div class="pt-doc-preview-card">
                        <div class="pt-doc-meta">
                            <h3>${api.escapeHtml(rawPdfFile.name)}</h3>
                            <p>⚖️ Tamaño: ${api.formatBytes(rawPdfFile.size)}</p>
                        </div>
                    </div>
                `;
                document.getElementById('ptReplaceDirectBtn')?.addEventListener('click', () => { resetState(); refreshWorkspace(); });
                if (activeTool === 'unlock') {
                    controls.innerHTML = `
                        <h2 class="sidebar-main-title">Desbloquear PDF</h2>
                        <div class="pt-field-row">
                            <label for="ptUnlockPass">Contraseña actual del PDF</label>
                            <input type="password" id="ptUnlockPass" class="custom-text-input" placeholder="Introduce la clave para abrirlo">
                        </div>
                        <div class="pt-field-row">
                            <label for="ptOutputName">Nombre de salida</label>
                            <input type="text" id="ptOutputName" class="custom-text-input" value="${api.escapeHtml(stem + '_desbloqueado.pdf')}">
                        </div>
                    `;
                } else {
                    controls.innerHTML = `
                        <h2 class="sidebar-main-title">Reparar PDF</h2>
                        <p class="sidebar-subtitle">Reconstruye referencias cruzadas (XRef) y objetos recuperables en un nuevo documento limpio.</p>
                        <div class="pt-field-row">
                            <label for="ptOutputName">Nombre de salida</label>
                            <input type="text" id="ptOutputName" class="custom-text-input" value="${api.escapeHtml(stem + '_reparado.pdf')}">
                        </div>
                    `;
                }
                return;
            }

            // Vistas para 1 PDF pre-inspeccionado
            const stem = (uploadedPdf.original_filename || uploadedPdf.filename || 'documento.pdf').replace(/\.pdf$/i, '');
            canvasArea.innerHTML = `
                <div class="workspace-top-bar">
                    <div class="canvas-status-chip">
                        <span class="status-pulse-dot"></span>
                        <span class="status-text">PDF cargado</span>
                        <span class="file-count-badge">${uploadedPdf.total_pages} ${uploadedPdf.total_pages === 1 ? 'página' : 'páginas'}</span>
                    </div>
                    <div class="workspace-top-actions">
                        <button type="button" class="btn-workspace-add" id="ptReplacePdfBtn">Cambiar PDF</button>
                    </div>
                </div>
                <div class="pt-doc-preview-card">
                    ${uploadedPdf.thumbnail ? `<img class="pt-doc-thumb" src="${uploadedPdf.thumbnail}" alt="Vista previa">` : ''}
                    <div class="pt-doc-meta">
                        <h3>${api.escapeHtml(uploadedPdf.original_filename || uploadedPdf.filename)}</h3>
                        <p>📄 ${uploadedPdf.total_pages} ${uploadedPdf.total_pages === 1 ? 'página' : 'páginas'}</p>
                        <p>⚖️ Tamaño original: ${api.formatBytes(uploadedPdf.file_size)}</p>
                    </div>
                </div>
            `;
            document.getElementById('ptReplacePdfBtn')?.addEventListener('click', () => { resetState(); refreshWorkspace(); });

            if (activeTool === 'split') {
                controls.innerHTML = `
                    <h2 class="sidebar-main-title">Dividir PDF</h2>
                    <div class="tool-option-cards">
                        <label class="tool-option-card ${splitMode === 'extract' ? 'active' : ''}">
                            <input type="radio" name="ptSplitMode" value="extract" ${splitMode === 'extract' ? 'checked' : ''}>
                            <div><strong>Extraer páginas a un PDF</strong><small>Elige páginas o rangos (ej. 1-3, 5) en un nuevo PDF.</small></div>
                        </label>
                        <label class="tool-option-card ${splitMode === 'each' ? 'active' : ''}">
                            <input type="radio" name="ptSplitMode" value="each" ${splitMode === 'each' ? 'checked' : ''}>
                            <div><strong>Cada página en un PDF (.ZIP)</strong><small>Genera un PDF individual por página en un paquete ZIP.</small></div>
                        </label>
                    </div>
                    <div class="pt-field-row">
                        <label for="ptPageRange">Páginas (opcional, ej. 1-3, 5 o vacío = todas)</label>
                        <input type="text" id="ptPageRange" class="custom-text-input" placeholder="Todas (1-${uploadedPdf.total_pages})">
                    </div>
                    <div class="pt-field-row">
                        <label for="ptOutputName">Nombre de salida</label>
                        <input type="text" id="ptOutputName" class="custom-text-input" value="${api.escapeHtml(stem + (splitMode === 'extract' ? '_dividido.pdf' : '_paginas.zip'))}">
                    </div>
                `;
                controls.querySelectorAll('input[name="ptSplitMode"]').forEach(radio => {
                    radio.addEventListener('change', () => { splitMode = radio.value; refreshWorkspace(); });
                });
            } else if (activeTool === 'compress') {
                controls.innerHTML = `
                    <h2 class="sidebar-main-title">Comprimir PDF</h2>
                    <div class="tool-option-cards">
                        <label class="tool-option-card ${compressLevel === 'low' ? 'active' : ''}">
                            <input type="radio" name="ptCompLevel" value="low" ${compressLevel === 'low' ? 'checked' : ''}>
                            <div><strong>Compresión suave (sin pérdida)</strong><small>Limpia metadatos y flujos internos sin tocar las imágenes.</small></div>
                        </label>
                        <label class="tool-option-card ${compressLevel === 'medium' ? 'active' : ''}">
                            <input type="radio" name="ptCompLevel" value="medium" ${compressLevel === 'medium' ? 'checked' : ''}>
                            <div><strong>Recomendada (equilibrada)</strong><small>Optimiza imágenes pesadas a 150 DPI manteniendo gran nitidez.</small></div>
                        </label>
                        <label class="tool-option-card ${compressLevel === 'high' ? 'active' : ''}">
                            <input type="radio" name="ptCompLevel" value="high" ${compressLevel === 'high' ? 'checked' : ''}>
                            <div><strong>Máxima reducción</strong><small>Ideal para enviar por WhatsApp o correo con tamaño mínimo.</small></div>
                        </label>
                    </div>
                    <div class="pt-field-row">
                        <label for="ptOutputName">Nombre de salida</label>
                        <input type="text" id="ptOutputName" class="custom-text-input" value="${api.escapeHtml(stem + '_comprimido.pdf')}">
                    </div>
                `;
                controls.querySelectorAll('input[name="ptCompLevel"]').forEach(radio => {
                    radio.addEventListener('change', () => {
                        compressLevel = radio.value;
                        controls.querySelectorAll('.tool-option-card').forEach(c => c.classList.remove('active'));
                        radio.closest('.tool-option-card')?.classList.add('active');
                    });
                });
            } else if (activeTool === 'pdf-to-images') {
                controls.innerHTML = `
                    <h2 class="sidebar-main-title">PDF a Imágenes</h2>
                    <div class="tool-option-cards">
                        <label class="tool-option-card ${exportFmt === 'jpg' ? 'active' : ''}">
                            <input type="radio" name="ptExportFmt" value="jpg" ${exportFmt === 'jpg' ? 'checked' : ''}>
                            <div><strong>JPG (ligero y compatible)</strong><small>Ideal para compartir por teléfono o web.</small></div>
                        </label>
                        <label class="tool-option-card ${exportFmt === 'png' ? 'active' : ''}">
                            <input type="radio" name="ptExportFmt" value="png" ${exportFmt === 'png' ? 'checked' : ''}>
                            <div><strong>PNG (máxima nitidez)</strong><small>Recomendado para texto, planos o diagramas.</small></div>
                        </label>
                    </div>
                    <div class="pt-field-row">
                        <label for="ptExportDpi">Resolución (DPI)</label>
                        <select id="ptExportDpi" class="pt-select">
                            <option value="100">100 DPI (Rápido / ligero)</option>
                            <option value="150" selected>150 DPI (Estándar recomendado)</option>
                            <option value="200">200 DPI (Alta definición)</option>
                            <option value="300">300 DPI (Impresión)</option>
                        </select>
                    </div>
                    <div class="pt-field-row">
                        <label for="ptPageRange">Páginas (opcional, ej. 1-3 o vacío = todas)</label>
                        <input type="text" id="ptPageRange" class="custom-text-input" placeholder="Todas (1-${uploadedPdf.total_pages})">
                    </div>
                    <div class="pt-field-row">
                        <label for="ptOutputName">Nombre base</label>
                        <input type="text" id="ptOutputName" class="custom-text-input" value="${api.escapeHtml(stem + '_imagenes')}">
                    </div>
                `;
                controls.querySelectorAll('input[name="ptExportFmt"]').forEach(radio => {
                    radio.addEventListener('change', () => {
                        exportFmt = radio.value;
                        controls.querySelectorAll('.tool-option-card').forEach(c => c.classList.remove('active'));
                        radio.closest('.tool-option-card')?.classList.add('active');
                    });
                });
            } else if (activeTool === 'rotate') {
                controls.innerHTML = `
                    <h2 class="sidebar-main-title">Rotar PDF</h2>
                    <div class="pt-field-row">
                        <label for="ptRotateAngle">Ángulo de giro</label>
                        <select id="ptRotateAngle" class="pt-select">
                            <option value="90" selected>90° a la derecha (horario)</option>
                            <option value="180">180° (invertir verticalmente)</option>
                            <option value="270">90° a la izquierda (270°)</option>
                        </select>
                    </div>
                    <div class="pt-field-row">
                        <label for="ptPageRange">Páginas (opcional, ej. 1-3, 5 o vacío = todas)</label>
                        <input type="text" id="ptPageRange" class="custom-text-input" placeholder="Todas (1-${uploadedPdf.total_pages})">
                    </div>
                    <div class="pt-field-row">
                        <label for="ptOutputName">Nombre de salida</label>
                        <input type="text" id="ptOutputName" class="custom-text-input" value="${api.escapeHtml(stem + '_rotado.pdf')}">
                    </div>
                `;
            } else if (activeTool === 'reorder') {
                const defaultSeq = uploadedPdf.total_pages > 1 ? `1-${uploadedPdf.total_pages}` : '1';
                controls.innerHTML = `
                    <h2 class="sidebar-main-title">Ordenar PDF</h2>
                    <div class="pt-field-row">
                        <label for="ptPageOrder">Nuevo orden de páginas (ej. 3, 1-2 o escribe "reverse")</label>
                        <input type="text" id="ptPageOrder" class="custom-text-input" value="${defaultSeq}" placeholder="Ej. 3, 1-2 o reverse">
                    </div>
                    <div class="pt-field-row">
                        <button type="button" class="btn-secondary" id="ptReverseOrderBtn" style="width:100%;">Invertir orden completo (${uploadedPdf.total_pages}→1)</button>
                    </div>
                    <div class="pt-field-row">
                        <label for="ptOutputName">Nombre de salida</label>
                        <input type="text" id="ptOutputName" class="custom-text-input" value="${api.escapeHtml(stem + '_ordenado.pdf')}">
                    </div>
                `;
                document.getElementById('ptReverseOrderBtn')?.addEventListener('click', () => {
                    const inp = document.getElementById('ptPageOrder');
                    if (inp) inp.value = 'reverse';
                });
            } else if (activeTool === 'watermark') {
                controls.innerHTML = `
                    <h2 class="sidebar-main-title">Marca de agua</h2>
                    <div class="pt-field-row">
                        <label for="ptWmText">Texto de la marca de agua</label>
                        <input type="text" id="ptWmText" class="custom-text-input" maxlength="120" value="CONFIDENCIAL">
                    </div>
                    <div class="pt-grid-2">
                        <div class="pt-field-row">
                            <label for="ptWmPos">Posición</label>
                            <select id="ptWmPos" class="pt-select">
                                <option value="diagonal" selected>Diagonal centrada</option>
                                <option value="center">Horizontal centrada</option>
                                <option value="top">Encabezado superior</option>
                                <option value="bottom">Pie inferior</option>
                            </select>
                        </div>
                        <div class="pt-field-row">
                            <label for="ptWmSize">Tamaño (pt)</label>
                            <input type="number" id="ptWmSize" class="custom-text-input" min="10" max="120" value="44">
                        </div>
                    </div>
                    <div class="pt-grid-2">
                        <div class="pt-field-row">
                            <label for="ptWmOpacity">Opacidad (10%–90%)</label>
                            <input type="number" id="ptWmOpacity" class="custom-text-input" min="10" max="90" value="25">
                        </div>
                        <div class="pt-field-row">
                            <label for="ptWmColor">Color</label>
                            <input type="color" id="ptWmColor" value="#64748b" style="width:100%;height:42px;border-radius:10px;">
                        </div>
                    </div>
                    <div class="pt-field-row">
                        <label for="ptPageRange">Páginas (opcional, vacío = todas)</label>
                        <input type="text" id="ptPageRange" class="custom-text-input" placeholder="Todas (1-${uploadedPdf.total_pages})">
                    </div>
                    <div class="pt-field-row">
                        <label for="ptOutputName">Nombre de salida</label>
                        <input type="text" id="ptOutputName" class="custom-text-input" value="${api.escapeHtml(stem + '_marca_agua.pdf')}">
                    </div>
                `;
            } else if (activeTool === 'page-numbers') {
                controls.innerHTML = `
                    <h2 class="sidebar-main-title">Números de página</h2>
                    <div class="pt-field-row">
                        <label for="ptNumPos">Posición</label>
                        <select id="ptNumPos" class="pt-select">
                            <option value="bottom-right" selected>Abajo a la derecha</option>
                            <option value="bottom-center">Abajo al centro</option>
                            <option value="bottom-left">Abajo a la izquierda</option>
                            <option value="top-right">Arriba a la derecha</option>
                            <option value="top-center">Arriba al centro</option>
                            <option value="top-left">Arriba a la izquierda</option>
                        </select>
                    </div>
                    <div class="pt-grid-2">
                        <div class="pt-field-row">
                            <label for="ptNumFmt">Formato</label>
                            <select id="ptNumFmt" class="pt-select">
                                <option value="X / Y" selected>1 / ${uploadedPdf.total_pages}</option>
                                <option value="Página X de Y">Página 1 de ${uploadedPdf.total_pages}</option>
                                <option value="X">Solo número (1, 2…)</option>
                            </select>
                        </div>
                        <div class="pt-field-row">
                            <label for="ptNumStart">Empezar en</label>
                            <input type="number" id="ptNumStart" class="custom-text-input" min="1" max="9999" value="1">
                        </div>
                    </div>
                    <div class="pt-field-row">
                        <label for="ptPageRange">Páginas a numerar (vacío = todas)</label>
                        <input type="text" id="ptPageRange" class="custom-text-input" placeholder="Todas (1-${uploadedPdf.total_pages})">
                    </div>
                    <div class="pt-field-row">
                        <label for="ptOutputName">Nombre de salida</label>
                        <input type="text" id="ptOutputName" class="custom-text-input" value="${api.escapeHtml(stem + '_numerado.pdf')}">
                    </div>
                `;
            } else if (activeTool === 'protect') {
                controls.innerHTML = `
                    <h2 class="sidebar-main-title">Proteger PDF (AES-256)</h2>
                    <div class="pt-field-row">
                        <label for="ptProtectPass">Contraseña de apertura (mín. 4 caracteres)</label>
                        <input type="password" id="ptProtectPass" class="custom-text-input" maxlength="128" placeholder="Escribe una contraseña segura">
                    </div>
                    <div class="pt-field-row">
                        <label for="ptProtectPass2">Confirmar contraseña</label>
                        <input type="password" id="ptProtectPass2" class="custom-text-input" maxlength="128" placeholder="Repite la contraseña">
                    </div>
                    <div class="pt-field-row">
                        <label for="ptOutputName">Nombre de salida</label>
                        <input type="text" id="ptOutputName" class="custom-text-input" value="${api.escapeHtml(stem + '_protegido.pdf')}">
                    </div>
                `;
            } else if (activeTool === 'crop') {
                controls.innerHTML = `
                    <h2 class="sidebar-main-title">Recortar márgenes (%)</h2>
                    <div class="pt-grid-2">
                        <div class="pt-field-row">
                            <label for="ptCropTop">Superior (%)</label>
                            <input type="number" id="ptCropTop" class="custom-text-input" min="0" max="40" step="0.5" value="5">
                        </div>
                        <div class="pt-field-row">
                            <label for="ptCropBottom">Inferior (%)</label>
                            <input type="number" id="ptCropBottom" class="custom-text-input" min="0" max="40" step="0.5" value="5">
                        </div>
                    </div>
                    <div class="pt-grid-2">
                        <div class="pt-field-row">
                            <label for="ptCropLeft">Izquierdo (%)</label>
                            <input type="number" id="ptCropLeft" class="custom-text-input" min="0" max="40" step="0.5" value="5">
                        </div>
                        <div class="pt-field-row">
                            <label for="ptCropRight">Derecho (%)</label>
                            <input type="number" id="ptCropRight" class="custom-text-input" min="0" max="40" step="0.5" value="5">
                        </div>
                    </div>
                    <div class="pt-field-row">
                        <label for="ptPageRange">Páginas (vacío = todas)</label>
                        <input type="text" id="ptPageRange" class="custom-text-input" placeholder="Todas (1-${uploadedPdf.total_pages})">
                    </div>
                    <div class="pt-field-row">
                        <label for="ptOutputName">Nombre de salida</label>
                        <input type="text" id="ptOutputName" class="custom-text-input" value="${api.escapeHtml(stem + '_recortado.pdf')}">
                    </div>
                `;
            }
        }

        async function executeActiveTool() {
            if (isBusy) return;
            const btn = document.getElementById('ptExecuteBtn');
            const outName = document.getElementById('ptOutputName')?.value?.trim() || '';
            const pageRange = document.getElementById('ptPageRange')?.value?.trim() || null;
            isBusy = true;
            if (btn) btn.disabled = true;

            try {
                let res;
                if (activeTool === 'split') {
                    res = await api.secureFetch('/api/pdf/split', {
                        method: 'POST', headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ file_id: uploadedPdf.file_id, mode: splitMode, page_range: pageRange, custom_name: outName || null }),
                    });
                } else if (activeTool === 'compress') {
                    res = await api.secureFetch('/api/pdf/compress', {
                        method: 'POST', headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ file_id: uploadedPdf.file_id, level: compressLevel, custom_name: outName || null }),
                    });
                } else if (activeTool === 'pdf-to-images') {
                    res = await api.secureFetch('/api/pdf/to-images', {
                        method: 'POST', headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            file_id: uploadedPdf.file_id,
                            image_format: exportFmt,
                            dpi: Number(document.getElementById('ptExportDpi')?.value || 150),
                            page_range: pageRange,
                            custom_name: outName || null,
                        }),
                    });
                } else if (activeTool === 'images-to-pdf') {
                    const formData = new FormData();
                    imageFiles.forEach(item => formData.append('files', item.file));
                    formData.append('page_size', document.getElementById('ptImgPageSize')?.value || 'a4');
                    formData.append('margin', document.getElementById('ptImgMargin')?.value || 'small');
                    if (outName) formData.append('custom_name', outName);
                    res = await api.secureFetch('/api/pdf/from-images', { method: 'POST', body: formData });
                } else if (activeTool === 'rotate') {
                    res = await api.secureFetch('/api/pdf/rotate', {
                        method: 'POST', headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            file_id: uploadedPdf.file_id,
                            angle: Number(document.getElementById('ptRotateAngle')?.value || 90),
                            page_range: pageRange,
                            custom_name: outName || null,
                        }),
                    });
                } else if (activeTool === 'reorder') {
                    res = await api.secureFetch('/api/pdf/reorder', {
                        method: 'POST', headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            file_id: uploadedPdf.file_id,
                            page_order: document.getElementById('ptPageOrder')?.value?.trim() || '',
                            custom_name: outName || null,
                        }),
                    });
                } else if (activeTool === 'watermark') {
                    const opPct = Number(document.getElementById('ptWmOpacity')?.value || 25);
                    res = await api.secureFetch('/api/pdf/watermark', {
                        method: 'POST', headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            file_id: uploadedPdf.file_id,
                            text: document.getElementById('ptWmText')?.value || '',
                            position: document.getElementById('ptWmPos')?.value || 'diagonal',
                            font_size: Number(document.getElementById('ptWmSize')?.value || 44),
                            opacity: Math.max(0.05, Math.min(0.95, opPct / 100)),
                            color_hex: document.getElementById('ptWmColor')?.value || '#64748b',
                            page_range: pageRange,
                            custom_name: outName || null,
                        }),
                    });
                } else if (activeTool === 'page-numbers') {
                    res = await api.secureFetch('/api/pdf/page-numbers', {
                        method: 'POST', headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            file_id: uploadedPdf.file_id,
                            position: document.getElementById('ptNumPos')?.value || 'bottom-right',
                            label_format: document.getElementById('ptNumFmt')?.value || 'X / Y',
                            start_num: Number(document.getElementById('ptNumStart')?.value || 1),
                            page_range: pageRange,
                            custom_name: outName || null,
                        }),
                    });
                } else if (activeTool === 'protect') {
                    const p1 = document.getElementById('ptProtectPass')?.value || '';
                    const p2 = document.getElementById('ptProtectPass2')?.value || '';
                    if (p1.length < 4) throw new Error('La contraseña debe tener al menos 4 caracteres.');
                    if (p1 !== p2) throw new Error('Las contraseñas no coinciden.');
                    res = await api.secureFetch('/api/pdf/protect', {
                        method: 'POST', headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ file_id: uploadedPdf.file_id, password: p1, custom_name: outName || null }),
                    });
                } else if (activeTool === 'crop') {
                    res = await api.secureFetch('/api/pdf/crop', {
                        method: 'POST', headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            file_id: uploadedPdf.file_id,
                            top_pct: Number(document.getElementById('ptCropTop')?.value || 0),
                            bottom_pct: Number(document.getElementById('ptCropBottom')?.value || 0),
                            left_pct: Number(document.getElementById('ptCropLeft')?.value || 0),
                            right_pct: Number(document.getElementById('ptCropRight')?.value || 0),
                            page_range: pageRange,
                            custom_name: outName || null,
                        }),
                    });
                } else if (activeTool === 'unlock') {
                    const formData = new FormData();
                    formData.append('file', rawPdfFile);
                    formData.append('password', document.getElementById('ptUnlockPass')?.value || '');
                    if (outName) formData.append('custom_name', outName);
                    res = await api.secureFetch('/api/pdf/unlock', { method: 'POST', body: formData });
                } else if (activeTool === 'repair') {
                    const formData = new FormData();
                    formData.append('file', rawPdfFile);
                    if (outName) formData.append('custom_name', outName);
                    res = await api.secureFetch('/api/pdf/repair', { method: 'POST', body: formData });
                } else if (activeTool === 'compare') {
                    if (compareFiles.length < 2) throw new Error('Selecciona los 2 archivos PDF antes de comparar.');
                    const formData = new FormData();
                    formData.append('file_a', compareFiles[0]);
                    formData.append('file_b', compareFiles[1]);
                    if (outName) formData.append('custom_name', outName);
                    res = await api.secureFetch('/api/pdf/compare', { method: 'POST', body: formData });
                }

                if (!res.ok) {
                    const err = await res.json().catch(() => ({}));
                    throw new Error(err.detail || 'No se pudo completar el proceso');
                }
                const data = await res.json();
                showResult(data);
                api.updateHistoryCount?.();
                api.showToast('¡Proceso completado con éxito!', 'success');
            } catch (err) {
                api.showToast(err.message, 'error');
            } finally {
                isBusy = false;
                if (btn) btn.disabled = false;
            }
        }

        function showResult(data) {
            const workspace = document.getElementById('ptWorkspace');
            const results = document.getElementById('ptResultsSection');
            if (!results) return;
            if (workspace) workspace.style.display = 'none';
            results.style.display = 'block';

            const s = data.stats || {};
            let metaLine = `⚖️ ${api.formatBytes(s.file_size || 0)}`;
            if (s.total_pages) metaLine = `📄 ${s.total_pages} ${s.total_pages === 1 ? 'página' : 'páginas'} · ${metaLine}`;
            let extraHtml = '';
            if (typeof s.saved_percent === 'number' && s.saved_bytes > 0) {
                extraHtml += `<div class="pt-savings-badge">↓ Ahorraste ${api.formatBytes(s.saved_bytes)} (${s.saved_percent}%) respecto a ${api.formatBytes(s.original_size)}</div>`;
            }
            if (Array.isArray(s.changed_pages)) {
                const summary = s.identical
                    ? '✓ Ambos documentos tienen exactamente el mismo texto extraíble.'
                    : `Se detectaron diferencias en ${s.changed_pages.length} página(s): ${s.changed_pages.join(', ')}.`;
                const linesHtml = (s.preview_diffs || []).map(line => {
                    const cls = line.includes(': +') ? 'added' : line.includes(': -') ? 'removed' : '';
                    return `<div class="pt-diff-line ${cls}">${api.escapeHtml(line)}</div>`;
                }).join('');
                extraHtml += `<p style="margin-top:8px;font-weight:600;">${api.escapeHtml(summary)}</p>${linesHtml ? `<div class="pt-diff-box">${linesHtml}</div>` : ''}`;
            }

            results.innerHTML = `
                <div class="success-banner">
                    <div class="success-icon-wrap">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>
                    </div>
                    <div style="flex:1;min-width:0;">
                        <h3 class="success-title">¡Proceso completado con éxito!</h3>
                        <p class="success-desc">Tu archivo está listo para descargar o guardar en tu carpeta.</p>
                        ${extraHtml}
                    </div>
                </div>
                <div class="converted-list">
                    <div class="converted-item">
                        <div class="converted-file-info">
                            <div class="converted-icon-box" style="background: rgba(99, 102, 241, 0.14); color: #6366f1;">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline></svg>
                            </div>
                            <div class="converted-details">
                                <strong class="converted-filename">${api.escapeHtml(data.filename)}</strong>
                                <span class="converted-meta">${metaLine}</span>
                            </div>
                        </div>
                        <a href="${api.escapeHtml(data.download_url)}" class="btn-primary" download="${api.escapeHtml(data.filename)}">Descargar resultado</a>
                    </div>
                </div>
                <div class="result-actions">
                    <button type="button" class="result-action-card card-convert-more" id="ptStartAnother">
                        <div class="action-card-icon-box">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 5v14M5 12h14"></path></svg>
                        </div>
                        <div class="action-card-text">
                            <span class="action-card-title">Procesar otro archivo</span>
                            <span class="action-card-sub">Volver a ${api.escapeHtml(TOOL_META[activeTool].title)}</span>
                        </div>
                    </button>
                </div>
            `;

            document.getElementById('ptStartAnother')?.addEventListener('click', () => {
                resetState();
                renderShell();
            });
        }

        function openTool(toolKey) {
            activeTool = TOOL_META[toolKey] ? toolKey : 'split';
            resetState();
            renderShell();
            api.switchView('pdf-tools');
        }

        const CARD_BINDINGS = [
            ['cardSplitPdf', 'split'],
            ['cardCompressPdf', 'compress'],
            ['cardPdfToImages', 'pdf-to-images'],
            ['cardImagesToPdf', 'images-to-pdf'],
            ['cardRotatePdf', 'rotate'],
            ['cardReorderPdf', 'reorder'],
            ['cardWatermarkPdf', 'watermark'],
            ['cardPageNumbersPdf', 'page-numbers'],
            ['cardProtectPdf', 'protect'],
            ['cardUnlockPdf', 'unlock'],
            ['cardCropPdf', 'crop'],
            ['cardRepairPdf', 'repair'],
            ['cardComparePdf', 'compare'],
        ];
        CARD_BINDINGS.forEach(([cardId, toolKey]) => {
            document.getElementById(cardId)?.addEventListener('click', () => openTool(toolKey));
        });

        initUpdaterSystem();

        function initUpdaterSystem() {
            const btn = document.getElementById('btnCheckUpdates');
            const banner = document.getElementById('updateAvailableBanner');
            if (!btn) return;

            let latestInfo = null;
            let isInstalling = false;
            const label = btn.querySelector('.update-label');

            async function fetchUpdateStatus(silent = true) {
                try {
                    const res = await fetch('/api/update/check', { cache: 'no-store' });
                    if (!res.ok) {
                        const err = await res.json().catch(() => ({}));
                        throw new Error(err.detail || 'No se pudo consultar actualizaciones.');
                    }
                    const info = await res.json();
                    latestInfo = info;
                    if (label) {
                        label.textContent = info.available
                            ? `Actualizar a v${info.latest_version}`
                            : `v${info.current_version}`;
                    }
                    btn.classList.toggle('has-update', Boolean(info.available));
                    renderUpdateBanner(info);
                    return info;
                } catch (err) {
                    if (!silent) {
                        api.showToast(err.message || 'No se pudo consultar GitHub.', 'info');
                    }
                    return null;
                }
            }

            function renderUpdateBanner(info) {
                if (!banner) return;
                const dismissed = sessionStorage.getItem('documorph_dismissed_update') === info.latest_version;
                if (!info.available || dismissed) {
                    banner.style.display = 'none';
                    return;
                }
                const previewLine = (info.notes || '')
                    .split('\n')
                    .map(l => l.replace(/^#+\s*/, '').trim())
                    .filter(Boolean)
                    .slice(0, 2)
                    .join(' · ') || 'Incluye mejoras, correcciones y nuevas funciones.';

                banner.innerHTML = `
                    <div class="update-banner-copy">
                        <span class="update-banner-pill">Actualización disponible · v${api.escapeHtml(info.latest_version)}</span>
                        <h3>Hay una nueva versión de Kiroku (v${api.escapeHtml(info.latest_version)})</h3>
                        <p>Tienes instalada <strong>v${api.escapeHtml(info.current_version)}</strong>. ${api.escapeHtml(previewLine)}</p>
                    </div>
                    <div class="update-banner-actions">
                        ${info.installable
                            ? `<button type="button" class="btn-primary" id="ptBannerInstallBtn">${isInstalling ? 'Descargando e instalando…' : 'Actualizar ahora'}</button>`
                            : (info.windows_url ? `<a class="btn-primary" href="${api.escapeHtml(info.windows_url)}" target="_blank" rel="noopener">Descargar v${api.escapeHtml(info.latest_version)}</a>` : '')}
                        ${info.apk_url ? `<a class="btn-secondary" href="${api.escapeHtml(info.apk_url)}" target="_blank" rel="noopener">APK Android</a>` : ''}
                        <button type="button" class="btn-secondary" id="ptBannerDetailsBtn">Ver cambios</button>
                        <button type="button" class="btn-secondary" id="ptBannerDismissBtn" title="Ocultar aviso">Luego</button>
                    </div>
                `;
                banner.style.display = 'flex';

                document.getElementById('ptBannerInstallBtn')?.addEventListener('click', () => triggerSelfInstall(info));
                document.getElementById('ptBannerDetailsBtn')?.addEventListener('click', () => showUpdateModal(info));
                document.getElementById('ptBannerDismissBtn')?.addEventListener('click', () => {
                    sessionStorage.setItem('documorph_dismissed_update', info.latest_version);
                    banner.style.display = 'none';
                });
            }

            async function triggerSelfInstall(info) {
                if (isInstalling || !info?.installable) return;
                isInstalling = true;
                const bannerBtn = document.getElementById('ptBannerInstallBtn');
                const modalBtn = document.getElementById('ptModalInstallBtn');
                if (bannerBtn) { bannerBtn.disabled = true; bannerBtn.textContent = 'Descargando e instalando…'; }
                if (modalBtn) { modalBtn.disabled = true; modalBtn.textContent = 'Descargando e instalando…'; }
                api.showToast(`Descargando Kiroku v${info.latest_version} y verificando SHA-256...`, 'info');

                try {
                    const res = await api.secureFetch('/api/update/install', { method: 'POST' });
                    if (!res.ok) {
                        const err = await res.json().catch(() => ({}));
                        throw new Error(err.detail || 'No se pudo descargar o iniciar el instalador.');
                    }
                    api.showToast('Actualizador iniciado. La aplicación se cerrará para actualizarse.', 'success');
                    setTimeout(() => {
                        isInstalling = false;
                        const bBtn = document.getElementById('ptBannerInstallBtn');
                        const mBtn = document.getElementById('ptModalInstallBtn');
                        if (bBtn) { bBtn.disabled = false; bBtn.textContent = 'Actualizar ahora'; }
                        if (mBtn) { mBtn.disabled = false; mBtn.textContent = 'Actualizar e instalar ahora'; }
                    }, 10000);
                } catch (err) {
                    isInstalling = false;
                    if (bannerBtn) { bannerBtn.disabled = false; bannerBtn.textContent = 'Actualizar ahora'; }
                    if (modalBtn) { modalBtn.disabled = false; modalBtn.textContent = 'Actualizar e instalar ahora'; }
                    api.showToast(`${err.message} Puedes descargarlo manualmente con el botón de Windows (.exe).`, 'error');
                }
            }

            function showUpdateModal(info) {
                let modal = document.getElementById('updateModal');
                if (!modal) {
                    modal = document.createElement('div');
                    modal.id = 'updateModal';
                    modal.className = 'modal-backdrop';
                    modal.setAttribute('role', 'dialog');
                    modal.setAttribute('aria-modal', 'true');
                    document.body.appendChild(modal);
                }
                const notesText = (info.notes || '').trim() || (
                    info.available
                        ? 'Consulta el detalle completo de cambios en GitHub Releases.'
                        : `Estás ejecutando Kiroku v${info.current_version}, la última versión publicada.`
                );
                const heading = info.available
                    ? `Actualización disponible: v${api.escapeHtml(info.latest_version)}`
                    : `Kiroku v${api.escapeHtml(info.current_version)} está al día`;
                modal.innerHTML = `
                    <div class="modal-card update-modal-card">
                        <h3>${heading}</h3>
                        <p class="modal-subtitle">${api.escapeHtml(info.release_name || 'Publicación oficial en GitHub Releases')}</p>
                        <div class="update-version-row">
                            <span>Instalada: <strong>v${api.escapeHtml(info.current_version)}</strong></span>
                            <span>Última en GitHub: <strong>v${api.escapeHtml(info.latest_version)}</strong></span>
                        </div>
                        <div class="update-notes-box">${api.escapeHtml(notesText)}</div>
                        <div class="update-modal-actions">
                            ${info.available && info.installable ? `<button type="button" class="btn-primary" id="ptModalInstallBtn">${isInstalling ? 'Descargando e instalando…' : 'Actualizar e instalar ahora'}</button>` : ''}
                            ${info.available && info.windows_url ? `<a class="btn-secondary" href="${api.escapeHtml(info.windows_url)}" target="_blank" rel="noopener">Descargar Windows (.exe)</a>` : ''}
                            ${info.available && info.apk_url ? `<a class="btn-secondary" href="${api.escapeHtml(info.apk_url)}" target="_blank" rel="noopener">Descargar APK</a>` : ''}
                            <button type="button" class="btn-secondary" id="ptRecheckUpdateBtn">Comprobar de nuevo</button>
                            <a class="btn-secondary" href="${api.escapeHtml(info.release_url)}" target="_blank" rel="noopener">Ver en GitHub</a>
                            <button type="button" class="btn-secondary" id="ptCloseUpdateModal">Cerrar</button>
                        </div>
                    </div>
                `;
                modal.style.display = 'flex';
                document.getElementById('ptModalInstallBtn')?.addEventListener('click', () => triggerSelfInstall(info));
                document.getElementById('ptRecheckUpdateBtn')?.addEventListener('click', async () => {
                    const refreshed = await fetchUpdateStatus(false);
                    if (refreshed) showUpdateModal(refreshed);
                });
                document.getElementById('ptCloseUpdateModal')?.addEventListener('click', () => {
                    modal.style.display = 'none';
                });
            }

            btn.addEventListener('click', async () => {
                api.showToast('Buscando actualizaciones en GitHub Releases...', 'info');
                const info = await fetchUpdateStatus(false);
                if (!info) {
                    if (latestInfo) showUpdateModal(latestInfo);
                    return;
                }
                if (info.available) {
                    sessionStorage.removeItem('documorph_dismissed_update');
                    renderUpdateBanner(info);
                }
                showUpdateModal(info);
            });

            fetchUpdateStatus(true);
            setInterval(() => fetchUpdateStatus(true), 30 * 60 * 1000);
        }
    }

    document.addEventListener('documorph:tools-ready', init);
    if (window.DocuMorph) init();
})();
