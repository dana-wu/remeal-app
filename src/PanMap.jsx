import { useEffect, useRef, useState } from 'react';
import { MAP_SIZE } from './data.js';
import { Icon } from './ui.jsx';

// Draggable / zoomable campus map. Drag with mouse or finger, pinch or scroll to zoom.
// Pins stay the same size on screen; `onPin` only fires on a tap, not at the end of a drag.
// `onTap({ x, y })` gets a tap on the map itself, in map-image coordinates.
export default function PanMap({ src, pins = [], height = 460, center, zoom = 0.5, alt = '', onTap }) {
  const box = useRef(null);
  const [vw, setVw] = useState(358);
  const [view, setView] = useState(null); // { s, x, y }
  const ptrs = useRef(new Map()); const drag = useRef(null); const moved = useRef(false);

  const minS = w => Math.max(w / MAP_SIZE.w, height / MAP_SIZE.h);
  const clamp = (v, w = vw) => {
    const s = Math.min(1.2, Math.max(minS(w), v.s));
    const x = Math.min(0, Math.max(w - MAP_SIZE.w * s, v.x));
    const y = Math.min(0, Math.max(height - MAP_SIZE.h * s, v.y));
    return { s, x, y };
  };
  const centerOn = (cx, cy, s, w = vw) => clamp({ s, x: w / 2 - cx * s, y: height / 2 - cy * s }, w);

  useEffect(() => {
    const w = box.current ? box.current.clientWidth : 358; setVw(w);
    const c = center || { x: MAP_SIZE.w / 2, y: MAP_SIZE.h / 2 };
    setView(centerOn(c.x, c.y, zoom, w));
  }, [src]);

  const zoomAt = (factor, px, py) => setView(v => {
    const s = Math.min(1.2, Math.max(minS(vw), v.s * factor)); const k = s / v.s;
    return clamp({ s, x: px - (px - v.x) * k, y: py - (py - v.y) * k });
  });

  const local = e => { const r = box.current.getBoundingClientRect(); const sc = r.width / box.current.offsetWidth || 1; return { x: (e.clientX - r.left) / sc, y: (e.clientY - r.top) / sc }; };
  const onDown = e => {
    if (!e.target.closest('.marker')) box.current.setPointerCapture(e.pointerId);
    ptrs.current.set(e.pointerId, local(e));
    moved.current = false; drag.current = { start: local(e), view, pinch: null, tap: ptrs.current.size === 1 && !e.target.closest('.marker') };
    if (ptrs.current.size === 2) { const [a, b] = [...ptrs.current.values()]; drag.current.pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), view }; }
  };
  const onMove = e => {
    if (!drag.current || !ptrs.current.has(e.pointerId)) return;
    const p = local(e); ptrs.current.set(e.pointerId, p);
    if (ptrs.current.size === 2 && drag.current.pinch) {
      const [a, b] = [...ptrs.current.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); const v0 = drag.current.pinch.view;
      const s = Math.min(1.2, Math.max(minS(vw), v0.s * d / drag.current.pinch.d)); const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; const k = s / v0.s;
      moved.current = true; setView(clamp({ s, x: mx - (mx - v0.x) * k, y: my - (my - v0.y) * k })); return;
    }
    const dx = p.x - drag.current.start.x, dy = p.y - drag.current.start.y;
    if (Math.abs(dx) + Math.abs(dy) > 4) moved.current = true;
    const v0 = drag.current.view; setView(clamp({ ...v0, x: v0.x + dx, y: v0.y + dy }));
  };
  const onUp = e => {
    if (onTap && drag.current && drag.current.tap && !moved.current && ptrs.current.size === 1 && view) { const p = local(e); onTap({ x: Math.round((p.x - view.x) / view.s), y: Math.round((p.y - view.y) / view.s) }); }
    ptrs.current.delete(e.pointerId); if (ptrs.current.size === 0) drag.current = null; else drag.current = { start: [...ptrs.current.values()][0], view, pinch: null }; };
  const onWheel = e => { e.preventDefault(); const p = local(e); zoomAt(e.deltaY < 0 ? 1.15 : 1 / 1.15, p.x, p.y); };
  useEffect(() => { const el = box.current; el.addEventListener('wheel', onWheel, { passive: false }); return () => el.removeEventListener('wheel', onWheel); });

  return (
    <div className="panmap" ref={box} style={{ height }} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
      {view && <>
        <img src={src} alt={alt} draggable={false} style={{ width: MAP_SIZE.w * view.s, height: MAP_SIZE.h * view.s, transform: `translate(${view.x}px, ${view.y}px)` }} />
        {pins.map(p => (
          <button key={p.key} className={'marker' + (p.focus ? ' focus' : '')} style={{ left: p.x * view.s + view.x, top: p.y * view.s + view.y }}
            onClick={() => { if (!moved.current && p.onClick) p.onClick(); }}>
            {p.icon && <Icon n={p.icon} s={12} />}<span className="lbl">{p.label}</span>{p.count != null && <span className="n">{p.count}</span>}
          </button>
        ))}
      </>}
      <div className="map-ctrl" onPointerDown={e => e.stopPropagation()}>
        <button aria-label="Zoom in" onClick={() => zoomAt(1.3, vw / 2, height / 2)}><Icon n="plus" s={18} /></button>
        <button aria-label="Zoom out" onClick={() => zoomAt(1 / 1.3, vw / 2, height / 2)}>－</button>
        <button aria-label="Recenter" onClick={() => { const c = center || { x: MAP_SIZE.w / 2, y: MAP_SIZE.h / 2 }; setView(centerOn(c.x, c.y, zoom)); }}><Icon n="pin" s={16} /></button>
      </div>
    </div>
  );
}
