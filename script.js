document.addEventListener('DOMContentLoaded', () => {
    // --- 程式設定區 ---
    const PRESET_CATEGORIES = [
        { 
            name: '訂單格子', 
            images: [
                { high: 'image/訂單格子A4.jpg', preview: 'image/訂單格子A4_preview.jpg' },
                { high: 'image/訂單格子B5.jpg', preview: 'image/訂單格子B5_preview.jpg' }
            ] 
        },
        { 
            name: '訂單無格', 
            images: [
                { high: 'image/訂單無格A4.jpg', preview: 'image/訂單無格A4_preview.jpg' },
                { high: 'image/訂單無格B5.jpg', preview: 'image/訂單無格B5_preview.jpg' }
            ] 
        },
        { name: '剪布單', images: [ { high: 'image/剪布單.jpg', preview: 'image/剪布單_preview.jpg' } ] },
        { name: '車工+工單', images: [ { high: 'image/車工單.jpg', preview: 'image/車工單_preview.jpg' }, { high: 'image/工單.jpg', preview: 'image/工單_preview.jpg' } ] }
    ];
    const CANVAS_WIDTH = 2480;
    const CANVAS_HEIGHT = 3508;
    const tableFields = [
        { left: 350, top: 250, width: 700, height: 60, text: '廠商名稱...' }, { left: 1600, top: 250, width: 700, height: 60, text: '訂購日期...' }, { left: 170, top: 530, width: 600, height: 80, text: '品名...' }, { left: 770, top: 530, width: 400, height: 80, text: '規格...' }, { left: 1170, top: 530, width: 300, height: 80, text: '數量...' }, { left: 1470, top: 530, width: 300, height: 80, text: '單價...' }, { left: 1770, top: 530, width: 500, height: 80, text: '備註...' }, { left: 350, top: 1200, width: 700, height: 60, text: '工廠名稱...' },
    ];

    // --- DOM 元素 ---
    const canvasContainer = document.querySelector('.canvas-container');
    const canvas = new fabric.Canvas('editor-canvas', { width: CANVAS_WIDTH, height: CANVAS_HEIGHT, backgroundColor: '#fff', preserveObjectStacking: true, imageSmoothingEnabled: false });
    
    // --- 狀態變數 ---
    let historyStack = []; let redoStack = []; let isProcessingHistory = false; let initialZoom = 1; 
    let spaceKeyDown = false; let isPanning = false; let lastPosX, lastPosY;
    let currentBgUrl = { high: '', preview: '' };
    let debounceTimer = null; // 【新增】Debounce 計時器

    // --- 視圖與縮放函式 ---
    const fitCanvasToContainer = () => { const containerWidth = canvasContainer.clientWidth - 40; const containerHeight = canvasContainer.clientHeight - 40; const scaleX = containerWidth / CANVAS_WIDTH; const scaleY = containerHeight / CANVAS_HEIGHT; initialZoom = Math.min(scaleX, scaleY); canvas.setZoom(initialZoom); canvas.setViewportTransform([initialZoom, 0, 0, initialZoom, 0, 0]); const canvasWidth = CANVAS_WIDTH * initialZoom; const canvasHeight = CANVAS_HEIGHT * initialZoom; const panX = (containerWidth - canvasWidth) / 2; const panY = (containerHeight - canvasHeight) / 2; canvas.viewportTransform[4] = panX; canvas.viewportTransform[5] = panY; canvas.renderAll(); };
    const setDefaultView = () => { fitCanvasToContainer(); const newZoom = (canvasContainer.clientWidth - 40) / CANVAS_WIDTH; canvas.setZoom(newZoom); const panX = ((canvasContainer.clientWidth - 40) - (CANVAS_WIDTH * newZoom)) / 2; canvas.setViewportTransform([newZoom, 0, 0, newZoom, panX, 20]); canvas.renderAll(); };
    fitCanvasToContainer();
    window.addEventListener('resize', fitCanvasToContainer);

    // --- 獲取其餘 DOM 元素 ---
    const undoBtn = document.getElementById('undo-btn'); const redoBtn = document.getElementById('redo-btn'); const bgUploader = document.getElementById('bg-uploader'); const tabButtonsContainer = document.getElementById('tab-buttons'); const presetGalleriesContainer = document.getElementById('preset-galleries'); const addTextBtn = document.getElementById('add-text'); const addTableBtn = document.getElementById('add-table-btn'); const controlsPanel = document.getElementById('controls-panel'); const textControls = document.getElementById('text-controls'); const colorPicker = document.getElementById('color-picker'); const fontSizeInput = document.getElementById('font-size'); const deleteBtn = document.getElementById('delete-btn'); const exportPngBtn = document.getElementById('export-png'); const exportPdfBtn = document.getElementById('export-pdf'); const zoomInBtn = document.getElementById('zoom-in-btn'); const zoomOutBtn = document.getElementById('zoom-out-btn'); const zoomResetBtn = document.getElementById('zoom-reset-btn');
    const alignmentControls = document.getElementById('alignment-controls');

    // --- 歷史紀錄核心函式 ---
    const saveState = () => { if (isProcessingHistory) return; redoStack = []; historyStack.push(JSON.stringify(canvas.toDatalessJSON())); updateHistoryButtons(); };
    const undo = () => { if (historyStack.length <= 1) return; isProcessingHistory = true; const lastState = historyStack.pop(); redoStack.push(lastState); const prevState = historyStack[historyStack.length - 1]; canvas.loadFromJSON(prevState, () => { canvas.renderAll(); isProcessingHistory = false; updateHistoryButtons(); }); };
    const redo = () => { if (redoStack.length === 0) return; isProcessingHistory = true; const nextState = redoStack.pop(); historyStack.push(nextState); canvas.loadFromJSON(nextState, () => { canvas.renderAll(); isProcessingHistory = false; updateHistoryButtons(); }); };
    const updateHistoryButtons = () => { undoBtn.disabled = historyStack.length <= 1; redoBtn.disabled = redoStack.length === 0; };

    // --- 其他函式定義 ---
    const addPredefinedTable = () => { const fields = tableFields.map(field => new fabric.IText(field.text || '', { left: field.left, top: field.top, width: field.width, height: field.height, fontSize: 40, fontFamily: 'sans-serif', fill: '#333', padding: 10, hasBorders: true, borderColor: 'rgba(100, 100, 200, 0.5)', cornerColor: '#007bff', cornerSize: 12, transparentCorners: false })); const group = new fabric.Group(fields, { selectable: true }); canvas.add(group); canvas.setActiveObject(group); };
    
    // ▼▼▼ 【重要修改】優化 setCanvasBackground 函式 ▼▼▼
    const setCanvasBackground = (urlPair, isInitialLoad = false, isSwitchingResolution = false) => {
        if (!urlPair || !urlPair.high) return;
        currentBgUrl = urlPair;
        
        const zoom = canvas.getZoom();
        // 臨界值，例如當縮放小於 35% 時使用預覽圖
        const urlToLoad = (zoom < 0.35 && urlPair.preview) ? urlPair.preview : urlPair.high;

        fabric.Image.fromURL(urlToLoad, (img) => {
            const scaleX = canvas.width / img.width;
            const scaleY = canvas.height / img.height;
            const scale = Math.max(scaleX, scaleY);
            img.set({ scaleX: scale, scaleY: scale, originX: 'center', originY: 'center', left: canvas.width / 2, top: canvas.height / 2 });
            
            // 保留目前的視圖變換 (縮放和平移)
            const currentViewport = canvas.viewportTransform.slice(0);
            
            canvas.setBackgroundImage(img, () => {
                // 如果是解析度切換，需要恢復視圖，否則會跳回預設
                if (isSwitchingResolution) {
                    canvas.setViewportTransform(currentViewport);
                }
                canvas.renderAll();
                if (isInitialLoad) {
                    setDefaultView();
                }
            }, { erasable: false });

            // 只有在使用者主動操作 (非解析度切換) 時才儲存歷史紀錄
            if (!isInitialLoad && !isSwitchingResolution) {
                saveState();
            }
        }, { crossOrigin: 'anonymous' });
    };
    // ▲▲▲ ▲▲▲ ▲▲▲

    const initPresetTabsAndGalleries = () => {
        PRESET_CATEGORIES.forEach((category, index) => {
            const tabButton = document.createElement('button'); tabButton.className = 'tab-button'; tabButton.textContent = category.name; tabButton.dataset.category = category.name; tabButtonsContainer.appendChild(tabButton);
            const gallery = document.createElement('div'); gallery.className = 'gallery-content'; gallery.dataset.category = category.name; presetGalleriesContainer.appendChild(gallery);
            category.images.forEach(urlPair => {
                const img = document.createElement('img'); img.src = urlPair.preview || urlPair.high; img.classList.add('preset-thumb');
                img.dataset.highUrl = urlPair.high; img.dataset.previewUrl = urlPair.preview;
                img.addEventListener('click', (e) => {
                    document.querySelectorAll('.preset-thumb').forEach(thumb => thumb.classList.remove('selected'));
                    e.target.classList.add('selected');
                    setCanvasBackground({ high: e.target.dataset.highUrl, preview: e.target.dataset.previewUrl });
                });
                gallery.appendChild(img);
            });
            if (index === 0) { tabButton.classList.add('active'); gallery.classList.add('active'); }
        });
        tabButtonsContainer.addEventListener('click', (e) => { if (e.target.matches('.tab-button')) { const category = e.target.dataset.category; tabButtonsContainer.querySelectorAll('.tab-button').forEach(btn => btn.classList.remove('active')); e.target.classList.add('active'); presetGalleriesContainer.querySelectorAll('.gallery-content').forEach(gallery => { gallery.classList.toggle('active', gallery.dataset.category === category); }); } });
        setTimeout(() => {
            if (PRESET_CATEGORIES.length > 0 && PRESET_CATEGORIES[0].images.length > 0) {
                const firstImageThumb = presetGalleriesContainer.querySelector('.preset-thumb');
                if (firstImageThumb) {
                    firstImageThumb.classList.add('selected');
                    setCanvasBackground({ high: firstImageThumb.dataset.highUrl, preview: firstImageThumb.dataset.previewUrl }, true);
                }
            } else {
                saveState();
            }
        }, 100);
    };
    const updateControls = () => { const activeObject = canvas.getActiveObject(); if (activeObject) { controlsPanel.classList.remove('hidden'); const isMultiSelect = activeObject.type === 'activeSelection'; const isText = activeObject.isType('i-text', 'textbox') || (activeObject.isType('group') && (activeObject.getObjects('i-text').length > 0 || activeObject.getObjects('textbox').length > 0)); if (isText && !isMultiSelect) { textControls.classList.remove('hidden'); let textObject = activeObject; if (activeObject.isType('group')) textObject = activeObject.getObjects('i-text')[0] || activeObject.getObjects('textbox')[0]; if (textObject) fontSizeInput.value = textObject.get('fontSize'); } else { textControls.classList.add('hidden'); } if (isMultiSelect) { alignmentControls.classList.remove('hidden'); } else { alignmentControls.classList.add('hidden'); } const fill = activeObject.get('fill'); if (typeof fill === 'string') { colorPicker.parentElement.classList.remove('hidden'); colorPicker.value = fill; } else { colorPicker.parentElement.classList.add('hidden'); } } else { controlsPanel.classList.add('hidden'); } };
    const performExport = (exportFunc) => { const currentViewport = canvas.viewportTransform.slice(0); canvas.setViewportTransform([1, 0, 0, 1, 0, 0]); canvas.renderAll(); exportFunc(); canvas.setViewportTransform(currentViewport); canvas.renderAll(); };

    // --- 事件監聽 ---
    undoBtn.addEventListener('click', undo); redoBtn.addEventListener('click', redo); canvas.on({ 'object:added': saveState, 'object:modified': saveState, 'object:removed': saveState }); addTableBtn.addEventListener('click', addPredefinedTable); 
    bgUploader.addEventListener('change', (e) => { 
        const file = e.target.files[0]; if (!file) return; 
        const reader = new FileReader(); 
        reader.onload = (f) => setCanvasBackground({high: f.target.result}); // 自行上傳的沒有預覽圖
        reader.readAsDataURL(file); 
        document.querySelectorAll('.preset-thumb').forEach(thumb => thumb.classList.remove('selected')); 
        document.querySelectorAll('.tab-button').forEach(btn => btn.classList.remove('active')); 
    }); 
    addTextBtn.addEventListener('click', () => { const text = new fabric.IText('點我編輯文字', { left: 500, top: 500, fontFamily: 'sans-serif', fontSize: 80, fill: '#333' }); canvas.add(text); }); canvas.on({ 'selection:created': updateControls, 'selection:updated': updateControls, 'selection:cleared': updateControls }); colorPicker.addEventListener('input', (e) => { const activeObject = canvas.getActiveObject(); if (activeObject) { if (activeObject.isType('group')) { activeObject.getObjects().forEach(obj => { if (obj.isType('i-text', 'textbox')) obj.set('fill', e.target.value); }); } else { activeObject.set('fill', e.target.value); } canvas.renderAll(); } }); fontSizeInput.addEventListener('input', (e) => { const activeObject = canvas.getActiveObject(); if (activeObject) { const newSize = parseInt(e.target.value, 10); if (activeObject.isType('group')) { activeObject.getObjects().forEach(obj => { if (obj.isType('i-text', 'textbox')) obj.set('fontSize', newSize); }); } else if (activeObject.isType('i-text') || activeObject.isType('textbox')) { activeObject.set('fontSize', newSize); } canvas.renderAll(); } }); deleteBtn.addEventListener('click', () => { canvas.getActiveObjects().forEach(obj => canvas.remove(obj)); canvas.discardActiveObject().renderAll(); });
    zoomInBtn.addEventListener('click', () => { const newZoom = canvas.getZoom() * 1.2; canvas.zoomToPoint(new fabric.Point(canvas.width / 2, canvas.height / 2), newZoom); });
    zoomOutBtn.addEventListener('click', () => { const newZoom = canvas.getZoom() / 1.2; canvas.zoomToPoint(new fabric.Point(canvas.width / 2, canvas.height / 2), newZoom); });
    zoomResetBtn.addEventListener('click', () => { setDefaultView(); });
    exportPngBtn.addEventListener('click', () => { performExport(() => { const dataURL = canvas.toDataURL({ format: 'png', quality: 1.0, multiplier: 1 }); const link = document.createElement('a'); link.href = dataURL; link.download = 'my-artwork-A4.png'; link.click(); }); });
    exportPdfBtn.addEventListener('click', () => { performExport(() => { const { jsPDF } = window.jspdf; const imgData = canvas.toDataURL({ format: 'png', quality: 1.0 }); const pdf = new jsPDF({ orientation: 'portrait', unit: 'px', format: [CANVAS_WIDTH, CANVAS_HEIGHT] }); pdf.addImage(imgData, 'PNG', 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT); pdf.save('my-artwork-A4.pdf'); }); });
    document.getElementById('align-left').addEventListener('click', () => alignSelectedObjects('left')); document.getElementById('align-center-h').addEventListener('click', () => alignSelectedObjects('center-h')); document.getElementById('align-right').addEventListener('click', () => alignSelectedObjects('right')); document.getElementById('align-top').addEventListener('click', () => alignSelectedObjects('top')); document.getElementById('align-center-v').addEventListener('click', () => alignSelectedObjects('center-v')); document.getElementById('align-bottom').addEventListener('click', () => alignSelectedObjects('bottom'));
    
    // ▼▼▼ 【重要修改】重構 after:render 事件監聽為 Debounce 模式 ▼▼▼
    const debouncedCheckBgSwitch = () => {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
            if (!currentBgUrl.preview || !currentBgUrl.high) return;

            const zoom = canvas.getZoom();
            const currentBg = canvas.backgroundImage;
            if (!currentBg || !currentBg.getSrc) return;

            // 比較當前背景圖的 URL 是否為高解析度版本
            const isShowingHighRes = currentBg.getSrc() === currentBgUrl.high;
            
            // 如果縮小到一定程度，且目前顯示的是高解析度圖，就切換成低解析度
            if (zoom < 0.35 && isShowingHighRes) {
                setCanvasBackground(currentBgUrl, false, true); // isSwitchingResolution = true
            } 
            // 如果放大到一定程度，且目前顯示的是低解析度圖，就切換成高解析度
            else if (zoom >= 0.35 && !isShowingHighRes) {
                setCanvasBackground(currentBgUrl, false, true); // isSwitchingResolution = true
            }
        }, 250); // 在停止操作 250 毫秒後執行
    };
    canvas.on('after:render', debouncedCheckBgSwitch);
    // ▲▲▲ ▲▲▲ ▲▲▲

    window.addEventListener('keydown', (e) => { if (canvas.getActiveObject() && canvas.getActiveObject().isEditing) return; if (e.code === 'Space') { e.preventDefault(); spaceKeyDown = true; canvas.defaultCursor = 'grab'; canvas.selection = false; } if (e.ctrlKey || e.metaKey) { e.preventDefault(); const withShift = e.shiftKey; switch (e.key.toLowerCase()) { case 'z': if (withShift) redo(); else undo(); break; case 'y': redo(); break; case '=': case '+': zoomInBtn.click(); break; case '-': zoomOutBtn.click(); break; case '0': zoomResetBtn.click(); break; } } });
    window.addEventListener('keyup', (e) => { if (e.code === 'Space') { spaceKeyDown = false; if (!isPanning) { canvas.selection = true; canvas.defaultCursor = 'default'; } } });
    canvas.on('mouse:down', (opt) => { if (spaceKeyDown) { isPanning = true; canvas.defaultCursor = 'grabbing'; const evt = opt.e; lastPosX = evt.clientX; lastPosY = evt.clientY; } });
    canvas.on('mouse:move', (opt) => { if (isPanning) { const evt = opt.e; const deltaX = evt.clientX - lastPosX; const deltaY = evt.clientY - lastPosY; canvas.viewportTransform[4] += deltaX; canvas.viewportTransform[5] += deltaY; canvas.requestRenderAll(); lastPosX = evt.clientX; lastPosY = evt.clientY; } });
    canvas.on('mouse:up', (opt) => { isPanning = false; if (spaceKeyDown) { canvas.defaultCursor = 'grab'; } else { canvas.selection = true; canvas.defaultCursor = 'default'; } });
    canvas.on('mouse:wheel', (opt) => { const delta = opt.e.deltaY; let zoom = canvas.getZoom(); if (opt.e.ctrlKey) { zoom *= 0.999 ** delta; if (zoom > 20) zoom = 20; if (zoom < 0.01) zoom = 0.01; canvas.zoomToPoint({ x: opt.e.offsetX, y: opt.e.offsetY }, zoom); opt.e.preventDefault(); opt.e.stopPropagation(); } });

    // --- 程式進入點 ---
    initPresetTabsAndGalleries();
});