import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useEditor } from '../core/EditorContext';
import { useToast } from '../ui/Toast';
import useTheme from '../ui/useTheme';
import useLocalStorage from '../ui/useLocalStorage';
import ResizeHandle from '../ui/ResizeHandle';
import useKeyboardShortcuts from '../hooks/useKeyboardShortcuts';
import { duplicateLayers } from '../features/duplicate';
import TopBar from './TopBar';
import Toolbar from './Toolbar';
import LayerPanel from './LayerPanel';
import PropertyPanel from './PropertyPanel';
import Timeline from './Timeline';
import Canvas from './Canvas';
import Preview from './Preview';
import StatusBar from './StatusBar';
import CommandPalette from './CommandPalette';
import ExportModal from './ExportModal';
import ShortcutsModal from './ShortcutsModal';
import PresetsPanel from './PresetsPanel';
import Icon from '../ui/Icon';
import IconButton from '../ui/IconButton';

export default function Shell() {
    const { state, dispatch, fabricCanvasRef, undo, redo, bus, keyframeManager } = useEditor();
    const toast = useToast();
    useTheme();

    const [leftWidth, setLeftWidth] = useLocalStorage('olo-layout-left', 220);
    const [rightWidth, setRightWidth] = useLocalStorage('olo-layout-right', 260);
    const [timelineHeight, setTimelineHeight] = useLocalStorage('olo-layout-timeline', 200);
    const [leftCollapsed, setLeftCollapsed] = useLocalStorage('olo-layout-left-collapsed', false);
    const [rightCollapsed, setRightCollapsed] = useLocalStorage('olo-layout-right-collapsed', false);
    const [timelineCollapsed, setTimelineCollapsed] = useLocalStorage('olo-layout-timeline-collapsed', false);

    const [paletteOpen, setPaletteOpen] = useState(false);
    const [exportOpen, setExportOpen] = useState(false);
    const [shortcutsOpen, setShortcutsOpen] = useState(false);
    const [presetsOpen, setPresetsOpen] = useState(false);

    const handleSave = useCallback(() => bus.emit('save'), [bus]);

    const handleDuplicate = useCallback(async () => {
        const canvas = fabricCanvasRef.current;
        if (!canvas) return;
        const selected = state.layers.filter(l => state.selectedLayerIds.includes(l.id));
        if (selected.length === 0) return;
        await duplicateLayers(canvas, selected, dispatch);
        toast.success(`${selected.length} layer duplicato/i`);
    }, [fabricCanvasRef, state.layers, state.selectedLayerIds, dispatch, toast]);

    const handleGroup = useCallback((group) => {
        const canvas = fabricCanvasRef.current;
        if (!canvas) return;
        const objs = state.layers
            .filter(l => state.selectedLayerIds.includes(l.id))
            .map(l => l.fabricObject)
            .filter(Boolean);
        if (group && objs.length >= 2) {
            // For now: set parent of all but first to first
            const parentId = state.selectedLayerIds[0];
            state.selectedLayerIds.slice(1).forEach(childId => {
                dispatch({ type: 'SET_PARENT', payload: { childId, parentId } });
            });
            toast.success('Layer raggruppati');
        } else if (!group) {
            state.selectedLayerIds.forEach(id => {
                dispatch({ type: 'SET_PARENT', payload: { childId: id, parentId: null } });
            });
            toast.success('Layer separati');
        }
    }, [fabricCanvasRef, state.layers, state.selectedLayerIds, dispatch, toast]);

    useKeyboardShortcuts({
        dispatch, keyframeManager, fabricCanvasRef, state,
        onSave: handleSave,
        onUndo: undo,
        onRedo: redo,
        onPalette: () => setPaletteOpen(true),
        onExport: () => setExportOpen(true),
        onDuplicate: handleDuplicate,
        onGroup: handleGroup,
    });

    useEffect(() => {
        const handleHelp = (e) => {
            if (e.key === '?' && !['INPUT', 'TEXTAREA'].includes(e.target.tagName)) {
                setShortcutsOpen(true);
            }
        };
        window.addEventListener('keydown', handleHelp);
        return () => window.removeEventListener('keydown', handleHelp);
    }, []);

    // Build command palette commands
    const commands = useMemo(() => [
        { id: 'save', name: 'Save', icon: 'save', shortcut: 'Ctrl+S', category: 'File', onRun: handleSave },
        { id: 'export', name: 'Esporta…', icon: 'download', shortcut: 'Ctrl+E', category: 'File', onRun: () => setExportOpen(true) },
        { id: 'undo', name: 'Annulla', icon: 'undo', shortcut: 'Ctrl+Z', category: 'Edit', onRun: undo },
        { id: 'redo', name: 'Ripeti', icon: 'redo', shortcut: 'Ctrl+Shift+Z', category: 'Edit', onRun: redo },
        { id: 'duplicate', name: 'Duplica layer', icon: 'copy', shortcut: 'Ctrl+D', category: 'Edit', onRun: handleDuplicate },
        { id: 'group', name: 'Raggruppa', icon: 'group', shortcut: 'Ctrl+G', category: 'Edit', onRun: () => handleGroup(true) },
        { id: 'ungroup', name: 'Separa', icon: 'unlink', shortcut: 'Ctrl+Shift+G', category: 'Edit', onRun: () => handleGroup(false) },
        { id: 'select-all', name: 'Seleziona tutto', shortcut: 'Ctrl+A', category: 'Edit', onRun: () => dispatch({ type: 'SELECT_LAYERS', payload: state.layers.map(l => l.id) }) },
        { id: 'presets', name: 'Animation presets…', icon: 'sparkles', category: 'Animation', onRun: () => setPresetsOpen(true) },
        { id: 'play', name: state.isPlaying ? 'Pausa' : 'Play', icon: state.isPlaying ? 'pause' : 'play', shortcut: 'Space', category: 'Playback', onRun: () => dispatch({ type: 'TOGGLE_PLAYBACK' }) },
        { id: 'first-frame', name: 'Vai al primo frame', icon: 'skip-back', category: 'Playback', onRun: () => dispatch({ type: 'SET_FRAME', payload: 0 }) },
        { id: 'auto-kf', name: state.autoKeyframe ? 'Disattiva auto-keyframe' : 'Attiva auto-keyframe', icon: 'diamond', category: 'Animation', onRun: () => dispatch({ type: 'TOGGLE_AUTO_KEYFRAME' }) },
        { id: 'bones', name: state.showBones ? 'Nascondi bones' : 'Mostra bones', icon: 'bone', category: 'View', onRun: () => dispatch({ type: 'TOGGLE_BONES' }) },
        { id: 'grid', name: state.showGrid ? 'Nascondi griglia' : 'Mostra griglia', icon: 'grid', category: 'View', onRun: () => dispatch({ type: 'TOGGLE_GRID' }) },
        { id: 'onion', name: state.showOnionSkin ? 'Disattiva onion skin' : 'Attiva onion skin', icon: 'film', category: 'View', onRun: () => dispatch({ type: 'TOGGLE_ONION_SKIN' }) },
        { id: 'snap-grid', name: state.snapToGrid ? 'Snap grid OFF' : 'Snap grid ON', icon: 'magnet', category: 'View', onRun: () => dispatch({ type: 'TOGGLE_SNAP_GRID' }) },
        { id: 'snap-obj', name: state.snapToObjects ? 'Snap objects OFF' : 'Snap objects ON', icon: 'magnet', category: 'View', onRun: () => dispatch({ type: 'TOGGLE_SNAP_OBJECTS' }) },
        { id: 'shortcuts', name: 'Mostra scorciatoie', icon: 'keyboard', shortcut: '?', category: 'Help', onRun: () => setShortcutsOpen(true) },
        // Tools
        ...['select', 'rect', 'ellipse', 'star', 'polygon', 'triangle', 'line', 'arrow', 'pen', 'pencil', 'text', 'eyedropper', 'eraser', 'pan']
            .map(t => ({ id: `tool-${t}`, name: `Tool: ${t}`, icon: 'cursor', category: 'Tools', onRun: () => dispatch({ type: 'SET_TOOL', payload: t }) })),
    ], [state, handleSave, handleDuplicate, handleGroup, undo, redo, dispatch]);

    const onImportSvg = useCallback(() => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.svg';
        input.onchange = (e) => {
            const file = e.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = (ev) => bus.emit('import-svg', { svg: ev.target.result });
                reader.readAsText(file);
            }
        };
        input.click();
    }, [bus]);

    return (
        <>
            <TopBar
                onExport={() => setExportOpen(true)}
                onOpenPalette={() => setPaletteOpen(true)}
                onToggleLeftPanel={() => setLeftCollapsed(c => !c)}
                onToggleRightPanel={() => setRightCollapsed(c => !c)}
                onToggleTimeline={() => setTimelineCollapsed(c => !c)}
                onShowShortcuts={() => setShortcutsOpen(true)}
            />

            <div className="olo-main">
                <Toolbar onImportSvg={onImportSvg} />

                <aside
                    className={`olo-panel olo-panel--left ${leftCollapsed ? 'olo-panel--collapsed' : ''}`}
                    style={{ width: leftCollapsed ? 0 : leftWidth, minWidth: leftCollapsed ? 0 : leftWidth }}
                >
                    <div className="olo-panel__header">
                        <Icon name="layers" size={12} />
                        <span className="olo-panel__header-title">Layers</span>
                        <IconButton icon="sparkles" label="Animation presets" size="sm" onClick={() => setPresetsOpen(true)} />
                        <IconButton
                            icon="chevron-left"
                            label="Collapse"
                            size="sm"
                            onClick={() => setLeftCollapsed(true)}
                        />
                    </div>
                    <LayerPanel />
                </aside>

                {!leftCollapsed && <ResizeHandle axis="x" size={leftWidth} setSize={setLeftWidth} min={180} max={400} />}

                <Canvas />
                <Preview />

                {!rightCollapsed && <ResizeHandle axis="x" size={rightWidth} setSize={setRightWidth} min={220} max={500} invert />}

                <aside
                    className={`olo-panel olo-panel--right ${rightCollapsed ? 'olo-panel--collapsed' : ''}`}
                    style={{ width: rightCollapsed ? 0 : rightWidth, minWidth: rightCollapsed ? 0 : rightWidth }}
                >
                    <div className="olo-panel__header">
                        <Icon name="sliders" size={12} />
                        <span className="olo-panel__header-title">Properties</span>
                        <IconButton
                            icon="chevron-right"
                            label="Collapse"
                            size="sm"
                            onClick={() => setRightCollapsed(true)}
                        />
                    </div>
                    <PropertyPanel />
                </aside>
            </div>

            {!timelineCollapsed && (
                <>
                    <ResizeHandle axis="y" size={timelineHeight} setSize={setTimelineHeight} min={80} max={500} invert />
                    <div style={{ height: timelineHeight }} className="olo-timeline-shell">
                        <Timeline />
                    </div>
                </>
            )}

            {/* Floating panel-restore buttons */}
            {leftCollapsed && (
                <button
                    style={{ position: 'absolute', left: 56, top: 60, zIndex: 20 }}
                    className="olo-iconbtn olo-iconbtn--secondary"
                    onClick={() => setLeftCollapsed(false)}
                    title="Show layers panel"
                >
                    <Icon name="panel-left" size={14} />
                </button>
            )}
            {rightCollapsed && (
                <button
                    style={{ position: 'absolute', right: 8, top: 60, zIndex: 20 }}
                    className="olo-iconbtn olo-iconbtn--secondary"
                    onClick={() => setRightCollapsed(false)}
                    title="Show properties panel"
                >
                    <Icon name="panel-right" size={14} />
                </button>
            )}
            {timelineCollapsed && (
                <button
                    style={{ position: 'absolute', bottom: 32, right: 16, zIndex: 20 }}
                    className="olo-iconbtn olo-iconbtn--secondary"
                    onClick={() => setTimelineCollapsed(false)}
                    title="Show timeline"
                >
                    <Icon name="panel-bottom" size={14} /> Timeline
                </button>
            )}

            <StatusBar />

            <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} commands={commands} />
            <ExportModal open={exportOpen} onClose={() => setExportOpen(false)} />
            <ShortcutsModal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
            <PresetsPanel open={presetsOpen} onClose={() => setPresetsOpen(false)} />
        </>
    );
}
