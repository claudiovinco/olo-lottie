import { useEffect, useState, useCallback } from 'react';

const STORAGE_KEY = 'olo-lottie-theme';
const THEMES = ['light', 'dark', 'system'];

function getSystem() {
    if (typeof window === 'undefined') return 'dark';
    return window.matchMedia?.('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
}

function readStored() {
    try {
        const v = localStorage.getItem(STORAGE_KEY);
        return THEMES.includes(v) ? v : 'dark';
    } catch {
        return 'dark';
    }
}

function applyTheme(theme) {
    const root = document.getElementById('olo-lottie-editor');
    if (!root) return;
    const resolved = theme === 'system' ? getSystem() : theme;
    root.dataset.theme = resolved;
}

export default function useTheme() {
    const [theme, setThemeState] = useState(() => readStored());

    useEffect(() => {
        applyTheme(theme);
        try { localStorage.setItem(STORAGE_KEY, theme); } catch {}
    }, [theme]);

    useEffect(() => {
        if (theme !== 'system') return;
        const mq = window.matchMedia?.('(prefers-color-scheme: light)');
        if (!mq) return;
        const onChange = () => applyTheme('system');
        mq.addEventListener?.('change', onChange);
        return () => mq.removeEventListener?.('change', onChange);
    }, [theme]);

    const setTheme = useCallback((t) => {
        if (THEMES.includes(t)) setThemeState(t);
    }, []);

    const cycle = useCallback(() => {
        setThemeState(t => THEMES[(THEMES.indexOf(t) + 1) % THEMES.length]);
    }, []);

    return { theme, setTheme, cycle };
}
