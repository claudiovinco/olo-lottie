import React from 'react';
import Modal from '../ui/Modal';

const SHORTCUTS = [
    {
        category: 'File',
        items: [
            ['Ctrl+S', 'Salva'],
            ['Ctrl+E', 'Esporta'],
            ['Ctrl+K', 'Command palette'],
        ],
    },
    {
        category: 'Edit',
        items: [
            ['Ctrl+Z', 'Annulla'],
            ['Ctrl+Shift+Z / Ctrl+Y', 'Ripeti'],
            ['Ctrl+D', 'Duplica'],
            ['Ctrl+A', 'Seleziona tutto'],
            ['Ctrl+G', 'Raggruppa'],
            ['Esc', 'Deseleziona'],
            ['Del / Backspace', 'Elimina'],
        ],
    },
    {
        category: 'Tools',
        items: [
            ['V', 'Select'],
            ['H', 'Pan'],
            ['R', 'Rectangle'],
            ['E', 'Ellipse'],
            ['S', 'Star'],
            ['L', 'Line'],
            ['A', 'Arrow'],
            ['P', 'Pen'],
            ['N', 'Pencil'],
            ['T', 'Text'],
            ['I', 'Eyedropper'],
            ['X', 'Eraser'],
        ],
    },
    {
        category: 'Playback',
        items: [
            ['Space', 'Play / Pause'],
            ['[', 'Frame precedente'],
            [']', 'Frame successivo'],
            ['+', 'Zoom in'],
            ['-', 'Zoom out'],
        ],
    },
];

export default function ShortcutsModal({ open, onClose }) {
    return (
        <Modal open={open} onClose={onClose} title="Scorciatoie tastiera" size="lg">
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 16 }}>
                {SHORTCUTS.map(group => (
                    <div key={group.category}>
                        <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--olo-text-3)', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 }}>
                            {group.category}
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                            {group.items.map(([keys, label]) => (
                                <div key={keys} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12 }}>
                                    <span style={{ color: 'var(--olo-text-2)' }}>{label}</span>
                                    <kbd style={{
                                        fontFamily: 'var(--olo-font-mono)',
                                        fontSize: 11,
                                        padding: '2px 6px',
                                        background: 'var(--olo-bg-2)',
                                        border: '1px solid var(--olo-border-1)',
                                        borderRadius: 4,
                                        color: 'var(--olo-text-1)',
                                    }}>{keys}</kbd>
                                </div>
                            ))}
                        </div>
                    </div>
                ))}
            </div>
        </Modal>
    );
}
