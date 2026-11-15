import React, { useCallback } from 'react';
import { useEditor, useSelectedLayers } from '../core/EditorContext';
import IconButton from '../ui/IconButton';
import Icon from '../ui/Icon';
import { alignObjects, distributeObjects } from '../features/alignment';

export default function AlignToolbar() {
    const { state, fabricCanvasRef } = useEditor();
    const selected = useSelectedLayers();
    const canAlign = selected.length >= 2;
    const canDistribute = selected.length >= 3;

    const align = useCallback((mode) => {
        if (!canAlign) return;
        const canvas = fabricCanvasRef.current;
        if (!canvas) return;
        alignObjects(canvas, selected, mode);
    }, [canAlign, fabricCanvasRef, selected]);

    const distribute = useCallback((axis) => {
        if (!canDistribute) return;
        const canvas = fabricCanvasRef.current;
        if (!canvas) return;
        distributeObjects(canvas, selected, axis);
    }, [canDistribute, fabricCanvasRef, selected]);

    return (
        <div className="olo-align-toolbar">
            <div className="olo-align-toolbar__group">
                <IconButton icon="align-horizontal-left" label="Align left" disabled={!canAlign} onClick={() => align('left')} size="sm" />
                <IconButton icon="align-horizontal-center" label="Align center horiz" disabled={!canAlign} onClick={() => align('centerH')} size="sm" />
                <IconButton icon="align-horizontal-right" label="Align right" disabled={!canAlign} onClick={() => align('right')} size="sm" />
            </div>
            <div style={{ width: 1, height: 16, background: 'var(--olo-border-1)', margin: '0 4px' }} />
            <div className="olo-align-toolbar__group">
                <IconButton icon="align-vertical-top" label="Align top" disabled={!canAlign} onClick={() => align('top')} size="sm" />
                <IconButton icon="align-vertical-center" label="Align center vert" disabled={!canAlign} onClick={() => align('centerV')} size="sm" />
                <IconButton icon="align-vertical-bottom" label="Align bottom" disabled={!canAlign} onClick={() => align('bottom')} size="sm" />
            </div>
            <div style={{ width: 1, height: 16, background: 'var(--olo-border-1)', margin: '0 4px' }} />
            <div className="olo-align-toolbar__group">
                <IconButton icon="distribute-horizontal" label="Distribute horiz" disabled={!canDistribute} onClick={() => distribute('horizontal')} size="sm" />
                <IconButton icon="distribute-vertical" label="Distribute vert" disabled={!canDistribute} onClick={() => distribute('vertical')} size="sm" />
            </div>
        </div>
    );
}
