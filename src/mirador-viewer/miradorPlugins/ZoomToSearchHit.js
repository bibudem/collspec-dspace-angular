import { call, select, takeEvery } from 'redux-saga/effects';
import * as OSDRefModule from 'mirador/dist/es/src/plugins/OSDReferences';

// Mirador 3.x exposes this as a named or default export depending on the build.
const OSDReferences = OSDRefModule.OSDReferences || OSDRefModule.default;

// ---- Tuning -------------------------------------------------------------
const DEBUG = false;      // set to true to see logs in the console
const PAD_X = 3;          // horizontal margin, in multiples of the hit width
const PAD_Y = 6;          // vertical margin, in multiples of the hit height
const MAX_ZOOM = null;    // e.g. 6 to never zoom in past 6x; null = no limit
const ANIMATE = true;     // false = jump instantly
const WAIT_TIMEOUT_MS = 4000;
const STABLE_TICKS = 3;   // bounds must be unchanged for this many 100 ms checks
// --------------------------------------------------------------------------

const log = (...args) => { if (DEBUG) console.log('[zoom plugin]', ...args); };

const lastSelected = {};

// Handles "canvas#xywh=x,y,w,h" as a string, an object, or an array.
function parseTarget(on) {
  const t = Array.isArray(on) ? on[0] : on;
  const str = typeof t === 'string'
    ? t
    : `${t?.source?.id || t?.source || ''}#${t?.selector?.value || ''}`;
  const m = /xywh=([\d.]+),([\d.]+),([\d.]+),([\d.]+)/.exec(str);
  if (!m) return null;
  return {
    canvasId: str.split('#')[0],
    x: Number(m[1]),
    y: Number(m[2]),
    w: Number(m[3]),
    h: Number(m[4]),
  };
}

function findSelectedHit(state, windowId) {
  const searches = state.searches?.[windowId];
  if (!searches) return null;

  for (const search of Object.values(searches)) {
    const selectedId = search?.selectedContentSearchAnnotationIds?.[0];
    if (!selectedId) continue;

    // search.data is keyed by search URL: { [url]: { isFetching, json } }
    for (const entry of Object.values(search.data || {})) {
      const list = entry?.json?.resources || entry?.json?.items || [];
      const hit = list.find((r) => (r['@id'] || r.id) === selectedId);
      if (hit) {
        const target = parseTarget(hit.on || hit.target);
        if (target) return { id: selectedId, ...target };
      }
    }
  }
  return null;
}

function getViewer(windowId) {
  try {
    const ref = OSDReferences && typeof OSDReferences.get === 'function'
      ? OSDReferences.get(windowId)
      : null;
    return ref?.current || null;
  } catch (e) {
    console.error('[zoom plugin] OSDReferences lookup failed', e);
    return null;
  }
}

// Waits until the world item at `index` exists AND its bounds have stopped
// changing (i.e. the new page's info.json has loaded and Mirador has laid it out).
function waitForItem(viewer, index, expectedCount, timeout = WAIT_TIMEOUT_MS) {
  return new Promise((resolve) => {
    const start = Date.now();
    let lastKey = null;
    let stableTicks = 0;

    const check = () => {
      const count = viewer.world ? viewer.world.getItemCount() : 0;
      const item = count > index ? viewer.world.getItemAt(index) : null;

      if (item && count >= expectedCount) {
        const b = item.getBounds(true);
        const key = `${item.source?.['@id'] || item.source?.id || ''}|${b.x}|${b.y}|${b.width}|${b.height}`;
        stableTicks = key === lastKey ? stableTicks + 1 : 0;
        lastKey = key;
        if (stableTicks >= STABLE_TICKS && b.width > 0) return resolve(item);
      }

      if (Date.now() - start > timeout) return resolve(item || null);
      return setTimeout(check, 100);
    };
    check();
  });
}

function* zoomToHit(windowId, hit) {
  log('selected hit', windowId, hit);

  const viewer = getViewer(windowId);
  if (!viewer) {
    log('no viewer found');
    return;
  }

  // Which page of the visible canvases holds the hit? (matters in book view)
  const state = yield select();
  const visible = state.windows?.[windowId]?.visibleCanvases || [];
  const found = visible.indexOf(hit.canvasId);
  const index = found >= 0 ? found : 0;
  const expectedCount = Math.max(visible.length, 1);

  const item = yield call(waitForItem, viewer, index, expectedCount);
  if (!item) {
    log('no world item');
    return;
  }

  // Mirador lays pages out in canvas units, and the hit xywh is also in
  // canvas units, so only the page offset (non-zero for the 2nd page in
  // book view) is needed.
  const bounds = item.getBounds(true);
  const ox = bounds.x;
  const oy = bounds.y;

  // Clone a real OpenSeadragon Rect and overwrite its values.
  const rect = viewer.viewport.getBounds(true).clone();
  rect.x = ox + hit.x - hit.w * PAD_X;
  rect.y = oy + hit.y - hit.h * PAD_Y;
  rect.width = hit.w * (1 + 2 * PAD_X);
  rect.height = hit.h * (1 + 2 * PAD_Y);
  rect.degrees = 0;

  log('page offset', ox, oy, 'target rect', rect);

  viewer.viewport.fitBoundsWithConstraints(rect, !ANIMATE);
  viewer.viewport.applyConstraints(true);

  if (MAX_ZOOM && viewer.viewport.getZoom() > MAX_ZOOM) {
    viewer.viewport.zoomTo(MAX_ZOOM, null, !ANIMATE);
  }
}

function* handleAction() {
  try {
    const state = yield select();
    for (const windowId of Object.keys(state.windows || {})) {
      const hit = findSelectedHit(state, windowId);

      if (!hit) {
        lastSelected[windowId] = null;
        continue;
      }
      if (lastSelected[windowId] === hit.id) continue;

      lastSelected[windowId] = hit.id;
      yield call(zoomToHit, windowId, hit);
    }
  } catch (e) {
    console.error('[zoom plugin]', e);
  }
}

function* watchSelectedSearchHits() {
  yield takeEvery('*', handleAction);
}

export default {
  saga: watchSelectedSearchHits,
};