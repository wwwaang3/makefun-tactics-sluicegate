/**
 * Pointer tile picking, deterministic undo snapshot stack, and tactical keyboard hotkeys.
 */

import { cloneStateSnapshot } from './gameStateStore.js';
import { screenToTile } from './isometricDioramaRenderer.js';

export function pushUndoSnapshot(undoStack, state) {
  undoStack.push(cloneStateSnapshot(state));
  if (undoStack.length > 24) undoStack.shift();
}

export function executeUndoAction(undoStack) {
  if (undoStack.length === 0) return null;
  return undoStack.pop();
}

export function bindBoardPointerEvents(canvas, getContext, handlers) {
  const resolvePointer = (clientX, clientY) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const px = (clientX - rect.left) * scaleX;
    const py = (clientY - rect.top) * scaleY;
    const { state, layout } = getContext();
    if (!state || !layout) return null;
    return screenToTile(state, layout, px, py);
  };

  canvas.addEventListener('mousemove', (ev) => {
    const tile = resolvePointer(ev.clientX, ev.clientY);
    handlers.onHoverTile(tile);
  });

  canvas.addEventListener('mouseleave', () => {
    handlers.onHoverTile(null);
  });

  canvas.addEventListener('click', (ev) => {
    const tile = resolvePointer(ev.clientX, ev.clientY);
    if (tile) handlers.onClickTile(tile.x, tile.y);
  });

  window.addEventListener('keydown', (ev) => {
    if (ev.target && ['INPUT', 'TEXTAREA'].includes(ev.target.tagName)) return;
    const key = ev.key.toLowerCase();
    if (key === '1' || key === '2' || key === '3' || key === '4') {
      handlers.onAbilityKey(Number(key) - 1);
    } else if (key === 'tab') {
      ev.preventDefault();
      handlers.onCycleHero();
    } else if (key === 'z') {
      handlers.onUndo();
    } else if (key === 'e') {
      handlers.onEndTurn();
    } else if (key === 'h') {
      handlers.onToggleThreat();
    } else if (key === 'c') {
      handlers.onToggleCampaign();
    } else if (key === 'r') {
      handlers.onReset();
    } else if (key === 'm') {
      handlers.onToggleAudio();
    } else if (key === 'escape') {
      handlers.onEscape();
    }
  });
}
