import { call, delay, select, takeEvery } from 'redux-saga/effects';
import * as OSDRefModule from 'mirador/dist/es/src/plugins/OSDReferences';

// Mirador 3.x exposes this as a named or default export depending on the build.
const OSDReferences = OSDRefModule.OSDReferences || OSDRefModule.default;

// ---- Tuning -------------------------------------------------------------
const DEBUG = false;      // set to true to see logs and timings in the console
const PAD_X = 3;          // horizontal margin, in multiples of the hit width
const PAD_Y = 6;          // vertical margin, in multiples of the hit height
const MAX_ZOOM = null;    // e.g. 6 to never zoom in past 6x; null = no limit
const ANIMATE = true;     // false = jump instantly (snappiest)
const WAIT_TIMEOUT_MS = 4000;
const POLL_MS = 50;       // how often to check whether the pages are ready
const STABLE_TICKS = 2;   // bounds must be unchanged for this many checks
// --------------------------------------------------------------------------

const log = (...args) => { if (DEBUG) console.log('[zoom plugin]', ...args); };

const lastSelected = {};   // windowId -> last hit id handled
const lastZoomed = {};     // windowId -> { key, item } of the last zoom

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

// Cheap: only reads the selected id, no scanning of hit lists.
function getSelectedId(state, windowId) {
  const searches = state.searches?.[windowId];
  if (!searches) return null;
  for (const search of Object.values(searches)) {
    const id = search?.selectedContentSearchAnnotationIds?.[0];
    if (id) return id;
  }
  return null;
}

// Expensive: only called when the selected id actually changed.
function findHit(state, windowId, selectedId) {
  const searches = state.searches?.[windowId];
  if (!searches) return null;

  for (const search of Object.values(searches)) {
    // search.data is keyed by search URL: { [url]: { isFetching, json } }
    for (const entry of Object.values(search?.data || {})) {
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

function isRightToLeft(state, windowId) {
  const manifestId = state.windows?.[windowId]?.manifestId;
  const json = state.manifests?.[manifestId]?.json;
  const dir = json?.viewingDirection
    || json?.sequences?.[0]?.viewingDirection
    || '';
  return dir === 'right-to-left';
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

// World items sorted by their on-screen position (left to right).
// OSD's own item order depends on which info.json finished loading first.
function getItemsByPosition(viewer) {
  const count = viewer.world ? viewer.world.getItemCount() : 0;
  const items = [];
  for (let i = 0; i < count; i += 1) {
    items.push(viewer.world.getItemAt(i));
  }
  return items.sort((a, b) => a.getBounds(true).x - b.getBounds(true).x);
}

// Returns the item for the page at `pos` in the spread, or null unless the
// world holds exactly the expected pages (no stale items from the old spread).
function getItemAtPosition(viewer, pos, expectedCount, rtl) {
  const items = getItemsByPosition(viewer);
  if (items.length !== expectedCount) return null;
  const p = rtl ? items.length - 1 - pos : pos;
  return items[p] || null;
}

// Signature of the whole spread layout: changes while pages load / move.
function layoutKey(viewer) {
  return getItemsByPosition(viewer)
    .map((it) => {
      const b = it.getBounds(true);
      return `${b.x}|${b.y}|${b.width}|${b.height}`;
    })
    .join(';');
}

// Waits until every page of the spread is in the world and the layout has
// stopped changing.
function waitForItem(viewer, pos, expectedCount, rtl, timeout = WAIT_TIMEOUT_MS) {
  return new Promise((resolve) => {
    const start = Date.now();
    let lastKey = null;
    let stableTicks = 0;

    const check = () => {
      const item = getItemAtPosition(viewer, pos, expectedCount, rtl);

      if (item) {
        const key = layoutKey(viewer);
        stableTicks = key === lastKey ? stableTicks + 1 : 0;
        lastKey = key;
        if (stableTicks >= STABLE_TICKS && item.getBounds(true).width > 0) {
          return resolve(item);
        }
      } else {
        lastKey = null;
        stableTicks = 0;
      }

      if (Date.now() - start > timeout) return resolve(null);
      return setTimeout(check, POLL_MS);
    };
    check();
  });
}

// Mirador changes the canvas AFTER the hit is selected, so wait until the
// hit's canvas is actually among the visible canvases.
function* waitForCanvasVisible(windowId, hit, timeout = WAIT_TIMEOUT_MS) {
  const start = Date.now();
  while (true) {
    const state = yield select();
    const visible = state.windows?.[windowId]?.visibleCanvases || [];
    if (visible.includes(hit.canvasId)) return { state, visible };
    if (lastSelected[windowId] !== hit.id) return null; // newer hit selected
    if (Date.now() - start > timeout) return null;
    yield delay(POLL_MS);
  }
}

function* zoomToHit(windowId, hit) {
  const t0 = performance.now();
  log('selected hit', windowId, hit);

  const viewer = getViewer(windowId);
  if (!viewer) {
    log('no viewer found');
    return;
  }

  const ready = yield call(waitForCanvasVisible, windowId, hit);
  if (!ready) {
    log('canvas never became visible (or a newer hit was selected)', hit.canvasId);
    return;
  }
  const { state, visible } = ready;
  log('canvas visible after', Math.round(performance.now() - t0), 'ms', visible);

  const pos = visible.indexOf(hit.canvasId);
  const expectedCount = visible.length;
  const rtl = isRightToLeft(state, windowId);
  const spreadKey = `${visible.join('|')}|${rtl}`;

  // Fast path: same spread and same item as our last zoom, nothing to load.
  let item = getItemAtPosition(viewer, pos, expectedCount, rtl);
  const prev = lastZoomed[windowId];
  const fast = item && prev && prev.key === spreadKey && prev.item === item;

  if (!fast) {
    item = yield call(waitForItem, viewer, pos, expectedCount, rtl);
  }
  log(fast ? 'fast path' : 'waited', Math.round(performance.now() - t0), 'ms',
    'pos', pos, 'of', expectedCount, 'rtl', rtl);

  if (!item) {
    log('no world item');
    return;
  }

  // A newer hit was selected while we were waiting: drop this zoom.
  if (lastSelected[windowId] !== hit.id) {
    log('stale zoom dropped', hit.id);
    return;
  }

  // Hit xywh is in canvas units, same as Mirador's OSD world, so only the
  // page offset (non-zero for the right page in book view) is needed.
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

  log('page offset', ox, oy, 'hit', hit.x, hit.y, hit.w, hit.h,
    'target', rect.x, rect.y, rect.width, rect.height);

  viewer.viewport.fitBoundsWithConstraints(rect, !ANIMATE);
  viewer.viewport.applyConstraints(true);

  if (MAX_ZOOM && viewer.viewport.getZoom() > MAX_ZOOM) {
    viewer.viewport.zoomTo(MAX_ZOOM, null, !ANIMATE);
  }

  lastZoomed[windowId] = { key: spreadKey, item };
  log('total', Math.round(performance.now() - t0), 'ms');
}

function* handleAction() {
  try {
    const state = yield select();
    for (const windowId of Object.keys(state.windows || {})) {
      const selectedId = getSelectedId(state, windowId);

      if (!selectedId) {
        lastSelected[windowId] = null;
        continue;
      }
      // Cheap early-out on the vast majority of actions.
      if (lastSelected[windowId] === selectedId) continue;

      const hit = findHit(state, windowId, selectedId);
      if (!hit) continue; // search data not there yet, retry on a later action

      lastSelected[windowId] = selectedId;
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