import { useCallback, useEffect, useRef, useState } from 'react';

export default function useLocalStorage(key, defaultValue) {
    const [value, setValue] = useState(() => {
        try {
            const raw = localStorage.getItem(key);
            return raw == null ? defaultValue : JSON.parse(raw);
        } catch {
            return defaultValue;
        }
    });

    const timer = useRef(null);
    useEffect(() => {
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => {
            try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
        }, 200);
        return () => { if (timer.current) clearTimeout(timer.current); };
    }, [key, value]);

    const setter = useCallback((v) => {
        setValue(prev => (typeof v === 'function' ? v(prev) : v));
    }, []);

    return [value, setter];
}
