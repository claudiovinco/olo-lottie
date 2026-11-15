import useFabricInit from './useFabricInit';
import useFabricDrawingTools from './useFabricDrawingTools';
import useFabricBonesOverlay from './useFabricBonesOverlay';
import useFabricFK from './useFabricFK';
import useFabricSelection from './useFabricSelection';
import useFabricSnap from './useFabricSnap';

export default function useFabricCanvas({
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
}) {
    const ready = useFabricInit({
        canvasElRef, fabricCanvasRef,
        width: state.canvasWidth, height: state.canvasHeight,
    });

    useFabricDrawingTools({
        fabricCanvasRef, activeToolRef, zoomRef, dispatch, bus,
        isDrawingRef, drawStartRef, tempShapeRef,
        penPointsRef, penLinesRef, penPreviewLineRef,
        isPanningRef, panStartRef, ready,
    });

    useFabricBonesOverlay({
        fabricCanvasRef, bonesCanvasRef, bonesDrawRef,
        layersRef, showBonesRef, selectedLayerIdsRef,
        showGridRef, gridSizeRef, showOnionSkinRef, onionFrameRef,
        keyframeManager, snapGuidesRef, dispatch, ready,
    });

    useFabricFK({ fabricCanvasRef, layersRef, isUserInteractingRef, ready });

    useFabricSelection({
        fabricCanvasRef, dispatch, keyframeManager,
        currentFrameRef, autoKeyframeRef, isUserInteractingRef, ready,
    });

    useFabricSnap({
        fabricCanvasRef, snapToGridRef, snapToObjectsRef, gridSizeRef,
        layersRef, snapGuidesRef, ready,
    });
}
