import React, { useEffect } from 'react';
import IconButton from './IconButton';

export default function Modal({ open, title, onClose, children, footer, size = 'md' }) {
    useEffect(() => {
        if (!open) return;
        const onEsc = (e) => { if (e.key === 'Escape') onClose?.(); };
        document.addEventListener('keydown', onEsc);
        return () => document.removeEventListener('keydown', onEsc);
    }, [open, onClose]);

    if (!open) return null;

    return (
        <div className="olo-modal-backdrop" onClick={onClose}>
            <div className={`olo-modal olo-modal--${size}`} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
                <div className="olo-modal__header">
                    <h3 className="olo-modal__title">{title}</h3>
                    <IconButton icon="x" label="Close" onClick={onClose} variant="ghost" size="sm" />
                </div>
                <div className="olo-modal__body">{children}</div>
                {footer && <div className="olo-modal__footer">{footer}</div>}
            </div>
        </div>
    );
}
