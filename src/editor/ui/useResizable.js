import { useCallback, useEffect, useRef } from 'react';

export default function useResizable({ size, setSize, min = 100, max = 600, axis = 'x', invert = false }) {
    const dragging = useRef(false);
    const startSize = useRef(size);
    const startPos = useRef(0);

    const onPointerDown = useCallback((e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        dragging.current = true;
        startSize.current = size;
        startPos.current = axis === 'x' ? e.clientX : e.clientY;
        document.body.style.cursor = axis === 'x' ? 'col-resize' : 'row-resize';
        document.body.style.userSelect = 'none';
    }, [size, axis]);

    useEffect(() => {
        if (!setSize) return;
        const onMove = (e) => {
            if (!dragging.current) return;
            const cur = axis === 'x' ? e.clientX : e.clientY;
            const delta = (cur - startPos.current) * (invert ? -1 : 1);
            const next = Math.max(min, Math.min(max, startSize.current + delta));
            setSize(next);
        };
        const onUp = () => {
            if (!dragging.current) return;
            dragging.current = false;
            document.body.style.cursor = '';
            document.body.style.userSelect = '';
        };
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
        return () => {
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('pointerup', onUp);
        };
    }, [axis, invert, min, max, setSize]);

    return { onPointerDown };
}
