import React, { useState, useEffect, useMemo, useRef } from 'react';
import Icon from '../ui/Icon';

export default function CommandPalette({ open, onClose, commands }) {
    const [query, setQuery] = useState('');
    const [index, setIndex] = useState(0);
    const inputRef = useRef(null);

    useEffect(() => {
        if (open) {
            setQuery('');
            setIndex(0);
            setTimeout(() => inputRef.current?.focus(), 30);
        }
    }, [open]);

    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) return commands.slice(0, 30);
        return commands
            .map(c => {
                const text = `${c.name} ${c.category || ''} ${(c.keywords || []).join(' ')}`.toLowerCase();
                const score = text.includes(q) ? 1 : 0;
                return { ...c, score };
            })
            .filter(c => c.score > 0)
            .slice(0, 30);
    }, [query, commands]);

    useEffect(() => {
        if (!open) return;
        const onKey = (e) => {
            if (e.key === 'Escape') { onClose(); return; }
            if (e.key === 'ArrowDown') { e.preventDefault(); setIndex(i => Math.min(filtered.length - 1, i + 1)); }
            if (e.key === 'ArrowUp') { e.preventDefault(); setIndex(i => Math.max(0, i - 1)); }
            if (e.key === 'Enter') {
                const cmd = filtered[index];
                if (cmd) { cmd.onRun?.(); onClose(); }
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [open, index, filtered, onClose]);

    if (!open) return null;

    return (
        <div className="olo-palette-backdrop" onClick={onClose}>
            <div className="olo-palette" onClick={(e) => e.stopPropagation()}>
                <div className="olo-palette__input-wrap">
                    <Icon name="command" size={16} />
                    <input
                        ref={inputRef}
                        type="text"
                        placeholder="Cerca comandi, strumenti, preset…"
                        value={query}
                        onChange={(e) => { setQuery(e.target.value); setIndex(0); }}
                        className="olo-palette__input"
                    />
                    <Icon name="x" size={14} style={{ cursor: 'pointer' }} onClick={onClose} />
                </div>
                <div className="olo-palette__list">
                    {filtered.length === 0 && <div className="olo-palette__empty">Nessun comando trovato</div>}
                    {filtered.map((cmd, i) => (
                        <div
                            key={cmd.id}
                            className={`olo-palette__item ${i === index ? 'olo-palette__item--selected' : ''}`}
                            onMouseEnter={() => setIndex(i)}
                            onClick={() => { cmd.onRun?.(); onClose(); }}
                        >
                            <Icon name={cmd.icon || 'sparkles'} size={14} className="olo-palette__item-icon" />
                            <span className="olo-palette__item-name">{cmd.name}</span>
                            {cmd.category && <span className="olo-palette__item-cat">{cmd.category}</span>}
                            {cmd.shortcut && <span className="olo-palette__item-shortcut">{cmd.shortcut}</span>}
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
