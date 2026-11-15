import React, { createContext, useContext, useReducer, useRef, useCallback, useMemo, useEffect } from 'react';
import { KeyframeManager } from './KeyframeManager';
import { LottieGenerator } from './LottieGenerator';
import { createHistory, pushSnapshot, undoHistory, redoHistory, canUndoHistory, canRedoHistory } from './history';
import { EditorBus } from './EditorBus';
import { serializeLayers } from '../utils/serialization';

const EditorContext = createContext(null);

const initialState = {
    title: 'Untitled Animation',
    canvasWidth: 800,
    canvasHeight: 600,
    fps: 30,
    duration: 3,
    layers: [],
    selectedLayerIds: [],
    activeTool: 'select',
    currentFrame: 0,
    isPlaying: false,
    playbackLoop: true,
    zoom: 1,
    showBones: true,
    showGrid: false,
    showOnionSkin: false,
    snapToGrid: false,
    snapToObjects: true,
    gridSize: 20,
    autoKeyframe: false,
    historyTick: 0, // bump to trigger memo refresh
};

export function isDescendant(layers, layerId, potentialAncestorId) {
    const layerMap = new Map(layers.map(l => [l.id, l]));
    let current = layerId;
    while (current) {
        const layer = layerMap.get(current);
        if (!layer || !layer.parentId) return false;
        if (layer.parentId === potentialAncestorId) return true;
        current = layer.parentId;
    }
    return false;
}

function editorReducer(state, action) {
    switch (action.type) {
        case 'SET_TITLE':
            return { ...state, title: action.payload };
        case 'SET_CANVAS_SIZE':
            return { ...state, canvasWidth: action.payload.width, canvasHeight: action.payload.height };
        case 'SET_FPS':
            return { ...state, fps: action.payload };
        case 'SET_DURATION':
            return { ...state, duration: action.payload };
        case 'ADD_LAYER': {
            const newLayer = { parentId: null, anchorX: 0, anchorY: 0, visible: true, locked: false, ...action.payload };
            return { ...state, layers: [...state.layers, newLayer], selectedLayerIds: [newLayer.id] };
        }
        case 'REMOVE_LAYER': {
            const removedId = action.payload;
            return {
                ...state,
                layers: state.layers
                    .filter(l => l.id !== removedId)
                    .map(l => l.parentId === removedId ? { ...l, parentId: null } : l),
                selectedLayerIds: state.selectedLayerIds.filter(id => id !== removedId),
            };
        }
        case 'REMOVE_LAYERS': {
            const ids = new Set(action.payload);
            return {
                ...state,
                layers: state.layers
                    .filter(l => !ids.has(l.id))
                    .map(l => ids.has(l.parentId) ? { ...l, parentId: null } : l),
                selectedLayerIds: state.selectedLayerIds.filter(id => !ids.has(id)),
            };
        }
        case 'UPDATE_LAYER':
            return { ...state, layers: state.layers.map(l => l.id === action.payload.id ? { ...l, ...action.payload } : l) };
        case 'SELECT_LAYER': {
            const id = action.payload;
            return { ...state, selectedLayerIds: id ? [id] : [] };
        }
        case 'SELECT_LAYERS':
            return { ...state, selectedLayerIds: action.payload || [] };
        case 'ADD_TO_SELECTION': {
            const id = action.payload;
            if (state.selectedLayerIds.includes(id)) return state;
            return { ...state, selectedLayerIds: [...state.selectedLayerIds, id] };
        }
        case 'TOGGLE_IN_SELECTION': {
            const id = action.payload;
            const has = state.selectedLayerIds.includes(id);
            return { ...state, selectedLayerIds: has ? state.selectedLayerIds.filter(x => x !== id) : [...state.selectedLayerIds, id] };
        }
        case 'CLEAR_SELECTION':
            return { ...state, selectedLayerIds: [] };
        case 'REORDER_LAYERS':
            return { ...state, layers: action.payload };
        case 'SET_TOOL':
            return { ...state, activeTool: action.payload };
        case 'SET_FRAME':
            return { ...state, currentFrame: action.payload };
        case 'PREV_FRAME':
            return { ...state, currentFrame: Math.max(0, state.currentFrame - 1) };
        case 'NEXT_FRAME': {
            const total = Math.round(state.fps * state.duration);
            return { ...state, currentFrame: Math.min(total, state.currentFrame + 1) };
        }
        case 'TOGGLE_PLAYBACK':
            return { ...state, isPlaying: !state.isPlaying };
        case 'SET_PLAYING':
            return { ...state, isPlaying: action.payload };
        case 'TOGGLE_LOOP':
            return { ...state, playbackLoop: !state.playbackLoop };
        case 'SET_ZOOM':
            return { ...state, zoom: action.payload };
        case 'ZOOM_IN':
            return { ...state, zoom: Math.min(10, state.zoom * 1.25) };
        case 'ZOOM_OUT':
            return { ...state, zoom: Math.max(0.1, state.zoom / 1.25) };
        case 'TOGGLE_LAYER_VISIBILITY':
            return { ...state, layers: state.layers.map(l => l.id === action.payload ? { ...l, visible: l.visible === false ? true : false } : l) };
        case 'TOGGLE_LAYER_LOCK':
            return { ...state, layers: state.layers.map(l => l.id === action.payload ? { ...l, locked: !l.locked } : l) };
        case 'SET_PARENT': {
            const { childId, parentId } = action.payload;
            let cur = parentId;
            while (cur) {
                if (cur === childId) return state;
                const p = state.layers.find(l => l.id === cur);
                cur = p?.parentId || null;
            }
            return { ...state, layers: state.layers.map(l => l.id === childId ? { ...l, parentId: parentId || null } : l) };
        }
        case 'SET_ANCHOR':
            return { ...state, layers: state.layers.map(l => l.id === action.payload.id ? { ...l, anchorX: action.payload.anchorX, anchorY: action.payload.anchorY } : l) };
        case 'TOGGLE_BONES':
            return { ...state, showBones: !state.showBones };
        case 'TOGGLE_GRID':
            return { ...state, showGrid: !state.showGrid };
        case 'TOGGLE_ONION_SKIN':
            return { ...state, showOnionSkin: !state.showOnionSkin };
        case 'TOGGLE_SNAP_GRID':
            return { ...state, snapToGrid: !state.snapToGrid };
        case 'TOGGLE_SNAP_OBJECTS':
            return { ...state, snapToObjects: !state.snapToObjects };
        case 'SET_GRID_SIZE':
            return { ...state, gridSize: action.payload };
        case 'TOGGLE_AUTO_KEYFRAME':
            return { ...state, autoKeyframe: !state.autoKeyframe };
        case 'LOAD_STATE':
            return { ...state, ...action.payload };
        case 'HISTORY_BUMP':
            return { ...state, historyTick: state.historyTick + 1 };
        default:
            return state;
    }
}

