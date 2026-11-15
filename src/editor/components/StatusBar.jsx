import React, { useState, useEffect } from 'react';
import { useEditor } from '../core/EditorContext';
import Icon from '../ui/Icon';

export default function StatusBar() {
    const { state, dispatch, fabricCanvasRef } = useEditor();
    const [cursor, setCursor] = useState({ x: 0, y: 0 });

    useEffect(() => {
        const canvas = fabricCanvasRef.current;
        if (!canvas) return;
        const handler = (e) => {
            const p = canvas.getScenePoint?.(e.e) || { x: 0, y: 0 };
            setCursor({ x: Math.round(p.x), y: Math.round(p.y) });
        };
        canvas.on('mouse:move', handler);
        return () => { try { canvas.off('mouse:move', handler); } catch {} };
    }, [fabricCanvasRef.current]);

    const totalFrames = Math.round(state.fps * state.duration);
    const zoomPct = Math.round((state.zoom || 1) * 100);

    return (
        <footer className="olo-statusbar" role="status">
            <span className="olo-statusbar__item">
                <Icon name="layers" size={11} />
                {state.layers.length} layer{state.layers.length === 1 ? '' : 's'}
            </span>
            <span className="olo-statusbar__sep" />
            <span className="olo-statusbar__item">
                <Icon name="box-select" size={11} />
                {state.selectedLayerIds.length} selected
            </span>
            <span className="olo-statusbar__sep" />
            <span className="olo-statusbar__item">
                <Icon name="crosshair" size={11} />
                {cursor.x}, {cursor.y}
            </span>
            <span className="olo-statusbar__sep" />
            <span className="olo-statusbar__item">
                <Icon name="film" size={11} />
                Frame {state.currentFrame} / {totalFrames}
            </span>

            <span className="olo-statusbar__spacer" />

            <button className="olo-statusbar__btn" onClick={() => dispatch({ type: 'TOGGLE_GRID' })} title="Toggle grid">
                <Icon name="grid" size={11} />
                Grid {state.showGrid ? 'on' : 'off'}
            </button>
            <button className="olo-statusbar__btn" onClick={() => dispatch({ type: 'TOGGLE_SNAP_OBJECTS' })} title="Toggle snap">
                <Icon name="magnet" size={11} />
                Snap {state.snapToObjects ? 'on' : 'off'}
            </button>

            <span className="olo-statusbar__sep" />

            <button className="olo-statusbar__btn" onClick={() => dispatch({ type: 'ZOOM_OUT' })} title="Zoom out">
                <Icon name="magnify-minus" size={11} />
            </button>
            <span className="olo-statusbar__item" style={{ minWidth: 44, justifyContent: 'center' }}>{zoomPct}%</span>
            <button className="olo-statusbar__btn" onClick={() => dispatch({ type: 'ZOOM_IN' })} title="Zoom in">
                <Icon name="magnify-plus" size={11} />
            </button>
            <button className="olo-statusbar__btn" onClick={() => dispatch({ type: 'SET_ZOOM', payload: 1 })} title="Reset zoom">
                <Icon name="maximize" size={11} />
                1:1
            </button>
        </footer>
    );
}
