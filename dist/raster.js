// Street layer for browsers without WebGL. The surrounding UI owns attribution.
window.rasterMap = function rasterMap(container, center, zoom, onMove, onEnd, onPick) {
  'use strict';
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  const rad = Math.PI / 180;
  // Normalized Web Mercator coordinates. World size at zoom 0 is 256 CSS pixels.
  const xy = p => ({
    x: (p.lon + 180) / 360,
    y: (1 - Math.asinh(Math.tan(p.lat * rad)) / Math.PI) / 2
  });
  const ll = p => ({
    lon: 360 * p.x - 180,
    lat: Math.atan(Math.sinh(Math.PI * (1 - 2 * p.y))) / rad
  });
  const northwest = xy({ lat: 33.889, lon: -118.259 });
  const southeast = xy({ lat: 33.705, lon: -118.055 });
  const limit = p => ({
    x: clamp(p.x, northwest.x, southeast.x),
    y: clamp(p.y, northwest.y, southeast.y)
  });
  let c = limit(xy(center)), z = clamp(zoom, 10.5, 19), w = 0, h = 0;
  let frame, pendingEnd = false, dead = false, wheelTimer, tapTimer;
  const surface = document.createElement('div');
  surface.style.cssText = 'position:absolute;inset:0;overflow:hidden;background:#e5eee4;touch-action:none;user-select:none;cursor:grab';
  surface.tabIndex = 0;
  surface.setAttribute('role', 'region');
  surface.setAttribute('aria-label', 'Street map. Use arrow keys to move and plus or minus to zoom.');
  const warning = document.createElement('span');
  warning.style.cssText = 'position:absolute;bottom:26%;left:50%;transform:translateX(-50%);white-space:nowrap;background:#fffdf4;padding:6px 10px;border-radius:8px;font-size:14px;pointer-events:none';
  warning.textContent = 'Street tiles unavailable';
  warning.setAttribute('role', 'status');
  warning.hidden = true;
  surface.append(warning);
  container.prepend(surface);
  function measure() {
    w = surface.clientWidth;
    h = surface.clientHeight;
  }
  measure();
  function project(point) {
    const p = xy(point), size = 256 * 2 ** z;
    return { x: w / 2 + (p.x - c.x) * size, y: h / 2 + (p.y - c.y) * size };
  }
  function unproject(p) {
    const size = 256 * 2 ** z;
    return { x: c.x + (p.x - w / 2) / size, y: c.y + (p.y - h / 2) / size };
  }

  const tiles = new Map();
  function updateWarning() {
    warning.hidden = !Array.from(tiles.values()).some(img => img.failed);
  }
  function tile(key) {
    const img = new Image();
    img.alt = '';
    img.draggable = false;
    img.referrerPolicy = 'strict-origin-when-cross-origin';
    img.style.cssText = 'position:absolute;pointer-events:none;max-width:none';
    img.onerror = () => {
      img.failed = true;
      img.hidden = true;
      updateWarning();
    };
    tiles.set(key, img);
    surface.insertBefore(img, warning);
    img.src = 'https://tile.openstreetmap.org/' + key + '.png';
    return img;
  }
  function removeTile(key, img) {
    img.onerror = null;
    img.remove();
    tiles.delete(key);
  }
  let level = Math.round(z);
  function draw() {
    frame = null;
    const done = pendingEnd;
    pendingEnd = false;
    // During pinch or wheel bursts, scale already-visible tiles. Request only
    // the final zoom level, and only tiles intersecting the visible viewport.
    const next = Math.round(z), changingZoom = !done && next !== level;
    if (done) level = next;
    const n = 2 ** level, side = 256 * 2 ** (z - level);
    const left = c.x * n - w / (2 * side), top = c.y * n - h / (2 * side);
    const right = left + w / side, bottom = top + h / side;
    if (w && h && !changingZoom) {
      for (let y = Math.floor(top); y < bottom; y++) {
        for (let x = Math.floor(left); x < right; x++) {
          const key = level + '/' + x + '/' + y;
          if (!tiles.has(key)) tile(key);
        }
      }
    }
    for (const [key, img] of tiles) {
      const [layer, x, y] = key.split('/').map(Number);
      if (layer !== level || x + 1 <= left || y + 1 <= top || x >= right || y >= bottom) {
        removeTile(key, img);
        continue;
      }
      const px = Math.round((x - left) * side), py = Math.round((y - top) * side);
      img.style.left = px + 'px';
      img.style.top = py + 'px';
      img.width = Math.round((x + 1 - left) * side) - px;
      img.height = Math.round((y + 1 - top) * side) - py;
    }
    updateWarning();
    onMove();
    if (done && !dead) onEnd();
  }
  function schedule(done = false) {
    if (dead) return;
    pendingEnd = done;
    if (frame == null) frame = requestAnimationFrame(draw);
  }
  function go(point, newZoom = z) {
    c = limit(xy(point));
    z = clamp(newZoom, 10.5, 19);
    schedule(true);
  }
  function shift(from, to, delta, done = false) {
    const anchor = unproject(from);
    z = clamp(z + delta, 10.5, 19);
    const after = unproject(to);
    c = limit({ x: c.x + anchor.x - after.x, y: c.y + anchor.y - after.y });
    schedule(done);
  }
  const pointers = new Map();
  let start, last, moved = false, lastTap;
  function point(e) {
    const r = surface.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  function gesture() {
    const [a, b] = pointers.values();
    if (!b) return a;
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, span: Math.max(1, distance(a, b)) };
  }
  function cancelTap() {
    clearTimeout(tapTimer);
    lastTap = null;
  }
  function tap(p) {
    if(container.parentElement.classList.contains('picking')){
      cancelTap();onPick(ll(unproject(p)));return;
    }
    if (lastTap && distance(p, lastTap) < 24) {
      cancelTap();
      shift(p, p, 1, true);
      return;
    }
    cancelTap();
    lastTap = p;
    const location = ll(unproject(p));
    tapTimer = setTimeout(() => { lastTap = null; onPick(location); }, 285);
  }
  surface.onpointerdown = e => {
    if (e.button !== 0) return;
    surface.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, point(e));
    last = gesture();
    moved = pointers.size > 1;
    if (moved) cancelTap();
    else start = last;
    surface.style.cursor = 'grabbing';
  };
  surface.onpointermove = e => {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, point(e));
    const g = gesture();
    if (!moved && distance(start, g) < 5) return;
    moved = true;
    cancelTap();
    shift(last, g, last.span && g.span ? Math.log2(g.span / last.span) : 0);
    last = g;
  };
  function release(e) {
    if (!pointers.delete(e.pointerId)) return;
    if (pointers.size) { last = gesture(); return; }
    surface.style.cursor = 'grab';
    if (moved) schedule(true);
    else if (e.type === 'pointerup') tap(point(e));
  }
  surface.onpointerup = surface.onpointercancel = surface.onlostpointercapture = release;
  surface.addEventListener('wheel', e => {
    e.preventDefault();
    cancelTap();
    const p = point(e), delta = e.deltaY * (e.deltaMode ? 16 : 1);
    shift(p, p, clamp(-delta / (e.ctrlKey ? 60 : 240), -1, 1));
    clearTimeout(wheelTimer);
    wheelTimer = setTimeout(() => schedule(true), 120);
  }, { passive: false });
  surface.onkeydown = e => {
    const keys = { ArrowUp: [0, 80], ArrowDown: [0, -80], ArrowLeft: [80, 0], ArrowRight: [-80, 0], '+': [0, 0, 1], '=': [0, 0, 1], '-': [0, 0, -1] };
    if (!Object.hasOwn(keys, e.key) || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    const [dx, dy, dz = 0] = keys[e.key];
    shift({ x: w / 2, y: h / 2 }, { x: w / 2 + dx, y: h / 2 + dy }, dz, true);
  };
  const observer = new ResizeObserver(() => { measure(); schedule(true); });
  observer.observe(surface);
  schedule(true);
  return {
    project, center: () => ll(c), zoom: () => z, go,
    destroy() {
      dead = true;
      observer.disconnect();
      cancelAnimationFrame(frame);
      clearTimeout(wheelTimer);
      cancelTap();
      for (const [key, img] of tiles) removeTile(key, img);
      surface.remove();
    }
  };
};
