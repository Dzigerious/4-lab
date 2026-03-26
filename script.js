/* ═══════════════════════════════════════════════
   STATE
═══════════════════════════════════════════════ */
let mode     = 'raster';
let tool     = 'brush';
let color    = '#2c7ef8';
let drawing  = false;
let lastX    = 0, lastY = 0;
let magicHue = 0;

/* ═══════════════════════════════════════════════
   CANVAS INIT
═══════════════════════════════════════════════ */
const rasterCanvas = document.getElementById('rasterCanvas');
const ctx          = rasterCanvas.getContext('2d');
const svg          = document.getElementById('vectorSvg');

function resizeCanvas() {
  const container = document.getElementById('canvasContainer');
  const w = container.clientWidth;
  const h = container.clientHeight;

  // Preserve drawing when resizing
  const imgData = ctx.getImageData(0, 0, rasterCanvas.width, rasterCanvas.height);
  rasterCanvas.width  = w;
  rasterCanvas.height = h;
  ctx.putImageData(imgData, 0, 0);

  svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
}

window.addEventListener('resize', resizeCanvas);
setTimeout(resizeCanvas, 50);

/* ═══════════════════════════════════════════════
   MODE SWITCH
═══════════════════════════════════════════════ */
function setMode(m) {
  mode = m;

  document.getElementById('btnRaster').classList.toggle('active', m === 'raster');
  document.getElementById('btnVector').classList.toggle('active', m === 'vector');

  rasterCanvas.style.display = m === 'raster' ? 'block' : 'none';
  svg.style.display           = m === 'vector' ? 'block' : 'none';

  document.getElementById('modeIndicator').textContent =
    `Active: ${m === 'raster' ? 'Raster' : 'Vector'}`;

  setStatus(m === 'raster' ? 'Растровий режим' : 'Векторний режим');
}

/* ═══════════════════════════════════════════════
   COLOR
═══════════════════════════════════════════════ */
function updateColor() {
  color = document.getElementById('colorPicker').value;
  document.getElementById('colorPreview').style.background = color;

  // Apply color to currently selected vector shape
  if (selectedShape) {
    selectedShape.setAttribute('fill', color);
  }
}

/* ═══════════════════════════════════════════════
   RASTER — TOOL SELECTION
═══════════════════════════════════════════════ */
function setTool(t) {
  tool = t;

  ['btnBrush', 'btnEraser', 'btnMagic'].forEach(id => {
    document.getElementById(id)?.classList.remove('active');
  });

  const btnMap = { brush: 'btnBrush', eraser: 'btnEraser', magic: 'btnMagic' };
  document.getElementById(btnMap[t])?.classList.add('active');

  setStatus(`Інструмент: ${t}`);
}

/* ═══════════════════════════════════════════════
   RASTER — DRAWING EVENTS
═══════════════════════════════════════════════ */
rasterCanvas.addEventListener('mousedown', e => {
  if (mode !== 'raster') return;
  drawing = true;
  [lastX, lastY] = getPos(e, rasterCanvas);

  // Draw a dot on click
  ctx.beginPath();
  ctx.arc(lastX, lastY, getSize() / 2, 0, Math.PI * 2);
  ctx.fillStyle = tool === 'eraser' ? '#08112a' : getDrawColor();
  ctx.fill();

  setStatus('Малюємо…');
});

rasterCanvas.addEventListener('mousemove', e => {
  if (!drawing || mode !== 'raster') return;

  const [x, y] = getPos(e, rasterCanvas);

  ctx.beginPath();
  ctx.lineWidth   = getSize();
  ctx.lineCap     = 'round';
  ctx.lineJoin    = 'round';
  ctx.strokeStyle = tool === 'eraser' ? '#08112a' : getDrawColor();
  ctx.moveTo(lastX, lastY);
  ctx.lineTo(x, y);
  ctx.stroke();

  [lastX, lastY] = [x, y];
  if (tool === 'magic') magicHue = (magicHue + 3) % 360;
});

rasterCanvas.addEventListener('mouseup',    () => { drawing = false; setStatus('Готово'); });
rasterCanvas.addEventListener('mouseleave', () => { drawing = false; });

/* ─── Touch support ─── */
rasterCanvas.addEventListener('touchstart', e => {
  e.preventDefault();
  const t = e.touches[0];
  rasterCanvas.dispatchEvent(new MouseEvent('mousedown', {
    clientX: t.clientX, clientY: t.clientY
  }));
}, { passive: false });

rasterCanvas.addEventListener('touchmove', e => {
  e.preventDefault();
  const t = e.touches[0];
  rasterCanvas.dispatchEvent(new MouseEvent('mousemove', {
    clientX: t.clientX, clientY: t.clientY
  }));
}, { passive: false });

rasterCanvas.addEventListener('touchend', () => {
  rasterCanvas.dispatchEvent(new MouseEvent('mouseup'));
});

/* ─── Helpers ─── */
function getPos(e, el) {
  const rect = el.getBoundingClientRect();
  return [e.clientX - rect.left, e.clientY - rect.top];
}

function getSize() {
  return parseInt(document.getElementById('brushSize').value);
}

function getDrawColor() {
  if (tool === 'magic') return `hsl(${magicHue}, 90%, 60%)`;
  return color;
}

/* ─── Clear / Save PNG ─── */
function clearRaster() {
  ctx.clearRect(0, 0, rasterCanvas.width, rasterCanvas.height);
  setStatus('Полотно очищено');
}

function savePNG() {
  const link = document.createElement('a');
  link.href     = rasterCanvas.toDataURL('image/png');
  link.download = 'drawing.png';
  link.click();
  setStatus('Збережено як PNG');
}

