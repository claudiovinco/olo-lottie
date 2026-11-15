import React, { useRef, useEffect } from 'react';
import { useEditor } from '../core/EditorContext';
import useFabricCanvas from '../hooks/useFabricCanvas';
import useCanvasSync from '../hooks/useCanvasSync';
import useSvgImport from '../hooks/useSvgImport';
import useLayerLoader from '../hooks/useLayerLoader';
import useBones from '../hooks/useBones';
import AlignToolbar from './AlignToolbar';
import Icon from '../ui/Icon';

export default function CanvasEditor() {
    const { state, dispatch, fabricCanvasRef, keyframeManager, bus } = useEditor();
    const canvasElRef = useRef(null);
    const isDrawingRef = useRef(false);
    const drawStartRef = useRef(null);
    const tempShapeRef = useRef(null);
    const penPointsRef = useRef([]);
    const penLinesRef = useRef([]);
    const penPreviewLineRef = useRef(null);
    const isPanningRef = useRef(false);
    const panStartRef = useRef(null);
    const isUserInteractingRef = useRef(false);
    const currentFrameRef = useRef(0);
    const layersRef = useRef(state.layers);
    const showBonesRef = useRef(state.showBones);
    const selectedLayerIdsRef = useRef(state.selectedLayerIds);
    const bonesCanvasRef = useRef(null);
    const bonesDrawRef = useRef(null);
    const activeToolRef = useRef(state.activeTool);
    const zoomRef = useRef(state.zoom);
    const autoKeyframeRef = useRef(state.autoKeyframe);
    const showGridRef = useRef(state.showGrid);
    const gridSizeRef = useRef(state.gridSize);
    const showOnionSkinRef = useRef(state.showOnionSkin);
    const onionFrameRef = useRef({ frame: state.currentFrame, fps: state.fps, duration: state.duration });
    const snapToGridRef = useRef(state.snapToGrid);
    const snapToObjectsRef = useRef(state.snapToObjects);
    const snapGuidesRef = useRef([]);

    useEffect(() => { currentFrameRef.current = state.currentFrame; }, [state.currentFrame]);
    useEffect(() => { activeToolRef.current = state.activeTool; }, [state.activeTool]);
    useEffect(() => { zoomRef.current = state.zoom; }, [state.zoom]);
    useEffect(() => { layersRef.current = state.layers; }, [state.layers]);
    useEffect(() => { showBonesRef.current = state.showBones; }, [state.showBones]);
    useEffect(() => { selectedLayerIdsRef.current = state.selectedLayerIds; }, [state.selectedLayerIds]);
    useEffect(() => { autoKeyframeRef.current = state.autoKeyframe; }, [state.autoKeyframe]);
    useEffect(() => { showGridRef.current = state.showGrid; }, [state.showGrid]);
    useEffect(() => { gridSizeRef.current = state.gridSize; }, [state.gridSize]);
    useEffect(() => { showOnionSkinRef.current = state.showOnionSkin; }, [state.showOnionSkin]);
    useEffect(() => { snapToGridRef.current = state.snapToGrid; }, [state.snapToGrid]);
    useEffect(() => { snapToObjectsRef.current = state.snapToObjects; }, [state.snapToObjects]);
    useEffect(() => {
        onionFrameRef.current = { frame: state.currentFrame, fps: state.fps, duration: state.duration };
    }, [state.currentFrame, state.fps, state.duration]);

    useFabricCanvas({
        canvasElRef, fabricCanvasRef, dispatch, keyframeManager, bus,
        bonesCanvasRef, bonesDrawRef, state,
        isDrawingRef, drawStartRef, tempShapeRef,
        penPointsRef, penLinesRef, penPreviewLineRef,
        isPanningRef, panStartRef, isUserInteractingRef,
        currentFrameRef, autoKeyframeRef,
        layersRef, showBonesRef, selectedLayerIdsRef,
        activeToolRef, zoomRef,
        showGridRef, gridSizeRef, showOnionSkinRef, onionFrameRef,
        snapToGridRef, snapToObjectsRef, snapGuidesRef,
    });

    useCanvasSync({ fabricCanvasRef, state, keyframeManager, isUserInteractingRef });
    useSvgImport({ fabricCanvasRef, dispatch, bus });
    useLayerLoader({ fabricCanvasRef, dispatch, bus });
    useBones({ bonesCanvasRef, bonesDrawRef, state });

    return (
        <div className="olo-canvas-area">
            <div className="olo-canvas-rulers">
                <span className="olo-canvas-rulers__group">
                    <Icon name="maximize" size={11} />
                    <span>{state.canvasWidth} × {state.canvasHeight}</span>
                </span>
                <span style={{ flex: 1 }} />
                <AlignToolbar />
            </div>
            <div className="olo-canvas-container">
                <div className="olo-canvas-wrapper">
                    <canvas ref={canvasElRef} />
                </div>
            </div>
            <canvas ref={bonesCanvasRef} className="olo-bones-overlay" />
        </div>
    );
}
