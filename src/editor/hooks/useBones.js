import { useEffect } from 'react';

export default function useBones({ bonesCanvasRef, bonesDrawRef, state }) {
    useEffect(() => {
        if (bonesDrawRef.current) bonesDrawRef.current();
    }, [
        state.layers,
        state.showBones,
        state.selectedLayerIds,
        state.currentFrame,
        state.showGrid,
        state.gridSize,
        state.showOnionSkin,
    ]);

    useEffect(() => {
        if (bonesCanvasRef.current) {
            const parent = bonesCanvasRef.current.parentElement;
            if (parent) {
                const rect = parent.getBoundingClientRect();
                bonesCanvasRef.current.width = rect.width;
                bonesCanvasRef.current.height = rect.height;
            }
            if (bonesDrawRef.current) bonesDrawRef.current();
        }
    }, [state.canvasWidth, state.canvasHeight, state.zoom]);
}