// Actions that mutate the document (vs pure UI state)
const DOCUMENT_ACTIONS = new Set([
    'ADD_LAYER', 'REMOVE_LAYER', 'REMOVE_LAYERS',
    'UPDATE_LAYER', 'REORDER_LAYERS',
    'SET_PARENT', 'SET_ANCHOR',
    'SET_CANVAS_SIZE', 'SET_FPS', 'SET_DURATION', 'SET_TITLE',
]);

export function EditorProvider({ children }) {
    const [state, baseDispatch] = useReducer(editorReducer, initialState);
    const keyframeManagerRef = useRef(new KeyframeManager(initialState.fps, initialState.duration));
    const lottieGeneratorRef = useRef(new LottieGenerator(keyframeManagerRef.current));
    const fabricCanvasRef = useRef(null);
    const historyRef = useRef(createHistory());
    const busRef = useRef(new EditorBus());

    const buildSnapshot = useCallback((s) => ({
        title: s.title,
        canvasWidth: s.canvasWidth,
        canvasHeight: s.canvasHeight,
        fps: s.fps,
        duration: s.duration,
        layers: serializeLayers(s.layers),
        keyframes: keyframeManagerRef.current.toJSON(),
        selectedLayerIds: [...s.selectedLayerIds],
        currentFrame: s.currentFrame,
    }), []);

    const dispatch = useCallback((action) => {
        if (DOCUMENT_ACTIONS.has(action.type) && !action.meta?.skipHistory) {
            pushSnapshot(historyRef.current, buildSnapshot(state));
        }
        baseDispatch(action);
    }, [state, buildSnapshot]);

    const undo = useCallback(() => {
        // Push current state so redo works
        const cur = buildSnapshot(state);
        const prev = undoHistory(historyRef.current);
        if (!prev) return;
        // Ensure future has current
        if (historyRef.current.future[historyRef.current.future.length - 1] !== cur) {
            historyRef.current.future.push(cur);
        }
        applySnapshot(prev);
    }, [state, buildSnapshot]);

    const redo = useCallback(() => {
        const next = redoHistory(historyRef.current);
        if (!next) return;
        applySnapshot(next);
    }, []);

    // Apply a snapshot back to state and Fabric
    const applySnapshot = useCallback((snap) => {
        const canvas = fabricCanvasRef.current;
        if (canvas) {
            // Remove all existing Fabric objects
            const objs = canvas.getObjects().slice();
            objs.forEach(o => canvas.remove(o));
        }
        // Restore basic doc fields
        baseDispatch({ type: 'LOAD_STATE', payload: {
            title: snap.title,
            canvasWidth: snap.canvasWidth,
            canvasHeight: snap.canvasHeight,
            fps: snap.fps,
            duration: snap.duration,
            currentFrame: snap.currentFrame,
            selectedLayerIds: snap.selectedLayerIds || [],
            layers: [],
        }});
        keyframeManagerRef.current.fromJSON(snap.keyframes);
        // Re-emit load-layers so useLayerLoader rebuilds Fabric objects
        busRef.current.emit('load-layers', snap.layers);
    }, []);

    const generateLottie = useCallback(() => {
        return lottieGeneratorRef.current.generate(state.layers, state.canvasWidth, state.canvasHeight);
    }, [state.layers, state.canvasWidth, state.canvasHeight]);

    const canUndo = canUndoHistory(historyRef.current);
    const canRedo = canRedoHistory(historyRef.current);

    const value = useMemo(() => ({
        state,
        dispatch,
        baseDispatch,
        keyframeManager: keyframeManagerRef.current,
        lottieGenerator: lottieGeneratorRef.current,
        fabricCanvasRef,
        generateLottie,
        bus: busRef.current,
        undo,
        redo,
        canUndo,
        canRedo,
    }), [state, dispatch, generateLottie, undo, redo, canUndo, canRedo]);

    return (
        <EditorContext.Provider value={value}>
            {children}
        </EditorContext.Provider>
    );
}

export function useEditor() {
    const ctx = useContext(EditorContext);
    if (!ctx) throw new Error('useEditor must be used within EditorProvider');
    return ctx;
}

// Convenience selectors
export function useSelectedLayer() {
    const { state } = useEditor();
    if (state.selectedLayerIds.length === 0) return null;
    return state.layers.find(l => l.id === state.selectedLayerIds[0]) || null;
}

export function useSelectedLayers() {
    const { state } = useEditor();
    return state.layers.filter(l => state.selectedLayerIds.includes(l.id));
}
