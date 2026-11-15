/**
 * History — snapshot-based undo/redo for editor state.
 *
 * Snapshot shape:
 * {
 *   layers: serialized layers (without fabricObject reference),
 *   keyframes: keyframeManager.toJSON(),
 *   selectedLayerId, currentFrame, canvasWidth, canvasHeight, fps, duration, title
 * }
 */

const MAX = 80;

export function createHistory() {
    return { past: [], future: [], current: null };
}

export function pushSnapshot(history, snapshot) {
    if (history.current != null) {
        history.past.push(history.current);
        if (history.past.length > MAX) history.past.shift();
    }
    history.current = snapshot;
    history.future = [];
}

export function undoHistory(history) {
    if (history.past.length === 0) return null;
    const prev = history.past.pop();
    if (history.current != null) history.future.push(history.current);
    history.current = prev;
    return prev;
}

export function redoHistory(history) {
    if (history.future.length === 0) return null;
    const next = history.future.pop();
    if (history.current != null) history.past.push(history.current);
    history.current = next;
    return next;
}

export function canUndoHistory(history) {
    return history.past.length > 0;
}

export function canRedoHistory(history) {
    return history.future.length > 0;
}
