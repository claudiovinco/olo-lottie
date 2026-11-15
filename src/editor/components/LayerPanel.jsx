import React, { useState, useCallback, useMemo } from 'react';
import { useEditor } from '../core/EditorContext';
import Icon from '../ui/Icon';
import IconButton from '../ui/IconButton';

const TYPE_ICON = {
    rect: 'square', ellipse: 'circle', circle: 'circle',
    star: 'star', polygon: 'hexagon', triangle: 'triangle',
    line: 'minus', arrow: 'arrow-right',
    path: 'pen-tool', text: 'type', 'i-text': 'type',
};

function buildLayerTree(layers) {
    const childrenMap = {};
    const roots = [];
    layers.forEach(l => {
        if (!l.parentId) roots.push(l);
        else {
            if (!childrenMap[l.parentId]) childrenMap[l.parentId] = [];
            childrenMap[l.parentId].push(l);
        }
    });
    return { roots: roots.reverse(), childrenMap };
}

const LayerItem = React.memo(function LayerItem({ layer, depth, childrenMap, selectedIds, dispatch, handleSelect, handleDelete, handleRename, dragState, setDragState }) {
    const children = (childrenMap[layer.id] || []).slice().reverse();
    const isSelected = selectedIds.includes(layer.id);
    const isDragOver = dragState.overId === layer.id;
    const visible = layer.visible !== false;
    const locked = !!layer.locked;
    const typeIcon = TYPE_ICON[layer.type] || 'box-select';

    const onDragStart = useCallback((e) => {
        e.stopPropagation();
        e.dataTransfer.setData('text/plain', layer.id);
        setDragState(s => ({ ...s, dragId: layer.id }));
    }, [layer.id, setDragState]);

    const onDragOver = useCallback((e) => {
        e.preventDefault();
        e.stopPropagation();
        setDragState(s => ({ ...s, overId: layer.id }));
    }, [layer.id, setDragState]);

    const onDragLeave = useCallback((e) => {
        e.stopPropagation();
        setDragState(s => s.overId === layer.id ? { ...s, overId: null } : s);
    }, [layer.id, setDragState]);

    const onDrop = useCallback((e) => {
        e.preventDefault();
        e.stopPropagation();
        const childId = e.dataTransfer.getData('text/plain');
        if (childId && childId !== layer.id) {
            dispatch({ type: 'SET_PARENT', payload: { childId, parentId: layer.id } });
        }
        setDragState({ dragId: null, overId: null });
    }, [layer.id, dispatch, setDragState]);

    const cls = [
        'olo-layer',
        isSelected && 'olo-layer--selected',
        isDragOver && 'olo-layer--drag-over',
        locked && 'olo-layer--locked',
        !visible && 'olo-layer--hidden',
    ].filter(Boolean).join(' ');

    return (
        <>
            <div
                className={cls}
                style={{ paddingLeft: 8 + depth * 14 }}
                onClick={(e) => handleSelect(layer.id, e.shiftKey || e.ctrlKey || e.metaKey)}
                draggable
                onDragStart={onDragStart}
                onDragOver={onDragOver}
                onDragLeave={onDragLeave}
                onDrop={onDrop}
            >
                <span className="olo-layer__icon"><Icon name={typeIcon} size={12} /></span>
                <span className="olo-layer__color" style={{ background: layer.color || '#7c93ff' }} />
                <span
                    className="olo-layer__name"
                    onDoubleClick={(e) => {
                        const el = e.target;
                        el.contentEditable = true;
                        el.focus();
                        const range = document.createRange();
                        range.selectNodeContents(el);
                        window.getSelection().removeAllRanges();
                        window.getSelection().addRange(range);
                        const finish = () => {
                            el.contentEditable = false;
                            handleRename(layer.id, el.textContent.trim() || layer.name);
                        };
                        el.onblur = finish;
                        el.onkeydown = (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); finish(); } };
                    }}
                >
                    {layer.name}
                </span>
                <div className="olo-layer__actions">
                    <button
                        className="olo-lock-btn"
                        onClick={(e) => { e.stopPropagation(); dispatch({ type: 'TOGGLE_LAYER_VISIBILITY', payload: layer.id }); }}
                        title={visible ? 'Hide' : 'Show'}
                    >
                        <Icon name={visible ? 'eye' : 'eye-off'} size={12} />
                    </button>
                    <button
                        className="olo-lock-btn"
                        onClick={(e) => { e.stopPropagation(); dispatch({ type: 'TOGGLE_LAYER_LOCK', payload: layer.id }); }}
                        title={locked ? 'Unlock' : 'Lock'}
                    >
                        <Icon name={locked ? 'lock' : 'unlock'} size={12} />
                    </button>
                    {layer.parentId && (
                        <button
                            className="olo-lock-btn"
                            onClick={(e) => { e.stopPropagation(); dispatch({ type: 'SET_PARENT', payload: { childId: layer.id, parentId: null } }); }}
                            title="Detach from parent"
                        >
                            <Icon name="unlink" size={12} />
                        </button>
                    )}
                    <button
                        className="olo-lock-btn olo-iconbtn--danger"
                        onClick={(e) => { e.stopPropagation(); handleDelete(layer.id); }}
                        title="Delete"
                    >
                        <Icon name="trash" size={12} />
                    </button>
                </div>
            </div>
            {children.map(child => (
                <LayerItem
                    key={child.id}
                    layer={child}
                    depth={depth + 1}
                    childrenMap={childrenMap}
                    selectedIds={selectedIds}
                    dispatch={dispatch}
                    handleSelect={handleSelect}
                    handleDelete={handleDelete}
                    handleRename={handleRename}
                    dragState={dragState}
                    setDragState={setDragState}
                />
            ))}
        </>
    );
});

