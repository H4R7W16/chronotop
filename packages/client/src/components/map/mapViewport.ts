import type { Map as Atlas } from 'maplibre-gl';

interface ViewportHandlers {
  onLayoutSettled: () => void;
  onContextLost: () => void;
  onRecovered: () => void;
  onStalled: () => void;
}

// Give the browser time to restore a lost WebGL context before replacing it.
const RECOVERY_MS = 2000;

/** Owns resizing for a MapLibre map created with trackResize: false. */
export function watchMapViewport(map: Atlas, handlers: ViewportHandlers) {
  const container = map.getContainer();
  let width = container.clientWidth;
  let height = container.clientHeight;
  let ratio = map.getPixelRatio();
  let hidden = false;
  let lost = false;
  let recovering = false;
  let layoutTimer = 0;
  let recoveryTimer = 0;

  function visible() {
    return !document.hidden && container.isConnected && container.clientWidth > 0 && container.clientHeight > 0;
  }

  function cancelRecovery() {
    window.clearTimeout(recoveryTimer);
    recoveryTimer = 0;
  }

  function awaitFrame() {
    if (recoveryTimer) return;
    recoveryTimer = window.setTimeout(() => {
      recoveryTimer = 0;
      if (visible()) handlers.onStalled();
    }, RECOVERY_MS);
  }

  function painted() {
    if (lost) return;
    if (recoveryTimer) cancelRecovery();
    if (recovering) {
      recovering = false;
      handlers.onRecovered();
    }
  }

  function sync() {
    // At 0×0 MapLibre would resize the drawing buffer to a fictitious 400×300.
    if (!visible()) {
      hidden = true;
      window.clearTimeout(layoutTimer);
      cancelRecovery();
      return;
    }
    const resume = hidden;
    hidden = false;
    if (lost) {
      awaitFrame();
      return;
    }
    const changed = width !== container.clientWidth || height !== container.clientHeight || ratio !== map.getPixelRatio();
    if (!changed && !resume) return;
    width = container.clientWidth;
    height = container.clientHeight;
    ratio = map.getPixelRatio();
    awaitFrame();
    // Updating width/height clears WebGL. Paint in the same frame, then fit
    // the selection once the user has stopped dragging the timeline.
    if (changed) map.resize().redraw();
    else map.triggerRepaint();
    window.clearTimeout(layoutTimer);
    layoutTimer = window.setTimeout(handlers.onLayoutSettled, 120);
  }

  function onLost() {
    lost = recovering = true;
    window.clearTimeout(layoutTimer);
    handlers.onContextLost();
    sync();
  }

  function onRestored() {
    // MapLibre restores the style and resizes its own canvas first.
    lost = false;
    width = map.getCanvas().clientWidth;
    height = map.getCanvas().clientHeight;
    ratio = map.getPixelRatio();
    resume();
  }

  function resume() {
    hidden = true;
    sync();
  }

  const observer = new ResizeObserver(sync);
  observer.observe(container);
  window.addEventListener('resize', sync);
  window.addEventListener('pageshow', resume);
  document.addEventListener('visibilitychange', sync);
  map.on('webglcontextlost', onLost);
  map.on('webglcontextrestored', onRestored);
  map.on('render', painted);

  return () => {
    observer.disconnect();
    window.removeEventListener('resize', sync);
    window.removeEventListener('pageshow', resume);
    document.removeEventListener('visibilitychange', sync);
    map.off('webglcontextlost', onLost);
    map.off('webglcontextrestored', onRestored);
    map.off('render', painted);
    window.clearTimeout(layoutTimer);
    cancelRecovery();
  };
}
