import React, { useState, useEffect, useCallback } from 'react';
import { useEditor } from '../core/EditorContext';
import { serializeLayers } from '../utils/serialization';
import Icon from '../ui/Icon';
import IconButton from '../ui/IconButton';
import Dropdown from '../ui/Dropdown';
import useTheme from '../ui/useTheme';
import { useToast } from '../ui/Toast';

export default React.memo(function TopBar({ onExport, onOpenPalette, onToggleLeftPanel, onToggleRightPanel, onToggleTimeline, onShowShortcuts }) {
    const { state, dispatch, generateLottie, keyframeManager, undo, redo, canUndo, canRedo, bus } = useEditor();
    const [saving, setSaving] = useState(false);
    const toast = useToast();
    const { theme, setTheme } = useTheme();

    const handleSave = useCallback(async () => {
        setSaving(true);
        try {
            const lottieJson = generateLottie();
            const body = {
                title: state.title,
                lottie_json: lottieJson,
                editor_state: {
                    layers: serializeLayers(state.layers),
                    keyframes: keyframeManager.toJSON(),
                },
                width: state.canvasWidth,
                height: state.canvasHeight,
                fps: state.fps,
                duration: state.duration,
            };
            const animationId = parseInt(window.oloLottie?.animationId, 10) || 0;
            const url = animationId > 0
                ? `${window.oloLottie.restUrl}animations/${animationId}`
                : `${window.oloLottie.restUrl}animations`;
            const method = animationId > 0 ? 'PUT' : 'POST';
            const res = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json', 'X-WP-Nonce': window.oloLottie.nonce },
                body: JSON.stringify(body),
            });
            if (res.ok) {
                const data = await res.json();
                if (!(animationId > 0) && data.id) {
                    const newUrl = new URL(window.location);
                    newUrl.searchParams.set('id', data.id);
                    window.history.replaceState(null, '', newUrl);
                    window.oloLottie.animationId = data.id;
                }
                toast.success('Animazione salvata');
            } else {
                toast.error(`Errore nel salvataggio (${res.status})`);
            }
        } catch (e) {
            console.error('Save failed:', e);
            toast.error('Errore di rete nel salvataggio');
        }
        setSaving(false);
    }, [state, generateLottie, keyframeManager, toast]);

    useEffect(() => {
        const off = bus.on('save', () => handleSave());
        return off;
    }, [bus, handleSave]);

    const handleExportJsonDirect = useCallback(() => {
        const lottieJson = generateLottie();
        const blob = new Blob([JSON.stringify(lottieJson, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${(state.title || 'animation').replace(/[^\w\s-]/g, '').replace(/\s+/g, '_').toLowerCase()}.json`;
        a.click();
        URL.revokeObjectURL(url);
        toast.success('Esportato JSON');
    }, [state.title, generateLottie, toast]);

    const fileMenu = [
        { id: 'new', label: 'Nuova animazione', icon: 'plus', onClick: () => window.location.href = window.location.pathname + '?page=olo-lottie-editor' },
        { id: 'list', label: 'Apri lista', icon: 'folder', onClick: () => window.location.href = window.location.pathname + '?page=olo-lottie-list' },
        { type: 'separator' },
        { id: 'save', label: 'Salva', icon: 'save', shortcut: 'Ctrl+S', onClick: handleSave },
        { id: 'export', label: 'Esporta...', icon: 'download', shortcut: 'Ctrl+E', onClick: onExport },
        { id: 'export-json', label: 'Esporta JSON rapido', onClick: handleExportJsonDirect },
    ];

    const editMenu = [
        { id: 'undo', label: 'Annulla', icon: 'undo', shortcut: 'Ctrl+Z', disabled: !canUndo, onClick: undo },
        { id: 'redo', label: 'Ripeti', icon: 'redo', shortcut: 'Ctrl+Shift+Z', disabled: !canRedo, onClick: redo },
        { type: 'separator' },
        { id: 'select-all', label: 'Seleziona tutto', shortcut: 'Ctrl+A', onClick: () => dispatch({ type: 'SELECT_LAYERS', payload: state.layers.map(l => l.id) }) },
        { id: 'deselect', label: 'Deseleziona', shortcut: 'Esc', onClick: () => dispatch({ type: 'CLEAR_SELECTION' }) },
    ];

    const viewMenu = [
        { id: 'left', label: 'Pannello sinistro', icon: 'panel-left', onClick: onToggleLeftPanel, keepOpen: true },
        { id: 'right', label: 'Pannello destro', icon: 'panel-right', onClick: onToggleRightPanel, keepOpen: true },
        { id: 'timeline', label: 'Timeline', icon: 'panel-bottom', onClick: onToggleTimeline, keepOpen: true },
        { type: 'separator' },
        { id: 'bones', label: 'Bones overlay', icon: 'bone', checked: state.showBones, onClick: () => dispatch({ type: 'TOGGLE_BONES' }), keepOpen: true },
        { id: 'grid', label: 'Griglia', icon: 'grid', checked: state.showGrid, onClick: () => dispatch({ type: 'TOGGLE_GRID' }), keepOpen: true },
        { id: 'onion', label: 'Onion skin', icon: 'film', checked: state.showOnionSkin, onClick: () => dispatch({ type: 'TOGGLE_ONION_SKIN' }), keepOpen: true },
        { type: 'separator' },
        { type: 'label', label: 'Snap' },
        { id: 'snap-grid', label: 'Snap a griglia', checked: state.snapToGrid, onClick: () => dispatch({ type: 'TOGGLE_SNAP_GRID' }), keepOpen: true },
        { id: 'snap-obj', label: 'Snap a oggetti', checked: state.snapToObjects, onClick: () => dispatch({ type: 'TOGGLE_SNAP_OBJECTS' }), keepOpen: true },
        { type: 'separator' },
        { type: 'label', label: 'Tema' },
        { id: 'theme-dark', label: 'Scuro', icon: 'moon', checked: theme === 'dark', onClick: () => setTheme('dark'), keepOpen: true },
        { id: 'theme-light', label: 'Chiaro', icon: 'sun', checked: theme === 'light', onClick: () => setTheme('light'), keepOpen: true },
        { id: 'theme-system', label: 'Sistema', icon: 'monitor', checked: theme === 'system', onClick: () => setTheme('system'), keepOpen: true },
    ];

    const helpMenu = [
        { id: 'shortcuts', label: 'Scorciatoie tastiera', icon: 'keyboard', shortcut: '?', onClick: onShowShortcuts },
        { id: 'palette', label: 'Command palette', icon: 'command', shortcut: 'Ctrl+K', onClick: onOpenPalette },
        { type: 'separator' },
        { id: 'about', label: 'Olo Lottie v1.4', icon: 'info' },
    ];

    return (
        <header className="olo-topbar" role="toolbar">
            <div className="olo-topbar__brand">
                <img src={(window.oloLottie?.pluginUrl || '') + 'assets/img/logo-20.png'} alt="Olo Lottie" />
                <span className="olo-topbar__brand-name">Olo Lottie</span>
            </div>

            <div className="olo-topbar__menus">
                <Dropdown trigger={<IconButton variant="ghost">File <Icon name="chevron-down" size={12} /></IconButton>} items={fileMenu} />
                <Dropdown trigger={<IconButton variant="ghost">Edit <Icon name="chevron-down" size={12} /></IconButton>} items={editMenu} />
                <Dropdown trigger={<IconButton variant="ghost">View <Icon name="chevron-down" size={12} /></IconButton>} items={viewMenu} />
                <Dropdown trigger={<IconButton variant="ghost">Help <Icon name="chevron-down" size={12} /></IconButton>} items={helpMenu} />
            </div>

            <div className="olo-topbar__sep" />

            <IconButton
                icon="undo"
                label="Annulla (Ctrl+Z)"
                disabled={!canUndo}
                onClick={undo}
                variant="ghost"
            />
            <IconButton
                icon="redo"
                label="Ripeti (Ctrl+Shift+Z)"
                disabled={!canRedo}
                onClick={redo}
                variant="ghost"
            />

            <div className="olo-topbar__title">
                <input
                    type="text"
                    className="olo-topbar__title-input"
                    value={state.title}
                    onChange={e => dispatch({ type: 'SET_TITLE', payload: e.target.value })}
                    placeholder="Untitled Animation"
                />
            </div>

            <IconButton
                icon="command"
                label="Command palette (Ctrl+K)"
                onClick={onOpenPalette}
                variant="ghost"
            />

            <div className="olo-topbar__sep" />

            <div className="olo-topbar__actions">
                <IconButton
                    icon="download"
                    label="Export"
                    onClick={onExport}
                    variant="secondary"
                >
                    Export
                </IconButton>
                <IconButton
                    icon="save"
                    label="Save (Ctrl+S)"
                    onClick={handleSave}
                    disabled={saving}
                    variant="primary"
                >
                    {saving ? 'Saving…' : 'Save'}
                </IconButton>
            </div>
        </header>
    );
});
