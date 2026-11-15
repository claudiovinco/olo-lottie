import React from 'react';
import useResizable from './useResizable';

export default function ResizeHandle({ axis = 'x', invert = false, size, setSize, min, max, className = '' }) {
    const { onPointerDown } = useResizable({ size, setSize, min, max, axis, invert });
    const cls = `olo-resize-handle olo-resize-handle--${axis} ${className}`;
    return (
        <div
            className={cls}
            onPointerDown={onPointerDown}
            role="separator"
            aria-orientation={axis === 'x' ? 'vertical' : 'horizontal'}
        />
    );
}
