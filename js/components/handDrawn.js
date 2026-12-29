/**
 * Smooth Hand-Drawn Canvas Engine (Gel Pen, Pastel Highlighter, Soft Marker, Eraser)
 * Renders identically in Editor, 3D Flipbook Preview, and PNG/PDF Export.
 */
import { appState } from '../state.js';

export const SHEET_W = 620;
export const SHEET_H = 840;

export function renderStrokesToCanvas(canvas, strokes = []) {
  if (!canvas) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (canvas.width !== SHEET_W * dpr || canvas.height !== SHEET_H * dpr) {
    canvas.width = SHEET_W * dpr;
    canvas.height = SHEET_H * dpr;
  }
  const ctx = canvas.getContext('2d');
  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, SHEET_W, SHEET_H);

  for (const stroke of strokes) {
    const pts = stroke.points || [];
    if (pts.length === 0) continue;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (stroke.tool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.strokeStyle = 'rgba(0,0,0,1)';
      ctx.lineWidth = (stroke.size || 6) * 3.2;
    } else if (stroke.tool === 'highlighter') {
      ctx.globalCompositeOperation = 'multiply';
      ctx.globalAlpha = 0.34;
      ctx.strokeStyle = stroke.color || '#ffd6e5';
      ctx.lineWidth = (stroke.size || 4) * 3.8;
    } else if (stroke.tool === 'marker') {
      ctx.globalAlpha = 0.88;
      ctx.strokeStyle = stroke.color || '#ec6d98';
      ctx.lineWidth = (stroke.size || 4) * 2.1;
    } else {
      // Smooth Gel Pen
      ctx.globalAlpha = 1;
      ctx.strokeStyle = stroke.color || '#4a3440';
      ctx.lineWidth = stroke.size || 3.5;
    }

    ctx.beginPath();
    if (pts.length === 1) {
      ctx.arc(pts[0][0], pts[0][1], ctx.lineWidth / 2, 0, Math.PI * 2);
      ctx.fillStyle = ctx.strokeStyle;
      ctx.fill();
    } else {
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length - 1; i++) {
        const midX = (pts[i][0] + pts[i + 1][0]) / 2;
        const midY = (pts[i][1] + pts[i + 1][1]) / 2;
        ctx.quadraticCurveTo(pts[i][0], pts[i][1], midX, midY);
      }
      const last = pts[pts.length - 1];
      ctx.lineTo(last[0], last[1]);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();
}

export function attachHandDrawnController(canvas, page, { onSaveStrokes }) {
  if (!canvas) return () => {};
  if (!Array.isArray(page.strokes)) page.strokes = [];
  renderStrokesToCanvas(canvas, page.strokes);

  let drawing = false;
  let currentStroke = null;

  const getPoint = (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * SHEET_W;
    const y = ((e.clientY - rect.top) / rect.height) * SHEET_H;
    return [Math.round(x * 10) / 10, Math.round(y * 10) / 10];
  };

  const onDown = (e) => {
    if (!appState.drawMode) return;
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    drawing = true;
    currentStroke = {
      tool: appState.drawTool,
      color: appState.drawColor,
      size: appState.drawSize,
      points: [getPoint(e)],
    };
    page.strokes.push(currentStroke);
    renderStrokesToCanvas(canvas, page.strokes);
  };

  const onMove = (e) => {
    if (!drawing || !currentStroke) return;
    e.preventDefault();
    const pt = getPoint(e);
    const prev = currentStroke.points[currentStroke.points.length - 1];
    if (Math.hypot(pt[0] - prev[0], pt[1] - prev[1]) >= 2) {
      currentStroke.points.push(pt);
      renderStrokesToCanvas(canvas, page.strokes);
    }
  };

  const onUp = () => {
    if (!drawing) return;
    drawing = false;
    currentStroke = null;
    if (onSaveStrokes) onSaveStrokes();
  };

  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onUp);

  return () => {
    canvas.removeEventListener('pointerdown', onDown);
    canvas.removeEventListener('pointermove', onMove);
    canvas.removeEventListener('pointerup', onUp);
    canvas.removeEventListener('pointercancel', onUp);
  };
}