export default function LayerPanel() {
    const { state, dispatch, fabricCanvasRef, keyframeManager } = useEditor();
    const [dragState, setDragState] = useState({ dragId: null, overId: null });
    const [search, setSearch] = useState('');

    const handleSelect = useCallback((layerId, additive) => {
        const canvas = fabricCanvasRef.current;
        if (additive) {
            dispatch({ type: 'TOGGLE_IN_SELECTION', payload: layerId });
        } else {
            dispatch({ type: 'SELECT_LAYER', payload: layerId });
            if (canvas) {
                const layer = state.layers.find(l => l.id === layerId);
                if (layer?.fabricObject) {
                    canvas.setActiveObject(layer.fabricObject);
                    canvas.renderAll();
                }
            }
        }
    }, [state.layers, dispatch, fabricCanvasRef]);

    const handleDelete = useCallback((layerId) => {
        const canvas = fabricCanvasRef.current;
        const layer = state.layers.find(l => l.id === layerId);
        if (canvas && layer?.fabricObject) {
            canvas.remove(layer.fabricObject);
            canvas.renderAll();
        }
        dispatch({ type: 'REMOVE_LAYER', payload: layerId });
        keyframeManager.removeAllKeyframes(layerId);
    }, [state.layers, dispatch, fabricCanvasRef, keyframeManager]);

    const handleRename = useCallback((layerId, name) => {
        dispatch({ type: 'UPDATE_LAYER', payload: { id: layerId, name } });
    }, [dispatch]);

    const filteredLayers = useMemo(() => {
        if (!search.trim()) return state.layers;
        const q = search.toLowerCase();
        return state.layers.filter(l => (l.name || '').toLowerCase().includes(q) || (l.type || '').toLowerCase().includes(q));
    }, [state.layers, search]);

    const { roots, childrenMap } = useMemo(() => buildLayerTree(filteredLayers), [filteredLayers]);

    const onPanelDragOver = useCallback((e) => {
        e.preventDefault();
    }, []);

    const onPanelDrop = useCallback((e) => {
        e.preventDefault();
        const childId = e.dataTransfer.getData('text/plain');
        if (childId) dispatch({ type: 'SET_PARENT', payload: { childId, parentId: null } });
        setDragState({ dragId: null, overId: null });
    }, [dispatch]);

    return (
        <div className="olo-panel__body" style={{ display: 'flex', flexDirection: 'column' }}>
            <div className="olo-layers__toolbar">
                <div className="olo-layers__search">
                    <Icon name="search" size={12} />
                    <input
                        type="text"
                        placeholder="Search layers…"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>
            </div>
            <div className="olo-layers__list" onDragOver={onPanelDragOver} onDrop={onPanelDrop} style={{ flex: 1, overflowY: 'auto' }}>
                {state.layers.length === 0 ? (
                    <div className="olo-empty">
                        <div className="olo-empty__icon"><Icon name="layers" size={28} /></div>
                        Nessun layer.<br />Usa la toolbar per disegnare.
                    </div>
                ) : roots.length === 0 ? (
                    <div className="olo-empty">Nessun risultato</div>
                ) : (
                    roots.map(layer => (
                        <LayerItem
                            key={layer.id}
                            layer={layer}
                            depth={0}
                            childrenMap={childrenMap}
                            selectedIds={state.selectedLayerIds}
                            dispatch={dispatch}
                            handleSelect={handleSelect}
                            handleDelete={handleDelete}
                            handleRename={handleRename}
                            dragState={dragState}
                            setDragState={setDragState}
                        />
                    ))
                )}
            </div>
        </div>
    );
}
