import React, { useState, useEffect, useCallback } from 'react';
import { useEditor, isDescendant, useSelectedLayer } from '../core/EditorContext';
import Icon from '../ui/Icon';
import NumberInput from '../ui/NumberInput';
import IconButton from '../ui/IconButton';
import CanvasSizePresets from './CanvasSizePresets';

const ORIGIN_POINTS = [
    { label: 'TL', ax: 0, ay: 0 }, { label: 'TC', ax: 0.5, ay: 0 }, { label: 'TR', ax: 1, ay: 0 },
    { label: 'ML', ax: 0, ay: 0.5 }, { label: 'CC', ax: 0.5, ay: 0.5 }, { label: 'MR', ax: 1, ay: 0.5 },
    { label: 'BL', ax: 0, ay: 1 }, { label: 'BC', ax: 0.5, ay: 1 }, { label: 'BR', ax: 1, ay: 1 },
];

const OriginGrid = React.memo(function OriginGrid({ anchorX, anchorY, objWidth, objHeight, onSelect }) {
    const isActive = (p) => Math.abs((anchorX || 0) - p.ax * objWidth) < 2 && Math.abs((anchorY || 0) - p.ay * objHeight) < 2;
    return (
        <div className="olo-origin-grid">
            {ORIGIN_POINTS.map(p => (
                <button
                    key={p.label}
                    onClick={() => onSelect(Math.round(p.ax * objWidth), Math.round(p.ay * objHeight))}
                    title={p.label}
                    className={`olo-origin-grid__btn ${isActive(p) ? 'olo-origin-grid__btn--active' : ''}`}
                >
                    <span className="olo-origin-grid__dot" />
                </button>
            ))}
        </div>
    );
});

const KfBtn = React.memo(function KfBtn({ layerId, property, currentFrame, keyframeManager, addKeyframeForProp }) {
    const hasKf = keyframeManager.hasKeyframeAt(layerId, property, currentFrame);
    return (
        <button
            className={`olo-keyframe-btn ${hasKf ? 'olo-keyframe-btn--active' : ''}`}
            onClick={() => hasKf ? keyframeManager.removeKeyframe(layerId, property, currentFrame) : addKeyframeForProp(property)}
            title={hasKf ? 'Remove keyframe' : 'Add keyframe'}
        />
    );
});

function getPropsFromObj(obj) {
    return {
        left: Math.round(obj.left || 0),
        top: Math.round(obj.top || 0),
        width: Math.round((obj.width || 0) * (obj.scaleX || 1)),
        height: Math.round((obj.height || 0) * (obj.scaleY || 1)),
        scaleXPct: Math.round((obj.scaleX || 1) * 100),
        scaleYPct: Math.round((obj.scaleY || 1) * 100),
        rawWidth: obj.width || 0,
        rawHeight: obj.height || 0,
        angle: Math.round(obj.angle || 0),
        opacity: Math.round((obj.opacity ?? 1) * 100),
        fill: typeof obj.fill === 'string' ? obj.fill : '#000000',
        stroke: typeof obj.stroke === 'string' ? obj.stroke : '',
        strokeWidth: obj.strokeWidth || 0,
        rx: obj.rx || 0,
    };
}

function Section({ title, defaultOpen = true, children, action }) {
    const [open, setOpen] = useState(defaultOpen);
    return (
        <div className="olo-props__section">
            <div className="olo-props__section-title">
                <span style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4 }} onClick={() => setOpen(o => !o)}>
                    <Icon name={open ? 'chevron-down' : 'chevron-right'} size={10} />
                    {title}
                </span>
                {action}
            </div>
            {open && children}
        </div>
    );
}

