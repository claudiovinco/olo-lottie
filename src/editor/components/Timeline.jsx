import React, { useRef, useEffect, useCallback, useSyncExternalStore } from 'react';
import { useEditor } from '../core/EditorContext';
import Icon from '../ui/Icon';
import IconButton from '../ui/IconButton';

const TRACK_HEIGHT = 26;
const RULER_HEIGHT = 24;
const FRAME_WIDTH_MIN = 3;
const FRAME_WIDTH_MAX = 30;

const ANIMATABLE = ['left', 'top', 'scaleX', 'scaleY', 'angle', 'opacity', 'fill'];
const LABELS = {
    left: 'Position X', top: 'Position Y',
    scaleX: 'Scale X', scaleY: 'Scale Y',
    angle: 'Rotation', opacity: 'Opacity', fill: 'Fill',
};

export default function Timeline() {
    const { state, dispatch, keyframeManager } = useEditor();
    const tracksRef = useRef(null);
    const rafRef = useRef(null);
    const currentFrameRef = useRef(state.currentFrame);

    const totalFrames = Math.round(state.fps * state.duration);
    const totalRef = useRef(totalFrames);
    const [zoom, setZoom] = React.useState(8); // pixels per frame
    const timelineWidth = totalFrames * zoom;

    useEffect(() => { currentFrameRef.current = state.currentFrame; }, [state.currentFrame]);
    useEffect(() => { totalRef.current = totalFrames; }, [totalFrames]);

    const kfVersion = useSyncExternalStore(
        useCallback(cb => keyframeManager.subscribe(cb), [keyframeManager]),
        useCallback(() => keyframeManager.getSnapshotVersion(), [keyframeManager])
    );

    useEffect(() => {
        if (!state.isPlaying) {
            if (rafRef.current) { cancelAnimationFrame(rafRef.current); rafRef.current = null; }
            return;
        }
        let lastTime = performance.now();
        const frameDuration = 1000 / state.fps;
        const tick = (now) => {
            const delta = now - lastTime;
            if (delta >= frameDuration) {
                lastTime = now - (delta % frameDuration);
                const next = currentFrameRef.current + 1;
                if (next > totalRef.current) {
                    if (state.playbackLoop) {
                        dispatch({ type: 'SET_FRAME', payload: 0 });
                    } else {
                        dispatch({ type: 'SET_PLAYING', payload: false });
                        return;
                    }
                } else {
                    dispatch({ type: 'SET_FRAME', payload: next });
                }
            }
            rafRef.current = requestAnimationFrame(tick);
        };
        rafRef.current = requestAnimationFrame(tick);
        return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
    }, [state.isPlaying, state.fps, state.playbackLoop, dispatch]);

    const handleRulerClick = useCallback((e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const frame = Math.round(x / zoom);
        dispatch({ type: 'SET_FRAME', payload: Math.max(0, Math.min(frame, totalFrames)) });
    }, [zoom, totalFrames, dispatch]);

    const handleTrackClick = useCallback((e, layerId, property) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const frame = Math.round(x / zoom);
        if (keyframeManager.hasKeyframeAt(layerId, property, frame)) {
            keyframeManager.removeKeyframe(layerId, property, frame);
        } else {
            const layer = state.layers.find(l => l.id === layerId);
            if (!layer?.fabricObject) return;
            const obj = layer.fabricObject;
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
            keyframeManager.addKeyframe(layerId, property, frame, value);
        }
        dispatch({ type: 'SET_FRAME', payload: frame });
    }, [keyframeManager, state.layers, zoom, dispatch]);

    const formatTime = useCallback((frame) => {
        const seconds = frame / state.fps;
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        const frames = frame % state.fps;
        return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}:${String(frames).padStart(2, '0')}`;
    }, [state.fps]);

    return (
        <div className="olo-timeline">
            <div className="olo-timeline__transport">
                <IconButton icon="skip-back" label="Go to start" onClick={() => dispatch({ type: 'SET_FRAME', payload: 0 })} />
                <IconButton icon="step-back" label="Previous frame ([)" onClick={() => dispatch({ type: 'PREV_FRAME' })} />
                <IconButton
                    icon={state.isPlaying ? 'pause' : 'play'}
                    label={state.isPlaying ? 'Pause (Space)' : 'Play (Space)'}
                    onClick={() => dispatch({ type: 'TOGGLE_PLAYBACK' })}
                    variant={state.isPlaying ? 'secondary' : 'primary'}
                />
                <IconButton icon="step-forward" label="Next frame (])" onClick={() => dispatch({ type: 'NEXT_FRAME' })} />
                <IconButton icon="skip-forward" label="Go to end" onClick={() => dispatch({ type: 'SET_FRAME', payload: totalFrames })} />

                <IconButton
                    icon="refresh"
                    label={state.playbackLoop ? 'Disable loop' : 'Enable loop'}
                    active={state.playbackLoop}
                    onClick={() => dispatch({ type: 'TOGGLE_LOOP' })}
                />

                <div className="olo-timeline__transport-spacer" />

                <IconButton
                    icon="diamond"
                    label={state.autoKeyframe ? 'Auto-keyframe ON' : 'Auto-keyframe OFF'}
                    active={state.autoKeyframe}
                    onClick={() => dispatch({ type: 'TOGGLE_AUTO_KEYFRAME' })}
                >
                    {state.autoKeyframe ? 'Rec ON' : 'Rec'}
                </IconButton>

                <span className="olo-timeline__time">
                    {formatTime(state.currentFrame)}
                    <span className="olo-timeline__time-frame">/ {formatTime(totalFrames)}</span>
                </span>

                <div className="olo-timeline__zoom">
                    <IconButton icon="magnify-minus" label="Zoom out timeline" size="sm" onClick={() => setZoom(z => Math.max(FRAME_WIDTH_MIN, z - 2))} />
                    <IconButton icon="magnify-plus" label="Zoom in timeline" size="sm" onClick={() => setZoom(z => Math.min(FRAME_WIDTH_MAX, z + 2))} />
                </div>
            </div>

            <div className="olo-timeline__content">
                <div className="olo-timeline__labels">
                    <div style={{ height: RULER_HEIGHT, borderBottom: '1px solid var(--olo-border-1)' }} />
                    {state.layers.map(layer => (
                        <React.Fragment key={layer.id}>
                            <div
                                className={`olo-timeline__label ${state.selectedLayerIds.includes(layer.id) ? 'olo-timeline__label--selected' : ''}`}
                                onClick={() => dispatch({ type: 'SELECT_LAYER', payload: layer.id })}
                            >
                                <span className="olo-timeline__label-dot" style={{ background: layer.color || '#7c93ff' }} />
                                <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{layer.name}</span>
                            </div>
                            {state.selectedLayerIds.includes(layer.id) && ANIMATABLE.map(prop => {
                                const kfs = keyframeManager.getKeyframes(layer.id, prop);
                                if (kfs.length === 0) return null;
                                return (
                                    <div key={prop} className="olo-timeline__label olo-timeline__label--sub">
                                        {LABELS[prop]}
                                    </div>
                                );
                            })}
                        </React.Fragment>
                    ))}
                </div>

                <div className="olo-timeline__tracks" ref={tracksRef}>
                    <div className="olo-timeline__ruler" style={{ width: Math.max(timelineWidth, 200) }} onClick={handleRulerClick}>
                        <RulerCanvas width={Math.max(timelineWidth, 200)} height={RULER_HEIGHT} fps={state.fps} totalFrames={totalFrames} zoom={zoom} />
                    </div>

                    {state.layers.map(layer => (
                        <React.Fragment key={layer.id}>
                            <div
                                className="olo-timeline__track"
                                style={{ width: Math.max(timelineWidth, 200) }}
                                onDoubleClick={(e) => handleTrackClick(e, layer.id, 'left')}
                            >
                                {ANIMATABLE.map(prop =>
                                    keyframeManager.getKeyframes(layer.id, prop).map(kf => (
                                        <div
                                            key={`${prop}-${kf.frame}`}
                                            className={`olo-keyframe ${state.currentFrame === kf.frame ? 'olo-keyframe--current' : ''}`}
                                            style={{ left: kf.frame * zoom }}
                                            title={`${LABELS[prop]} @ ${kf.frame}`}
                                        />
                                    ))
                                )}
                            </div>
                            {state.selectedLayerIds.includes(layer.id) && ANIMATABLE.map(prop => {
                                const kfs = keyframeManager.getKeyframes(layer.id, prop);
                                if (kfs.length === 0) return null;
                                return (
                                    <div
                                        key={prop}
                                        className="olo-timeline__track olo-timeline__track--sub"
                                        style={{ width: Math.max(timelineWidth, 200) }}
                                        onDoubleClick={(e) => handleTrackClick(e, layer.id, prop)}
                                    >
                                        {kfs.map(kf => (
                                            <div
                                                key={kf.frame}
                                                className={`olo-keyframe ${state.currentFrame === kf.frame ? 'olo-keyframe--current' : ''}`}
                                                style={{ left: kf.frame * zoom }}
                                                title={`${kf.value} @ ${kf.frame}`}
                                            />
                                        ))}
                                    </div>
                                );
                            })}
                        </React.Fragment>
                    ))}

                    <div className="olo-timeline__playhead" style={{ left: state.currentFrame * zoom }} />
                </div>
            </div>
        </div>
    );
}

const RulerCanvas = React.memo(function RulerCanvas({ width, height, fps, totalFrames, zoom }) {
    const ref = useRef(null);
    useEffect(() => {
        const c = ref.current;
        if (!c) return;
        const ctx = c.getContext('2d');
        const dpr = window.devicePixelRatio || 1;
        c.width = width * dpr;
        c.height = height * dpr;
        c.style.width = `${width}px`;
        c.style.height = `${height}px`;
        ctx.scale(dpr, dpr);
        ctx.clearRect(0, 0, width, height);
        ctx.font = '10px system-ui, sans-serif';

        const labelEvery = zoom >= 12 ? 1 : zoom >= 6 ? 2 : zoom >= 4 ? 4 : 8; // seconds
        for (let i = 0; i <= totalFrames; i++) {
            const x = i * zoom;
            if (i % fps === 0) {
                const seconds = i / fps;
                if (seconds % labelEvery === 0) {
                    ctx.fillStyle = 'rgba(180, 180, 200, 0.8)';
                    ctx.fillText(`${seconds}s`, x + 3, 11);
                }
                ctx.fillStyle = 'rgba(180, 180, 200, 0.5)';
                ctx.fillRect(x, height - 8, 1, 8);
            } else if (i % Math.max(1, Math.floor(fps / 2)) === 0) {
                ctx.fillStyle = 'rgba(120, 120, 140, 0.4)';
                ctx.fillRect(x, height - 5, 1, 5);
            }
        }
    }, [width, height, fps, totalFrames, zoom]);

    return <canvas ref={ref} />;
});