/* ═══════════════════════════════════════════════
   VECTOR — STATE
═══════════════════════════════════════════════ */
let shapes        = [];
let selectedShape = null;
let dragOffset    = { x: 0, y: 0 };
let isDragging    = false;

/* ═══════════════════════════════════════════════
   VECTOR — ADD SHAPES
═══════════════════════════════════════════════ */
function addShape(type) {
  const w  = svg.clientWidth  || 800;
  const h  = svg.clientHeight || 600;
  const cx = Math.random() * (w - 100) + 50;
  const cy = Math.random() * (h - 100) + 50;

  let el;

  if (type === 'rect') {
    el = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    el.setAttribute('x',      cx - 50);
    el.setAttribute('y',      cy - 35);
    el.setAttribute('width',  100);
    el.setAttribute('height', 70);
    el.setAttribute('rx',     8);
  } else {
    el = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    el.setAttribute('cx', cx);
    el.setAttribute('cy', cy);
    el.setAttribute('r',  50);
  }

  el.setAttribute('fill',         color);
  el.setAttribute('stroke',       'rgba(255,255,255,0.18)');
  el.setAttribute('stroke-width', '1.5');
  el.style.cursor = 'grab';
  el.style.filter = 'drop-shadow(0 4px 12px rgba(0,0,0,0.5))';

  svg.appendChild(el);
  shapes.push({ el, type });

  attachDrag(el);
  selectShape(el);
  renderShapeList();
  setStatus(`Додано ${type}`);
}

/* ═══════════════════════════════════════════════
   VECTOR — DRAG & DROP
═══════════════════════════════════════════════ */
function attachDrag(el) {
  el.addEventListener('mousedown', e => {
    if (mode !== 'vector') return;
    e.stopPropagation();

    selectShape(el);
    isDragging = true;

    const pt  = svgPoint(e);
    const tag = el.tagName;

    if (tag === 'rect') {
      dragOffset.x = pt.x - parseFloat(el.getAttribute('x'));
      dragOffset.y = pt.y - parseFloat(el.getAttribute('y'));
    } else {
      dragOffset.x = pt.x - parseFloat(el.getAttribute('cx'));
      dragOffset.y = pt.y - parseFloat(el.getAttribute('cy'));
    }

    el.style.cursor = 'grabbing';
  });
}

svg.addEventListener('mousemove', e => {
  if (!isDragging || !selectedShape) return;

  const pt  = svgPoint(e);
  const tag = selectedShape.tagName;

  if (tag === 'rect') {
    selectedShape.setAttribute('x', pt.x - dragOffset.x);
    selectedShape.setAttribute('y', pt.y - dragOffset.y);
  } else {
    selectedShape.setAttribute('cx', pt.x - dragOffset.x);
    selectedShape.setAttribute('cy', pt.y - dragOffset.y);
  }
});

svg.addEventListener('mouseup', () => {
  isDragging = false;
  if (selectedShape) selectedShape.style.cursor = 'grab';
});

svg.addEventListener('mouseleave', () => {
  isDragging = false;
});

svg.addEventListener('click', e => {
  if (e.target === svg) deselect();
});

function svgPoint(e) {
  const rect = svg.getBoundingClientRect();
  return { x: e.clientX - rect.left, y: e.clientY - rect.top };
}

/* ═══════════════════════════════════════════════
   VECTOR — SELECT / DESELECT / DELETE
═══════════════════════════════════════════════ */
function selectShape(el) {
  deselect();
  selectedShape = el;
  el.setAttribute('stroke',       'rgba(91,157,255,0.9)');
  el.setAttribute('stroke-width', '2.5');
  renderShapeList();

  // Sync color picker to selected shape's fill
  const fill = el.getAttribute('fill');
  if (fill && fill.startsWith('#')) {
    document.getElementById('colorPicker').value = fill;
    document.getElementById('colorPreview').style.background = fill;
    color = fill;
  }
}

function deselect() {
  if (!selectedShape) return;
  selectedShape.setAttribute('stroke',       'rgba(255,255,255,0.18)');
  selectedShape.setAttribute('stroke-width', '1.5');
  selectedShape = null;
  renderShapeList();
}

function deleteSelected() {
  if (!selectedShape) {
    setStatus('Нічого не вибрано');
    return;
  }
  svg.removeChild(selectedShape);
  shapes = shapes.filter(s => s.el !== selectedShape);
  selectedShape = null;
  renderShapeList();
  setStatus('Фігуру видалено');
}

/* ═══════════════════════════════════════════════
   VECTOR — SHAPE LIST (sidebar)
═══════════════════════════════════════════════ */
function renderShapeList() {
  const list = document.getElementById('shapeList');
  list.innerHTML = '';

  shapes.forEach(({ el, type }, i) => {
    const item = document.createElement('div');
    item.className = 'shape-item' + (el === selectedShape ? ' selected' : '');

    const dot = document.createElement('div');
    dot.className        = 'shape-dot';
    dot.style.background = el.getAttribute('fill') || color;

    const label = document.createElement('span');
    label.textContent = `${i + 1}. ${type === 'rect' ? '■ Rect' : '● Circle'}`;

    item.appendChild(dot);
    item.appendChild(label);
    item.addEventListener('click', () => {
      setMode('vector');
      selectShape(el);
    });

    list.appendChild(item);
  });
}

/* ═══════════════════════════════════════════════
   STATUS BAR
═══════════════════════════════════════════════ */
function setStatus(msg) {
  document.getElementById('statusText').textContent = msg;
}

/* ═══════════════════════════════════════════════
   INIT
═══════════════════════════════════════════════ */
setMode('raster');
setTool('brush');