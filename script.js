document.addEventListener('DOMContentLoaded', () => {
    // --- 程式設定區 ---
    const PRESET_CATEGORIES = [
        {
            name: '訂單格子',
            images: [
                'image/訂單格子B5.jpg',
                'image/訂單格子A4.jpg'
            ]
        },
        {
            name: '訂單無格',
            images: [
                'image/訂單無格B5.jpg',
                'image/訂單無格A4.jpg'
            ]
        },
        {
            name: '剪布單',
            images: [
                'image/剪布單.jpg',
            ]
        },
        {
            name: '車工+工單',
            images: [
                'image/車工單.jpg',
                'image/工單.jpg'
            ]
        }
    ];

    // --- 畫布尺寸與顯示區域設定 ---
    const CANVAS_WIDTH = 2480;
    const CANVAS_HEIGHT = 3508;
    const DISPLAY_MAX_WIDTH = 600;

    // --- 初始化 Fabric.js 畫布 ---
    const canvas = new fabric.Canvas('editor-canvas', {
        width: CANVAS_WIDTH,
        height: CANVAS_HEIGHT,
        backgroundColor: '#fff'
    });

    // --- 計算並套用縮放 ---
    const zoom = DISPLAY_MAX_WIDTH / CANVAS_WIDTH;
    canvas.setZoom(zoom);
    canvas.wrapperEl.style.width = (CANVAS_WIDTH * zoom) + 'px';
    canvas.wrapperEl.style.height = (CANVAS_HEIGHT * zoom) + 'px';

    // --- DOM 元素 ---
    const bgUploader = document.getElementById('bg-uploader');
    const tabButtonsContainer = document.getElementById('tab-buttons');
    const presetGalleriesContainer = document.getElementById('preset-galleries');
    const addTextBtn = document.getElementById('add-text');
    const addStarBtn = document.getElementById('add-star-block');
    const addLabelBtn = document.getElementById('add-label-block');
    const addImageBtn = document.getElementById('add-image-block');
    const imageBlockUploader = document.getElementById('image-block-uploader');
    const controlsPanel = document.getElementById('controls-panel');
    const textControls = document.getElementById('text-controls');
    const colorPicker = document.getElementById('color-picker');
    const fontSizeInput = document.getElementById('font-size');
    const deleteBtn = document.getElementById('delete-btn');
    const exportPngBtn = document.getElementById('export-png');
    const exportPdfBtn = document.getElementById('export-pdf');

    // --- 函式定義 ---
    const setCanvasBackground = (url) => {
        fabric.Image.fromURL(url, (img) => {
            canvas.setBackgroundImage(img, canvas.renderAll.bind(canvas));
        }, { crossOrigin: 'anonymous' });
    };

    const initPresetTabsAndGalleries = () => {
        PRESET_CATEGORIES.forEach((category, index) => {
            const tabButton = document.createElement('button');
            tabButton.className = 'tab-button';
            tabButton.textContent = category.name;
            tabButton.dataset.category = category.name;
            tabButtonsContainer.appendChild(tabButton);
            const gallery = document.createElement('div');
            gallery.className = 'gallery-content';
            gallery.dataset.category = category.name;
            presetGalleriesContainer.appendChild(gallery);
            category.images.forEach(url => {
                const img = document.createElement('img');
                img.src = url;
                img.classList.add('preset-thumb');
                img.dataset.url = url;
                img.addEventListener('click', (e) => {
                    document.querySelectorAll('.preset-thumb').forEach(thumb => thumb.classList.remove('selected'));
                    e.target.classList.add('selected');
                    setCanvasBackground(e.target.dataset.url);
                });
                gallery.appendChild(img);
            });
            if (index === 0) {
                tabButton.classList.add('active');
                gallery.classList.add('active');
                if (category.images.length > 0) {
                    gallery.querySelector('.preset-thumb').classList.add('selected');
                    setCanvasBackground(category.images[0]);
                }
            }
        });
        tabButtonsContainer.addEventListener('click', (e) => {
            if (e.target.matches('.tab-button')) {
                const category = e.target.dataset.category;
                tabButtonsContainer.querySelectorAll('.tab-button').forEach(btn => btn.classList.remove('active'));
                e.target.classList.add('active');
                presetGalleriesContainer.querySelectorAll('.gallery-content').forEach(gallery => {
                    gallery.classList.toggle('active', gallery.dataset.category === category);
                });
            }
        });
    };

    const updateControls = () => {
        const activeObject = canvas.getActiveObject();
        if (activeObject) {
            controlsPanel.classList.remove('hidden');
            const fill = activeObject.get('fill');
            const isText = activeObject.isType('i-text', 'textbox') || (activeObject.isType('group') && activeObject.getObjects('textbox').length > 0);
            if (typeof fill === 'string') {
                colorPicker.value = fill;
                colorPicker.parentElement.classList.remove('hidden');
            } else {
                 colorPicker.parentElement.classList.add('hidden');
            }
            if (isText) {
                textControls.classList.remove('hidden');
                let textObject = activeObject;
                if(activeObject.isType('group')) {
                    textObject = activeObject.getObjects('textbox')[0];
                }
                fontSizeInput.value = textObject.get('fontSize');
            } else {
                textControls.classList.add('hidden');
            }
        } else {
            controlsPanel.classList.add('hidden');
        }
    };

    // --- 事件監聽 ---
    bgUploader.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (f) => setCanvasBackground(f.target.result);
        reader.readAsDataURL(file);
        document.querySelectorAll('.preset-thumb').forEach(thumb => thumb.classList.remove('selected'));
        document.querySelectorAll('.tab-button').forEach(btn => btn.classList.remove('active'));
    });
    
    addTextBtn.addEventListener('click', () => {
        const text = new fabric.IText('點我編輯文字', {
            left: 500, top: 500, fontFamily: 'sans-serif', fontSize: 80, fill: '#333'
        });
        canvas.add(text);
    });

    addStarBtn.addEventListener('click', () => {
        const starPath = 'M 50 0 L 61 35 L 98 35 L 68 57 L 79 91 L 50 70 L 21 91 L 32 57 L 2 35 L 39 35 Z';
        const star = new fabric.Path(starPath, {
            left: 600, top: 400, fill: '#ffc107', stroke: '#c79100', strokeWidth: 2
        });
        star.scale(3);
        star.setControlsVisibility({ mtr: false });
        canvas.add(star);
    });

    addLabelBtn.addEventListener('click', () => {
        const rect = new fabric.Rect({
            width: 500, height: 120, fill: 'rgba(255,255,255,0.8)', stroke: '#007bff', strokeWidth: 6
        });
        const text = new fabric.Textbox('可拖曳標籤', {
            width: 480, fontSize: 48, textAlign: 'center', fill: '#000', originX: 'center', originY: 'center'
        });
        const group = new fabric.Group([rect, text], {
            left: 800, top: 800
        });
        canvas.add(group);
    });

    addImageBtn.addEventListener('click', () => {
        imageBlockUploader.click();
    });

    imageBlockUploader.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (f) => {
            fabric.Image.fromURL(f.target.result, (img) => {
                img.scaleToWidth(500);
                img.set({ left: 200, top: 200 });
                canvas.add(img);
            });
        };
        reader.readAsDataURL(file);
        e.target.value = '';
    });

    canvas.on({
        'selection:created': updateControls,
        'selection:updated': updateControls,
        'selection:cleared': updateControls
    });

    colorPicker.addEventListener('input', (e) => {
        const activeObject = canvas.getActiveObject();
        if (activeObject) {
            if (activeObject.isType('group')) {
                activeObject.getObjects('rect')[0]?.set('fill', e.target.value);
            } else {
                activeObject.set('fill', e.target.value);
            }
            canvas.renderAll();
        }
    });

    fontSizeInput.addEventListener('input', (e) => {
        const activeObject = canvas.getActiveObject();
        if (activeObject) {
            const newSize = parseInt(e.target.value, 10);
            if (activeObject.isType('group')) {
                activeObject.getObjects('textbox')[0]?.set('fontSize', newSize);
            } else if (activeObject.isType('i-text') || activeObject.isType('textbox')) {
                activeObject.set('fontSize', newSize);
            }
            canvas.renderAll();
        }
    });

    deleteBtn.addEventListener('click', () => {
        canvas.getActiveObjects().forEach(obj => canvas.remove(obj));
        canvas.discardActiveObject().renderAll();
    });

    exportPngBtn.addEventListener('click', () => {
        canvas.setZoom(1);
        canvas.wrapperEl.style.width = CANVAS_WIDTH + 'px';
        canvas.wrapperEl.style.height = CANVAS_HEIGHT + 'px';
        canvas.renderAll();
        const dataURL = canvas.toDataURL({
            format: 'png', quality: 1.0, multiplier: 1
        });
        const link = document.createElement('a');
        link.href = dataURL;
        link.download = 'my-artwork-A4.png';
        link.click();
        canvas.setZoom(zoom);
        canvas.wrapperEl.style.width = (CANVAS_WIDTH * zoom) + 'px';
        canvas.wrapperEl.style.height = (CANVAS_HEIGHT * zoom) + 'px';
        canvas.renderAll();
    });

    exportPdfBtn.addEventListener('click', () => {
        canvas.setZoom(1);
        canvas.wrapperEl.style.width = CANVAS_WIDTH + 'px';
        canvas.wrapperEl.style.height = CANVAS_HEIGHT + 'px';
        canvas.renderAll();
        const { jsPDF } = window.jspdf;
        const imgData = canvas.toDataURL({ format: 'png', quality: 1.0 });
        const pdf = new jsPDF({
            orientation: 'portrait',
            unit: 'px',
            format: [CANVAS_WIDTH, CANVAS_HEIGHT]
        });
        pdf.addImage(imgData, 'PNG', 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
        pdf.save('my-artwork-A4.pdf');
        canvas.setZoom(zoom);
        canvas.wrapperEl.style.width = ((CANVAS_WIDTH * zoom)) + 'px';
        canvas.wrapperEl.style.height = ((CANVAS_HEIGHT * zoom)) + 'px';
        canvas.renderAll();
    });

    // --- 程式進入點 ---
    initPresetTabsAndGalleries();
});