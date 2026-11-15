import React, { useRef, useEffect, useState, useCallback, useLayoutEffect } from 'react';
import lottie from 'lottie-web';
import { useEditor } from '../core/EditorContext';
import Icon from '../ui/Icon';
import IconButton from '../ui/IconButton';

export default function Preview() {
    const { generateLottie, state, keyframeManager } = useEditor();
    const containerRef = useRef(null);
    const animRef = useRef(null);
    const panelRef = useRef(null);
    const [visible, setVisible] = useState(true);
    const posRef = useRef(null);
    const [, forceRender] = useState(0);
    const [size, setSize] = useState({ w: 280, h: 220 });
    const isDraggingRef = useRef(false);

    useLayoutEffect(() => {
        if (!visible || posRef.current !== null) return;
        const panel = panelRef.current;
        if (!panel) return;
        const parent = panel.parentElement;
        if (!parent) return;
        posRef.current = {
            x: parent.clientWidth - size.w - 16,
            y: parent.clientHeight - size.h - 16,
        };
        forceRender(n => n + 1);
    }, [visible]);

    const refreshPreview = useCallback(() => {
        if (!containerRef.current) return;
        if (animRef.current) { animRef.current.pause(); animRef.current.destroy(); animRef.current = null; }
        try {
            const lottieData = generateLottie();
            if (!lottieData?.layers?.length) return;
            animRef.current = lottie.loadAnimation({
                container: containerRef.current,
                renderer: 'svg', loop: true, autoplay: true,
                animationData: lottieData,
            });
        } catch (e) {
            console.warn('Preview error:', e);
        }
    }, [generateLottie]);

    const [kfVersion, setKfVersion] = useState(0);
    useEffect(() => keyframeManager.subscribe(() => setKfVersion(n => n + 1)), [keyframeManager]);

    useEffect(() => {
        if (!visible) return;
        const t = setTimeout(refreshPreview, 300);
        return () => clearTimeout(t);
    }, [state.layers, state.canvasWidth, state.canvasHeight, kfVersion, visible, refreshPreview]);

    useEffect(() => () => { if (animRef.current) { animRef.current.pause(); animRef.current.destroy(); animRef.current = null; } }, []);

    const handleDragStart = useCallback((e) => {
        if (e.button !== 0) return;
        if (e.target.closest('button')) return;
        e.preventDefault();
        const startPos = posRef.current;
        if (!startPos) return;
        const startMouseX = e.clientX;
        const startMouseY = e.clientY;
        const startX = startPos.x;
        const startY = startPos.y;
        isDraggingRef.current = true;
        const onMove = (ev) => {
            if (!isDraggingRef.current) return;
            posRef.current = { x: startX + (ev.clientX - startMouseX), y: startY + (ev.clientY - startMouseY) };
            forceRender(n => n + 1);
        };
        const onUp = () => {
            isDraggingRef.current = false;
            document.removeEventListener('mousemove', onMove);
            document.removeEventListener('mouseup', onUp);
        };
        document.addEventListener('mousemove', onMove);
        document.addEventListener('mouseup', onUp);
    }, []);

    const handleResizeStart = useCallback((e) => {
        if (e.button !== 0) return;
        e.preventDefault(); e.stopPropagation();
        const startX = e.clientX;
        const startY = e.clientY;
        const startW = size.w;
        const startH = size.h;
        let resizing = true;
        const onMove = (ev) => {
            if (!resizing) return;
            setSize({ w: Math.max(180, startW + (ev.clientX - startX)), h: Math.max(140, startH + (ev.clientY - startY)) });
        };
        const onUp = () => {
            resizing = false;
            document.removeEventListener('mousemove', onMove);
            document.removeEventListener('mouseup', onUp);
        };
        document.addEventListener('mousemove', onMove);
        document.addEventListener('mouseup', onUp);
    }, [size]);

    if (!visible) {
        return (
            <IconButton
                icon="play"
                label="Show preview"
                variant="secondary"
                className="olo-preview-toggle"
                onClick={() => { posRef.current = null; setVisible(true); }}
            >
                Preview
            </IconButton>
        );
    }

    const pos = posRef.current;
    const style = {
        width: size.w, height: size.h,
        left: pos ? pos.x : 'auto',
        top: pos ? pos.y : 'auto',
        ...(pos ? {} : { bottom: 16, right: 16 }),
    };

    return (
        <div ref={panelRef} className="olo-preview-panel" style={style}>
            <div className="olo-preview-panel__header" onMouseDown={handleDragStart}>
                <span className="olo-preview-panel__title">
                    <Icon name="play" size={11} /> Preview
                </span>
                <div style={{ display: 'flex', gap: 2 }}>
                    <IconButton icon="refresh" label="Refresh" size="sm" onClick={refreshPreview} />
                    <IconButton icon="x" label="Close preview" size="sm" onClick={() => setVisible(false)} />
                </div>
            </div>
            <div ref={containerRef} className="olo-preview-panel__content" />
            <div onMouseDown={handleResizeStart} className="olo-preview-panel__resize" />
        </div>
    );
}
