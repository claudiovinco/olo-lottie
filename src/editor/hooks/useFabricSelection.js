import { useEffect } from 'react';

/**
 * Selection sync + auto-keyframe on modification.
 * Supports multi-selection via Fabric's ActiveSelection.
 */
export default function useFabricSelection({
    fabricCanvasRef,
    dispatch,
    keyframeManager,
    currentFrameRef,
    autoKeyframeRef,
    isUserInteractingRef,
    ready,
}) {
    useEffect(() => {
        if (!ready) return;
        const canvas = fabricCanvasRef.current;
        if (!canvas) return;

        function extractIds(e) {
            const sel = e.selected || (canvas.getActiveObject() ? [canvas.getActiveObject()] : []);
            const ids = [];
            sel.forEach(o => {
                if (o._oloLayerId) ids.push(o._oloLayerId);
                if (o._objects) o._objects.forEach(sub => { if (sub._oloLayerId) ids.push(sub._oloLayerId); });
            });
            return ids;
        }

        const onSelectionCreated = (e) => {
            const ids = extractIds(e);
            dispatch({ type: 'SELECT_LAYERS', payload: ids });
        };
        const onSelectionUpdated = (e) => {
            const ids = extractIds(e);
            dispatch({ type: 'SELECT_LAYERS', payload: ids });
        };
        const onSelectionCleared = () => {
            dispatch({ type: 'CLEAR_SELECTION' });
        };

        const onModified = (e) => {
            const obj = e.target;
            if (!obj) return;
            isUserInteractingRef.current = false;

            const targets = obj._objects ? obj._objects : [obj];
            targets.forEach(t => {
                if (!t._oloLayerId) return;
                const layerId = t._oloLayerId;
                const propsToCheck = [
                    { prop: 'left', val: t.left },
                    { prop: 'top', val: t.top },
                    { prop: 'scaleX', val: t.scaleX },
                    { prop: 'scaleY', val: t.scaleY },
                    { prop: 'angle', val: t.angle },
                    { prop: 'opacity', val: t.opacity },
                ];

                propsToCheck.forEach(({ prop, val }) => {
                    const existing = keyframeManager.getKeyframes(layerId, prop);
                    if (autoKeyframeRef.current || existing.length > 0) {
                        keyframeManager.addKeyframe(layerId, prop, currentFrameRef.current, val);
                    }
                });

                dispatch({ type: 'UPDATE_LAYER', payload: { id: layerId, fabricObject: t } });
            });
        };

        canvas.on('selection:created', onSelectionCreated);
        canvas.on('selection:updated', onSelectionUpdated);
        canvas.on('selection:cleared', onSelectionCleared);
        canvas.on('object:modified', onModified);

        return () => {
            canvas.off('selection:created', onSelectionCreated);
            canvas.off('selection:updated', onSelectionUpdated);
            canvas.off('selection:cleared', onSelectionCleared);
            canvas.off('object:modified', onModified);
        };
    }, [ready]);
}
