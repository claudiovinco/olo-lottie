import { useEffect } from 'react';
import { PencilBrush } from 'fabric';

export default function useCanvasSync({ fabricCanvasRef, state, keyframeManager, isUserInteractingRef }) {
    // Canvas dimensions
    useEffect(() => {
        const canvas = fabricCanvasRef.current;
        if (!canvas) return;
        canvas.setDimensions({ width: state.canvasWidth, height: state.canvasHeight });
    }, [state.canvasWidth, state.canvasHeight]);

    // Tool / cursor / interaction mode
    useEffect(() => {
        const canvas = fabricCanvasRef.current;
        if (!canvas) return;

        const isSelect = state.activeTool === 'select';
        const isEyedropper = state.activeTool === 'eyedropper';
        canvas.selection = isSelect;
        canvas.isDrawingMode = state.activeTool === 'pencil';

        const cursors = {
            select: 'default', pan: 'grab', eyedropper: 'crosshair',
            zoom_in: 'zoom-in', zoom_out: 'zoom-out', eraser: 'not-allowed',
        };
        const hovers = {
            select: 'move', pan: 'grab', eyedropper: 'crosshair',
            zoom_in: 'zoom-in', zoom_out: 'zoom-out', eraser: 'pointer',
        };
        canvas.defaultCursor = cursors[state.activeTool] || 'crosshair';
        canvas.hoverCursor = hovers[state.activeTool] || 'crosshair';

        if (state.activeTool === 'pencil') {
            if (!canvas.freeDrawingBrush || !(canvas.freeDrawingBrush instanceof PencilBrush)) {
                canvas.freeDrawingBrush = new PencilBrush(canvas);
            }
            canvas.freeDrawingBrush.color = '#7c93ff';
            canvas.freeDrawingBrush.width = 3;
        }

        canvas.forEachObject(obj => {
            obj.selectable = isSelect;
            obj.evented = isSelect || isEyedropper || state.activeTool === 'eraser';
        });
        canvas.renderAll();
    }, [state.activeTool]);

    // Layer visibility/lock
    useEffect(() => {
        const canvas = fabricCanvasRef.current;
        if (!canvas) return;
        state.layers.forEach(layer => {
            if (layer.fabricObject) {
                layer.fabricObject.visible = layer.visible !== false;
                layer.fabricObject.selectable = !layer.locked && state.activeTool === 'select';
                layer.fabricObject.evented = !layer.locked && state.activeTool === 'select';
            }
        });
        canvas.renderAll();
    }, [state.layers, state.activeTool]);

    // Apply keyframes at currentFrame (skip while user interacts)
    useEffect(() => {
        const canvas = fabricCanvasRef.current;
        if (!canvas || isUserInteractingRef.current) return;

        state.layers.forEach(layer => {
            const obj = layer.fabricObject;
            if (!obj) return;
            const props = ['left', 'top', 'scaleX', 'scaleY', 'angle', 'opacity'];
            props.forEach(prop => {
                const val = keyframeManager.getValueAtFrame(layer.id, prop, state.currentFrame);
                if (val !== null) obj.set(prop, val);
            });
            const fillVal = keyframeManager.getValueAtFrame(layer.id, 'fill', state.currentFrame);
            if (fillVal !== null) obj.set('fill', fillVal);
            obj.setCoords();
        });
        canvas.renderAll();
    }, [state.currentFrame, state.layers]);
}