export default function PropertyPanel() {
    const { state, dispatch, fabricCanvasRef, keyframeManager, bus } = useEditor();
    const [props, setProps] = useState({});
    const [lockScale, setLockScale] = useState(true);
    const selectedLayer = useSelectedLayer();

    useEffect(() => {
        const off = bus.on('eyedropper', ({ color }) => {
            if (!selectedLayer?.fabricObject) return;
            const obj = selectedLayer.fabricObject;
            obj.set('fill', color);
            obj.setCoords();
            fabricCanvasRef.current?.renderAll();
            setProps(p => ({ ...p, fill: color }));
            dispatch({ type: 'UPDATE_LAYER', payload: { id: selectedLayer.id, fabricObject: obj } });
            dispatch({ type: 'SET_TOOL', payload: 'select' });
        });
        return off;
    }, [selectedLayer, dispatch, fabricCanvasRef, bus]);

    useEffect(() => {
        if (!selectedLayer?.fabricObject) { setProps({}); return; }
        setProps(getPropsFromObj(selectedLayer.fabricObject));
    }, [selectedLayer, state.currentFrame]);

    const updateProp = useCallback((key, value) => {
        const canvas = fabricCanvasRef.current;
        if (!canvas || !selectedLayer?.fabricObject) return;
        const obj = selectedLayer.fabricObject;
        if (key === 'width') {
            const newScaleX = obj.width ? value / obj.width : 1;
            obj.set('scaleX', newScaleX);
            if (lockScale) obj.set('scaleY', newScaleX);
        } else if (key === 'height') {
            const newScaleY = obj.height ? value / obj.height : 1;
            obj.set('scaleY', newScaleY);
            if (lockScale) obj.set('scaleX', newScaleY);
        } else if (key === 'scaleXPct') {
            obj.set('scaleX', value / 100);
            if (lockScale) obj.set('scaleY', value / 100);
        } else if (key === 'scaleYPct') {
            obj.set('scaleY', value / 100);
            if (lockScale) obj.set('scaleX', value / 100);
        } else if (key === 'opacity') {
            obj.set('opacity', value / 100);
        } else if (key === 'rx') {
            obj.set('rx', value);
            obj.set('ry', value);
        } else {
            obj.set(key, value);
        }
        obj.setCoords();
        canvas.renderAll();
        setProps(getPropsFromObj(obj));
        dispatch({ type: 'UPDATE_LAYER', payload: { id: selectedLayer.id, fabricObject: obj } });
    }, [selectedLayer, lockScale, fabricCanvasRef, dispatch]);

    const addKeyframeForProp = useCallback((property) => {
        if (!selectedLayer?.fabricObject) return;
        const obj = selectedLayer.fabricObject;
        let value;
        switch (property) {
            case 'left': value = obj.left; break;
            case 'top': value = obj.top; break;
            case 'scaleX': value = obj.scaleX; break;
            case 'scaleY': value = obj.scaleY; break;
            case 'angle': value = obj.angle; break;
            case 'opacity': value = obj.opacity; break;
            case 'fill': value = obj.fill; break;
            default: return;
        }
        keyframeManager.addKeyframe(selectedLayer.id, property, state.currentFrame, value);
    }, [selectedLayer, keyframeManager, state.currentFrame]);

    if (!selectedLayer) {
        return (
            <div className="olo-panel__body">
                <div className="olo-empty">
                    <div className="olo-empty__icon"><Icon name="sliders" size={28} /></div>
                    Seleziona un layer per modificarne le proprietà.
                </div>

                <Section title="Document" action={
                    <CanvasSizePresets onSelect={(w, h) => dispatch({ type: 'SET_CANVAS_SIZE', payload: { width: w, height: h } })} />
                }>
                    <div className="olo-props__row-2col">
                        <NumberInput label="W" value={state.canvasWidth} onChange={(v) => dispatch({ type: 'SET_CANVAS_SIZE', payload: { width: v, height: state.canvasHeight } })} min={1} max={10000} />
                        <NumberInput label="H" value={state.canvasHeight} onChange={(v) => dispatch({ type: 'SET_CANVAS_SIZE', payload: { width: state.canvasWidth, height: v } })} min={1} max={10000} />
                    </div>
                    <div className="olo-props__row-2col">
                        <NumberInput label="FPS" value={state.fps} onChange={(v) => { dispatch({ type: 'SET_FPS', payload: v }); keyframeManager.setFps(v); }} min={1} max={120} />
                        <NumberInput label="DUR" value={state.duration} onChange={(v) => { dispatch({ type: 'SET_DURATION', payload: v }); keyframeManager.setDuration(v); }} min={0.1} max={300} step={0.5} precision={1} suffix="s" />
                    </div>
                </Section>
            </div>
        );
    }

    const objW = props.width || 100;
    const objH = props.height || 100;
    const kfBtnProps = { layerId: selectedLayer.id, currentFrame: state.currentFrame, keyframeManager, addKeyframeForProp };

    return (
        <div className="olo-panel__body">
            <Section title="Transform">
                <div className="olo-props__row-2col">
                    <NumberInput label="X" value={props.left} onChange={(v) => updateProp('left', v)} />
                    <NumberInput label="Y" value={props.top} onChange={(v) => updateProp('top', v)} />
                </div>
                <div className="olo-props__row" style={{ marginTop: 4 }}>
                    <KfBtn property="left" {...kfBtnProps} />
                    <span style={{ flex: 1, fontSize: 10, color: 'var(--olo-text-3)' }}>position</span>
                    <KfBtn property="top" {...kfBtnProps} />
                </div>

                <div className="olo-props__row" style={{ marginTop: 8 }}>
                    <NumberInput label="W" value={props.scaleXPct} onChange={(v) => updateProp('scaleXPct', v)} suffix="%" style={{ flex: 1 }} />
                    <button onClick={() => setLockScale(!lockScale)} title={lockScale ? 'Unlock proportions' : 'Lock proportions'} className={`olo-lock-btn ${lockScale ? 'olo-lock-btn--active' : ''}`}>
                        <Icon name={lockScale ? 'link' : 'unlink'} size={12} />
                    </button>
                    <NumberInput label="H" value={props.scaleYPct} onChange={(v) => updateProp('scaleYPct', v)} suffix="%" style={{ flex: 1 }} />
                </div>
                <div className="olo-props__row" style={{ marginTop: 4 }}>
                    <KfBtn property="scaleX" {...kfBtnProps} />
                    <span style={{ flex: 1, fontSize: 10, color: 'var(--olo-text-3)' }}>scale</span>
                    <KfBtn property="scaleY" {...kfBtnProps} />
                </div>

                <div className="olo-props__row-2col" style={{ marginTop: 8 }}>
                    <NumberInput label="R" value={props.angle} onChange={(v) => updateProp('angle', v)} suffix="°" />
                    <NumberInput label="OP" value={props.opacity} onChange={(v) => updateProp('opacity', v)} min={0} max={100} suffix="%" />
                </div>
                <div className="olo-props__row" style={{ marginTop: 4 }}>
                    <KfBtn property="angle" {...kfBtnProps} />
                    <span style={{ flex: 1, fontSize: 10, color: 'var(--olo-text-3)' }}>rotation/opacity</span>
                    <KfBtn property="opacity" {...kfBtnProps} />
                </div>
            </Section>

            <Section title="Anchor / Origin">
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <OriginGrid
                        anchorX={selectedLayer.anchorX || 0}
                        anchorY={selectedLayer.anchorY || 0}
                        objWidth={objW}
                        objHeight={objH}
                        onSelect={(ax, ay) => dispatch({ type: 'SET_ANCHOR', payload: { id: selectedLayer.id, anchorX: ax, anchorY: ay } })}
                    />
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
                        <NumberInput label="X" value={selectedLayer.anchorX || 0} onChange={(v) => dispatch({ type: 'SET_ANCHOR', payload: { id: selectedLayer.id, anchorX: v, anchorY: selectedLayer.anchorY || 0 } })} />
                        <NumberInput label="Y" value={selectedLayer.anchorY || 0} onChange={(v) => dispatch({ type: 'SET_ANCHOR', payload: { id: selectedLayer.id, anchorX: selectedLayer.anchorX || 0, anchorY: v } })} />
                    </div>
                </div>
            </Section>

            <Section title="Hierarchy">
                <div className="olo-props__row">
                    <span style={{ fontSize: 10, color: 'var(--olo-text-3)', width: 40 }}>Parent</span>
                    <select
                        value={selectedLayer.parentId || ''}
                        onChange={(e) => dispatch({ type: 'SET_PARENT', payload: { childId: selectedLayer.id, parentId: e.target.value || null } })}
                        className="olo-select"
                    >
                        <option value="">None</option>
                        {state.layers
                            .filter(l => l.id !== selectedLayer.id && !isDescendant(state.layers, l.id, selectedLayer.id))
                            .map(l => <option key={l.id} value={l.id}>{l.name}</option>)
                        }
                    </select>
                </div>
            </Section>

            <Section title="Appearance">
                <div className="olo-props__row">
                    <span style={{ fontSize: 10, color: 'var(--olo-text-3)', width: 32 }}>Fill</span>
                    <span className="olo-color-swatch">
                        <span className="olo-color-swatch__preview" style={{ background: props.fill || '#000' }} />
                        <input type="color" value={props.fill || '#000000'} onChange={(e) => updateProp('fill', e.target.value)} />
                    </span>
                    <NumberInput style={{ flex: 1 }} value={parseInt((props.fill || '#000').replace('#', ''), 16) || 0} onChange={() => {}} />
                    <KfBtn property="fill" {...kfBtnProps} />
                </div>
                <div className="olo-props__row">
                    <span style={{ fontSize: 10, color: 'var(--olo-text-3)', width: 32 }}>Stroke</span>
                    <span className="olo-color-swatch">
                        <span className="olo-color-swatch__preview" style={{ background: props.stroke || 'transparent' }} />
                        <input type="color" value={props.stroke || '#000000'} onChange={(e) => updateProp('stroke', e.target.value)} />
                    </span>
                    <NumberInput value={props.strokeWidth} onChange={(v) => updateProp('strokeWidth', v)} min={0} max={50} style={{ flex: 1 }} />
                </div>
                {selectedLayer.type === 'rect' && (
                    <div className="olo-props__row">
                        <span style={{ fontSize: 10, color: 'var(--olo-text-3)', width: 40 }}>Radius</span>
                        <NumberInput value={props.rx} onChange={(v) => updateProp('rx', v)} min={0} max={200} style={{ flex: 1 }} />
                    </div>
                )}
            </Section>
        </div>
    );
}
