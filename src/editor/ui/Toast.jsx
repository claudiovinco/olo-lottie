import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import Icon from './Icon';

const ToastContext = createContext(null);

let _id = 0;

export function ToastProvider({ children }) {
    const [toasts, setToasts] = useState([]);

    const dismiss = useCallback((id) => {
        setToasts(t => t.filter(x => x.id !== id));
    }, []);

    const push = useCallback((type, message, opts = {}) => {
        const id = ++_id;
        const duration = opts.duration ?? 3000;
        setToasts(t => [...t, { id, type, message, action: opts.action }]);
        if (duration > 0) {
            setTimeout(() => dismiss(id), duration);
        }
        return id;
    }, [dismiss]);

    const value = {
        success: (msg, opts) => push('success', msg, opts),
        error: (msg, opts) => push('error', msg, opts),
        info: (msg, opts) => push('info', msg, opts),
        warning: (msg, opts) => push('warning', msg, opts),
        dismiss,
    };

    return (
        <ToastContext.Provider value={value}>
            {children}
            <div className="olo-toast-container" role="status" aria-live="polite">
                {toasts.map(t => (
                    <div key={t.id} className={`olo-toast olo-toast--${t.type}`}>
                        <Icon name={t.type === 'error' ? 'alert-triangle' : t.type === 'success' ? 'check' : 'info'} size={16} />
                        <span className="olo-toast__msg">{t.message}</span>
                        {t.action && (
                            <button className="olo-toast__action" onClick={() => { t.action.onClick?.(); dismiss(t.id); }}>
                                {t.action.label}
                            </button>
                        )}
                        <button className="olo-toast__close" onClick={() => dismiss(t.id)} aria-label="Dismiss">
                            <Icon name="x" size={12} />
                        </button>
                    </div>
                ))}
            </div>
        </ToastContext.Provider>
    );
}

export function useToast() {
    const ctx = useContext(ToastContext);
    if (!ctx) throw new Error('useToast must be used within ToastProvider');
    return ctx;
}
