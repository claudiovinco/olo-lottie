import { useEffect, useState } from 'react';
import { Canvas as FabricCanvas } from 'fabric';

export default function useFabricInit({ canvasElRef, fabricCanvasRef, width, height, onReady }) {
    const [ready, setReady] = useState(false);

    useEffect(() => {
        if (!canvasElRef.current) return;

        const canvas = new FabricCanvas(canvasElRef.current, {
            width,
            height,
            backgroundColor: '#ffffff',
            selection: true,
            preserveObjectStacking: true,
            stopContextMenu: true,
            fireRightClick: true,
            uniformScaling: false,
        });

        fabricCanvasRef.current = canvas;
        setReady(true);
        onReady?.(canvas);

        return () => {
            canvas.dispose();
            fabricCanvasRef.current = null;
            setReady(false);
        };
    }, []);

    return ready;
}
