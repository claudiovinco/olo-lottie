import { useEffect } from 'react';

function isEditableTarget(target) {
    if (!target) return false;
    const tag = target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
    if (target.isContentEditable) return true;
    return false;
}

const TOOL_KEYS = {
    v: 'select', r: 'rect', e: 'ellipse', s: 'star',
    p: 'pen', n: 'pencil', t: 'text', h: 'pan',
    l: 'line', a: 'arrow', i: 'eyedropper', x: 'eraser',
};

export default function useKeyboardShortcuts({
    dispatch, keyframeManager, fabricCanvasRef, state,
    onSave, onUndo, onRedo, onPalette, onExport,
    onDuplicate, onGroup, onAlign,
}) {
    useEffect(() => {
        function handleKeyDown(e) {
            if (isEditableTarget(e.target)) return;
            const ctrl = e.ctrlKey || e.metaKey;
            const shift = e.shiftKey;
            const key = e.key.toLowerCase();

            if (ctrl) {
                switch (key) {
                    case 'z': e.preventDefault(); shift ? onRedo?.() : onUndo?.(); return;
                    case 'y': e.preventDefault(); onRedo?.(); return;
                    case 's': e.preventDefault(); onSave?.(); return;
                    case 'd': e.preventDefault(); onDuplicate?.(); return;
                    case 'g': e.preventDefault(); onGroup?.(!shift); return;
                    case 'k': e.preventDefault(); onPalette?.(); return;
                    case 'e': e.preventDefault(); onExport?.(); return;
                    case 'a': {
                        e.preventDefault();
                        const allIds = (state?.layers || []).map(l => l.id);
                        dispatch({ type: 'SELECT_LAYERS', payload: allIds });
                        return;
                    }
                    default: break;
                }
                return;
            }

            switch (e.key) {
                case 'Delete':
                case 'Backspace': {
                    const ids = state?.selectedLayerIds || [];
                    if (ids.length === 0) return;
                    const canvas = fabricCanvasRef?.current;
                    ids.forEach(layerId => {
                        const layer = state.layers?.find(l => l.id === layerId);
                        if (canvas && layer?.fabricObject) {
                            canvas.remove(layer.fabricObject);
                        }
                        keyframeManager?.removeAllKeyframes?.(layerId);
                    });
                    canvas?.requestRenderAll();
                    dispatch({ type: 'REMOVE_LAYERS', payload: ids });
                    return;
                }
                case 'Escape':
                    dispatch({ type: 'CLEAR_SELECTION' });
                    fabricCanvasRef?.current?.discardActiveObject();
                    fabricCanvasRef?.current?.requestRenderAll();
                    return;
                case '+':
                case '=': dispatch({ type: 'ZOOM_IN' }); return;
                case '-': dispatch({ type: 'ZOOM_OUT' }); return;
                case ' ': e.preventDefault(); dispatch({ type: 'TOGGLE_PLAYBACK' }); return;
                case '[': dispatch({ type: 'PREV_FRAME' }); return;
                case ']': dispatch({ type: 'NEXT_FRAME' }); return;
                default: break;
            }

            if (TOOL_KEYS[key]) {
                dispatch({ type: 'SET_TOOL', payload: TOOL_KEYS[key] });
            }
        }

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [dispatch, keyframeManager, fabricCanvasRef, onSave, onUndo, onRedo, onPalette, onExport, onDuplicate, onGroup, onAlign, state]);
}
