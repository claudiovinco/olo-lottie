import { Rect, Ellipse, Circle, Line, IText, Path, Polygon } from 'fabric';
import { nextLayerId } from '../utils/layerId';

export async function duplicateLayers(canvas, layers, dispatch, offset = 16) {
    if (!canvas || layers.length === 0) return [];
    const newIds = [];
    for (const layer of layers) {
        const src = layer.fabricObject;
        if (!src) continue;
        const cloned = await new Promise((resolve) => {
            src.clone((c) => resolve(c));
        });
        const id = nextLayerId();
        cloned._oloLayerId = id;
        cloned._oloLayerType = src._oloLayerType || layer.type;
        cloned.left = (src.left || 0) + offset;
        cloned.top = (src.top || 0) + offset;
        cloned.set({ selectable: true, evented: true });
        canvas.add(cloned);
        dispatch({
            type: 'ADD_LAYER',
            payload: {
                id, name: `${layer.name} copy`, type: layer.type,
                visible: layer.visible, locked: false,
                color: layer.color, fabricObject: cloned,
                anchorX: layer.anchorX, anchorY: layer.anchorY,
                parentId: layer.parentId,
            },
        });
        newIds.push(id);
    }
    canvas.requestRenderAll();
    return newIds;
}
