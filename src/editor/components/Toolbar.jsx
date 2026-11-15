import React from 'react';
import { useEditor } from '../core/EditorContext';
import Icon from '../ui/Icon';
import IconButton from '../ui/IconButton';

const TOOL_GROUPS = [
    {
        name: 'Selection',
        tools: [
            { id: 'select', icon: 'cursor', label: 'Select', kbd: 'V' },
            { id: 'pan', icon: 'hand', label: 'Pan', kbd: 'H' },
        ],
    },
    {
        name: 'Shapes',
        tools: [
            { id: 'rect', icon: 'square', label: 'Rectangle', kbd: 'R' },
            { id: 'roundrect', icon: 'square', label: 'Rounded Rectangle' },
            { id: 'ellipse', icon: 'circle', label: 'Ellipse', kbd: 'E' },
            { id: 'triangle', icon: 'triangle', label: 'Triangle' },
            { id: 'polygon', icon: 'hexagon', label: 'Polygon' },
            { id: 'star', icon: 'star', label: 'Star', kbd: 'S' },
        ],
    },
    {
        name: 'Lines',
        tools: [
            { id: 'line', icon: 'minus', label: 'Line', kbd: 'L' },
            { id: 'arrow', icon: 'arrow-right', label: 'Arrow', kbd: 'A' },
        ],
    },
    {
        name: 'Draw',
        tools: [
            { id: 'pen', icon: 'pen-tool', label: 'Pen Tool', kbd: 'P' },
            { id: 'pencil', icon: 'pencil', label: 'Pencil', kbd: 'N' },
            { id: 'text', icon: 'type', label: 'Text', kbd: 'T' },
        ],
    },
    {
        name: 'Edit',
        tools: [
            { id: 'eyedropper', icon: 'pipette', label: 'Eyedropper', kbd: 'I' },
            { id: 'eraser', icon: 'eraser', label: 'Eraser', kbd: 'X' },
        ],
    },
    {
        name: 'View',
        tools: [
            { id: 'zoom_in', icon: 'magnify-plus', label: 'Zoom In' },
            { id: 'zoom_out', icon: 'magnify-minus', label: 'Zoom Out' },
        ],
    },
];

export default React.memo(function Toolbar({ onImportSvg }) {
    const { state, dispatch } = useEditor();

    return (
        <aside className="olo-toolbar" aria-label="Tools">
            {TOOL_GROUPS.map((group, gi) => (
                <React.Fragment key={group.name}>
                    {gi > 0 && <div className="olo-toolbar__divider" />}
                    {group.tools.map(tool => (
                        <button
                            key={tool.id}
                            type="button"
                            className={`olo-toolbar__tool ${state.activeTool === tool.id ? 'olo-toolbar__tool--active' : ''}`}
                            onClick={() => dispatch({ type: 'SET_TOOL', payload: tool.id })}
                            title={`${tool.label}${tool.kbd ? ` (${tool.kbd})` : ''}`}
                            aria-label={tool.label}
                        >
                            <Icon name={tool.icon} size={18} />
                            {tool.kbd && <span className="olo-toolbar__tool-kbd">{tool.kbd}</span>}
                        </button>
                    ))}
                </React.Fragment>
            ))}

            <div className="olo-toolbar__spacer" />

            <button
                type="button"
                className="olo-toolbar__tool"
                onClick={onImportSvg}
                title="Import SVG"
                aria-label="Import SVG"
            >
                <Icon name="image-up" size={18} />
            </button>

            <div className="olo-toolbar__divider" />

            <button
                type="button"
                className={`olo-toolbar__tool ${state.showBones ? 'olo-toolbar__tool--active' : ''}`}
                onClick={() => dispatch({ type: 'TOGGLE_BONES' })}
                title={state.showBones ? 'Hide bones overlay' : 'Show bones overlay'}
                aria-pressed={state.showBones}
            >
                <Icon name="bone" size={18} />
            </button>
        </aside>
    );
});
