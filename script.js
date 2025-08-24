document.addEventListener('DOMContentLoaded', () => {
    // --- 程式設定區 ---
    const PRESET_CATEGORIES = [
        { name: '訂單格子', images: [ { high: 'image/訂單格子A4.jpg', preview: 'image/訂單格子A4_preview.jpg' }, { high: 'image/訂單格子B5.jpg', preview: 'image/訂單格子B5_preview.jpg' } ] },
        { name: '訂單無格', images: [ { high: 'image/訂單無格A4.jpg', preview: 'image/訂單無格A4_preview.jpg' }, { high: 'image/訂單無格B5.jpg', preview: 'image/訂單無格B5_preview.jpg' } ] },
        { name: '剪布單', images: [ { high: 'image/剪布單.jpg', preview: 'image/剪布單_preview.jpg' } ] },
        { name: '車工+工單', images: [ { high: 'image/車工單.jpg', preview: 'image/車工單_preview.jpg' }, { high: 'image/工單.jpg', preview: 'image/工單_preview.jpg' } ] }
    ];
    const CANVAS_WIDTH = 2480; const CANVAS_HEIGHT = 3508;
    const tableFields = [
        { left: 350, top: 250, width: 700, height: 60, text: '廠商名稱...' }, { left: 1600, top: 250, width: 700, height: 60, text: '訂購日期...' }, { left: 170, top: 530, width: 600, height: 80, text: '品名...' }, { left: 770, top: 530, width: 400, height: 80, text: '規格...' }, { left: 1170, top: 530, width: 300, height: 80, text: '數量...' }, { left: 1470, top: 530, width: 300, height: 80, text: '單價...' }, { left: 1770, top: 530, width: 500, height: 80, text: '備註...' }, { left: 350, top: 1200, width: 700, height: 60, text: '工廠名稱...' },
    ];

    // --- DOM 元素 ---
    const canvasContainer = document.querySelector('.canvas-container');
    const canvas = new fabric.Canvas('editor-canvas', { width: CANVAS_WIDTH, height: CANVAS_HEIGHT, backgroundColor: '#fff', preserveObjectStacking: true, imageSmoothingEnabled: false });
    const pageTabs = document.getElementById('page-tabs'); const addPageBtn = document.getElementById('add-page-btn');
    const undoBtn = document.getElementById('undo-btn'); const redoBtn = document.getElementById('redo-btn'); const saveBtn = document.getElementById('save-btn'); const clearStorageBtn = document.getElementById('clear-storage-btn'); const bgUploader = document.getElementById('bg-uploader'); const tabButtonsContainer = document.getElementById('tab-buttons'); const presetGalleriesContainer = document.getElementById('preset-galleries'); const addTextBtn = document.getElementById('add-text'); const addTableBtn = document.getElementById('add-table-btn'); const controlsPanel = document.getElementById('controls-panel'); const textControls = document.getElementById('text-controls'); const colorPicker = document.getElementById('color-picker'); const fontSizeInput = document.getElementById('font-size'); const deleteBtn = document.getElementById('delete-btn'); const exportPngBtn = document.getElementById('export-png'); const exportPdfBtn = document.getElementById('export-pdf'); const zoomInBtn = document.getElementById('zoom-in-btn'); const zoomOutBtn = document.getElementById('zoom-out-btn'); const zoomResetBtn = document.getElementById('zoom-reset-btn'); const alignmentControls = document.getElementById('alignment-controls');

    // --- 狀態變數 ---
    let pages = []; let activePageIndex = -1;
    let isProcessingHistory = false; let spaceKeyDown = false; let isPanning = false; let lastPosX, lastPosY;

    // --- 視圖與縮放函式 ---
    const fitCanvasToContainer = () => { const containerWidth = canvasContainer.clientWidth - 40; const containerHeight = canvasContainer.clientHeight - 40; const scaleX = containerWidth / CANVAS_WIDTH; const scaleY = containerHeight / CANVAS_HEIGHT; const zoom = Math.min(scaleX, scaleY); canvas.setViewportTransform([zoom, 0, 0, zoom, 0, 0]); const canvasWidth = CANVAS_WIDTH * zoom; const canvasHeight = CANVAS_HEIGHT * zoom; const panX = (containerWidth - canvasWidth) / 2; const panY = (containerHeight - canvasHeight) / 2; canvas.viewportTransform[4] = panX; canvas.viewportTransform[5] = panY; canvas.renderAll(); };
    const setDefaultView = () => { fitCanvasToContainer(); const newZoom = (canvasContainer.clientWidth - 40) / CANVAS_WIDTH; const panX = ((canvasContainer.clientWidth - 40) - (CANVAS_WIDTH * newZoom)) / 2; canvas.setViewportTransform([newZoom, 0, 0, newZoom, panX, 20]); canvas.setZoom(newZoom); canvas.renderAll(); };
    
    // --- 核心多頁面管理函式 ---
    const renderPageTabs = () => { pageTabs.innerHTML = ''; pages.forEach((page, index) => { const tab = document.createElement('div'); tab.className = 'page-tab'; tab.textContent = page.name || `頁面 ${index + 1}`; if (index === activePageIndex) tab.classList.add('active'); tab.addEventListener('click', () => switchPage(index)); pageTabs.appendChild(tab); }); };
    const switchPage = (index) => { if (index === activePageIndex || index < 0 || index >= pages.length) return; if (activePageIndex > -1) pages[activePageIndex].canvasState = canvas.toDatalessJSON(); activePageIndex = index; const newPage = pages[activePageIndex]; isProcessingHistory = true; canvas.loadFromJSON(newPage.canvasState, () => { canvas.renderAll(); isProcessingHistory = false; updateHistoryButtons(); }); renderPageTabs(); };
    const addPage = (name = `頁面 ${pages.length + 1}`, bgUrlPair = null, canvasState = null) => { const newPage = { name: name, bgUrlPair: bgUrlPair, canvasState: canvasState || { version: '5.3.0', objects: [] }, history: { stack: [], redoStack: [] } }; pages.push(newPage); switchPage(pages.length - 1); if (bgUrlPair) { setCanvasBackground(bgUrlPair, true); } else { saveState(); } };
    const saveAllPages = () => { if (activePageIndex > -1) pages[activePageIndex].canvasState = canvas.toDatalessJSON(); try { localStorage.setItem('fabricMultiPageState', JSON.stringify(pages)); localStorage.setItem('fabricActivePageIndex', activePageIndex); alert('所有頁面進度已儲存！'); } catch (e) { alert('儲存失敗！'); } };
    const loadAllPages = () => { const savedPages = localStorage.getItem('fabricMultiPageState'); const savedIndex = localStorage.getItem('fabricActivePageIndex'); if (savedPages) { pages = JSON.parse(savedPages); activePageIndex = (savedIndex && parseInt(savedIndex, 10) < pages.length) ? parseInt(savedIndex, 10) : 0; if (pages.length > 0) { switchPage(activePageIndex); } else { addPage(); } } else { addPage(); } renderPageTabs(); };
    const clearAllStorage = () => { if (confirm('確定要清除所有儲存的進度嗎？')) { localStorage.removeItem('fabricMultiPageState'); localStorage.removeItem('fabricActivePageIndex'); alert('儲存的進度已被清除。'); window.location.reload(); } };
    
    // --- 功能函式 (已適配多頁面) ---
    const saveState = () => { if (isProcessingHistory || activePageIndex < 0) return; if (!pages[activePageIndex].history) pages[activePageIndex].history = { stack: [], redoStack: [] }; pages[activePageIndex].history.redoStack = []; pages[activePageIndex].history.stack.push(JSON.stringify(canvas.toDatalessJSON())); updateHistoryButtons(); };
    const undo = () => { if (activePageIndex < 0 || pages[activePageIndex].history.stack.length <= 1) return; isProcessingHistory = true; const lastState = pages[activePageIndex].history.stack.pop(); pages[activePageIndex].history.redoStack.push(lastState); const prevState = pages[activePageIndex].history.stack[pages[activePageIndex].history.stack.length - 1]; canvas.loadFromJSON(prevState, () => { canvas.renderAll(); isProcessingHistory = false; updateHistoryButtons(); }); };
    const redo = () => { if (activePageIndex < 0 || pages[activePageIndex].history.redoStack.length === 0) return; isProcessingHistory = true; const nextState = pages[activePageIndex].history.redoStack.pop(); pages[activePageIndex].history.stack.push(nextState); canvas.loadFromJSON(nextState, () => { canvas.renderAll(); isProcessingHistory = false; updateHistoryButtons(); }); };
    const updateHistoryButtons = () => { if (activePageIndex < 0) { undoBtn.disabled = true; redoBtn.disabled = true; return; } undoBtn.disabled = pages[activePageIndex].history.stack.length <= 1; redoBtn.disabled = pages[activePageIndex].history.redoStack.length === 0; };
    const setCanvasBackground = (urlPair, isInitialLoad = false) => {
        if (activePageIndex < 0 || !urlPair || !urlPair.high) return;
        pages[activePageIndex].name = urlPair.high.split('/').pop().replace(/\.jpg|\.png/i, '');
        pages[activePageIndex].bgUrlPair = urlPair;
        const urlToLoad = urlPair.preview || urlPair.high;
        fabric.Image.fromURL(urlToLoad, (img) => {
            const scaleX = canvas.width / img.width; const scaleY = canvas.height / img.height; const scale = Math.max(scaleX, scaleY);
            img.set({ scaleX: scale, scaleY: scale, originX: 'center', originY: 'center', left: canvas.width / 2, top: canvas.height / 2 });
            canvas.setBackgroundImage(img, () => {
                canvas.renderAll(); renderPageTabs();
                if (isInitialLoad) setDefaultView();
                saveState();
            }, { erasable: false });
        }, { crossOrigin: 'anonymous' });
    };
    
    const initPresetTabsAndGalleries = () => {
        let activeTabIndex = 0;
        PRESET_CATEGORIES.forEach((category, categoryIndex) => {
            const tabButton = document.createElement('button');
            tabButton.className = 'tab-button';
            tabButton.textContent = category.name;
            if (categoryIndex === activeTabIndex) tabButton.classList.add('active');
            tabButton.addEventListener('click', () => {
                activeTabIndex = categoryIndex;
                tabButtonsContainer.querySelectorAll('.tab-button').forEach((btn, i) => btn.classList.toggle('active', i === activeTabIndex));
                presetGalleriesContainer.querySelectorAll('.gallery-content').forEach((g, i) => g.classList.toggle('active', i === activeTabIndex));
            });
            tabButtonsContainer.appendChild(tabButton);
            
            const gallery = document.createElement('div');
            gallery.className = 'gallery-content';
            if (categoryIndex === activeTabIndex) gallery.classList.add('active');
            presetGalleriesContainer.appendChild(gallery);
            
            category.images.forEach(urlPair => {
                const img = document.createElement('img');
                img.src = urlPair.preview || urlPair.high;
                img.classList.add('preset-thumb');
                img.dataset.highUrl = urlPair.high;
                img.dataset.previewUrl = urlPair.preview;
                img.addEventListener('click', (e) => {
                    if (activePageIndex < 0) addPage();
                    const selectedUrlPair = { high: e.target.dataset.highUrl, preview: e.target.dataset.previewUrl };
                    setCanvasBackground(selectedUrlPair);
                });
                gallery.appendChild(img);
            });
        });
    };

    const updateControls = () => { /* ... */ };
    const performExport = () => { /* ... */ };
    const addPredefinedTable = () => { /* ... */ };
    const alignSelectedObjects = () => { /* ... */ };

    // --- 事件監聽 ---
    addPageBtn.addEventListener('click', () => addPage());
    saveBtn.addEventListener('click', saveAllPages); clearStorageBtn.addEventListener('click', clearAllStorage);
    undoBtn.addEventListener('click', undo); redoBtn.addEventListener('click', redo);
    canvas.on({ 'object:added': saveState, 'object:modified': saveState, 'object:removed': saveState });
    addTableBtn.addEventListener('click', addPredefinedTable);
    
    // ▼▼▼ 【重要修正】確保所有事件監聽器都被正確綁定 ▼▼▼
    
    bgUploader.addEventListener('change', (e) => {
        const file = e.target.files[0]; if (!file) return;
        const reader = new FileReader();
        reader.onload = (f) => setCanvasBackground({ high: f.target.result });
        reader.readAsDataURL(file);
        document.querySelectorAll('.preset-thumb').forEach(thumb => thumb.classList.remove('selected'));
        document.querySelectorAll('.tab-button').forEach(btn => btn.classList.remove('active'));
    });

    addTextBtn.addEventListener('click', () => {
        const text = new fabric.IText('點我編輯文字', { left: 500, top: 500, fontFamily: 'sans-serif', fontSize: 80, fill: '#333' });
        canvas.add(text);
    });

    canvas.on({ 'selection:created': updateControls, 'selection:updated': updateControls, 'selection:cleared': updateControls });

    colorPicker.addEventListener('input', (e) => { const activeObject = canvas.getActiveObject(); if (activeObject) { if (activeObject.isType('group')) { activeObject.getObjects().forEach(obj => { if (obj.isType('i-text', 'textbox')) obj.set('fill', e.target.value); }); } else { activeObject.set('fill', e.target.value); } canvas.renderAll(); } });
    fontSizeInput.addEventListener('input', (e) => { const activeObject = canvas.getActiveObject(); if (activeObject) { const newSize = parseInt(e.target.value, 10); if (activeObject.isType('group')) { activeObject.getObjects().forEach(obj => { if (obj.isType('i-text', 'textbox')) obj.set('fontSize', newSize); }); } else if (activeObject.isType('i-text') || activeObject.isType('textbox')) { activeObject.set('fontSize', newSize); } canvas.renderAll(); } });
    
    deleteBtn.addEventListener('click', () => {
        const activeObjects = canvas.getActiveObjects();
        if (activeObjects.length > 0) {
            activeObjects.forEach(obj => canvas.remove(obj));
            canvas.discardActiveObject().renderAll();
        }
    });
    
    document.getElementById('align-left').addEventListener('click', () => alignSelectedObjects('left'));
    document.getElementById('align-top').addEventListener('click', () => alignSelectedObjects('top'));
    
    zoomInBtn.addEventListener('click', () => { canvas.zoomToPoint(new fabric.Point(canvas.getCenter().left, canvas.getCenter().top), canvas.getZoom() * 1.2); });
    zoomOutBtn.addEventListener('click', () => { canvas.zoomToPoint(new fabric.Point(canvas.getCenter().left, canvas.getCenter().top), canvas.getZoom() / 1.2); });
    zoomResetBtn.addEventListener('click', () => { setDefaultView(); });
    
    exportPngBtn.addEventListener('click', () => { performExport(() => { const dataURL = canvas.toDataURL({ format: 'png', quality: 1.0, multiplier: 1 }); const link = document.createElement('a'); link.href = dataURL; link.download = 'my-artwork.png'; link.click(); }); });
    exportPdfBtn.addEventListener('click', () => { performExport(() => { const { jsPDF } = window.jspdf; const imgData = canvas.toDataURL({ format: 'png', quality: 1.0 }); const pdf = new jsPDF({ orientation: 'portrait', unit: 'px', format: [CANVAS_WIDTH, CANVAS_HEIGHT] }); pdf.addImage(imgData, 'PNG', 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT); pdf.save('my-artwork.pdf'); }); });
    
    window.addEventListener('keydown', (e) => {
        if (canvas.getActiveObject() && canvas.getActiveObject().isEditing) return;
        if (e.code === 'Space') { e.preventDefault(); spaceKeyDown = true; }
        if (e.key === 'Delete') {
            const activeObjects = canvas.getActiveObjects();
            if (activeObjects.length > 0) { e.preventDefault(); activeObjects.forEach(obj => canvas.remove(obj)); canvas.discardActiveObject().renderAll(); }
        }
        if (e.ctrlKey || e.metaKey) {
            e.preventDefault();
            if (e.key.toLowerCase() === 's') { saveAllPages(); return; }
            const withShift = e.shiftKey;
            switch (e.key.toLowerCase()) {
                case 'z': if (withShift) redo(); else undo(); break;
                case 'y': redo(); break;
                case '=': case '+': zoomInBtn.click(); break;
                case '-': zoomOutBtn.click(); break;
                case '0': zoomResetBtn.click(); break;
            }
        }
    });
    
    window.addEventListener('keyup', (e) => { if (e.code === 'Space') { spaceKeyDown = false; if (isPanning) { isPanning = false; canvas.selection = true; canvas.defaultCursor = 'default'; canvas.renderAll(); } } });
    canvas.on('mouse:down', (opt) => { if (spaceKeyDown) { isPanning = true; canvas.selection = false; canvas.defaultCursor = 'grabbing'; const evt = opt.e; lastPosX = evt.clientX; lastPosY = evt.clientY; } });
    canvas.on('mouse:move', (opt) => { if (isPanning) { const evt = opt.e; const deltaX = evt.clientX - lastPosX; const deltaY = evt.clientY - lastPosY; canvas.viewportTransform[4] += deltaX; canvas.viewportTransform[5] += deltaY; canvas.requestRenderAll(); lastPosX = evt.clientX; lastPosY = evt.clientY; } });
    canvas.on('mouse:up', (opt) => { if (isPanning) { isPanning = false; canvas.selection = true; canvas.defaultCursor = 'default'; canvas.renderAll(); } });
    canvas.on('mouse:wheel', (opt) => { const delta = opt.e.deltaY; let zoom = canvas.getZoom(); if (opt.e.ctrlKey) { zoom *= 0.999 ** delta; if (zoom > 20) zoom = 20; if (zoom < 0.01) zoom = 0.01; canvas.zoomToPoint({ x: opt.e.offsetX, y: opt.e.offsetY }, zoom); opt.e.preventDefault(); opt.e.stopPropagation(); } });
    
    // --- 程式進入點 ---
    initPresetTabsAndGalleries();
    loadAllPages();
});