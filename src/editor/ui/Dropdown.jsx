import React, { useState, useRef, useEffect, useCallback } from 'react';
import Icon from './Icon';

export default function Dropdown({ trigger, items, align = 'start', className = '' }) {
    const [open, setOpen] = useState(false);
    const rootRef = useRef(null);

    useEffect(() => {
        if (!open) return;
        const onDoc = (e) => {
            if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false);
        };
        const onEsc = (e) => { if (e.key === 'Escape') setOpen(false); };
        document.addEventListener('mousedown', onDoc);
        document.addEventListener('keydown', onEsc);
        return () => {
            document.removeEventListener('mousedown', onDoc);
            document.removeEventListener('keydown', onEsc);
        };
    }, [open]);

    const handleItemClick = useCallback((item) => {
        if (item.disabled) return;
        if (item.onClick) item.onClick();
        if (!item.keepOpen) setOpen(false);
    }, []);

    return (
        <div className={`olo-dropdown ${className}`} ref={rootRef}>
            <div className="olo-dropdown__trigger" onClick={() => setOpen(o => !o)}>
                {typeof trigger === 'function' ? trigger({ open }) : trigger}
            </div>
            {open && (
                <div className={`olo-dropdown__menu olo-dropdown__menu--${align}`}>
                    {items.map((item, idx) => {
                        if (item.type === 'separator') {
                            return <div key={`sep-${idx}`} className="olo-dropdown__sep" />;
                        }
                        if (item.type === 'label') {
                            return <div key={`lbl-${idx}`} className="olo-dropdown__label">{item.label}</div>;
                        }
                        return (
                            <button
                                key={item.id || idx}
                                type="button"
                                className={`olo-dropdown__item ${item.disabled ? 'olo-dropdown__item--disabled' : ''} ${item.danger ? 'olo-dropdown__item--danger' : ''}`}
                                onClick={() => handleItemClick(item)}
                                disabled={item.disabled}
                            >
                                {item.icon && <Icon name={item.icon} size={14} />}
                                <span className="olo-dropdown__item-label">{item.label}</span>
                                {item.shortcut && <span className="olo-dropdown__shortcut">{item.shortcut}</span>}
                                {item.checked && <Icon name="check" size={14} className="olo-dropdown__check" />}
                            </button>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
