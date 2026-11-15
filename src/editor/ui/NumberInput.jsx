import React, { useState, useEffect, useCallback, useRef } from 'react';

export default function NumberInput({
    value,
    onChange,
    min,
    max,
    step = 1,
    precision = 0,
    suffix,
    label,
    className = '',
    style,
    disabled = false,
    scrubSpeed = 1,
}) {
    const [local, setLocal] = useState(String(value ?? 0));
    const isFocused = useRef(false);
    const inputRef = useRef(null);
    const scrubbing = useRef({ active: false, startX: 0, startValue: 0 });

    useEffect(() => {
        if (!isFocused.current) {
            setLocal(formatVal(value, precision));
        }
    }, [value, precision]);

    const clamp = useCallback((n) => {
        if (Number.isNaN(n)) return value ?? 0;
        if (typeof min === 'number') n = Math.max(min, n);
        if (typeof max === 'number') n = Math.min(max, n);
        return n;
    }, [min, max, value]);

    const commit = useCallback((rawStr) => {
        const n = parseFloat(rawStr);
        const clamped = clamp(n);
        const rounded = Number.isFinite(clamped) ? round(clamped, precision) : (value ?? 0);
        setLocal(formatVal(rounded, precision));
        if (rounded !== value) onChange?.(rounded);
    }, [clamp, onChange, precision, value]);

    const handleKey = useCallback((e) => {
        if (e.key === 'Enter') { e.currentTarget.blur(); return; }
        if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
            e.preventDefault();
            const dir = e.key === 'ArrowUp' ? 1 : -1;
            const mult = e.shiftKey ? 10 : e.altKey ? 0.1 : 1;
            const next = clamp(round((value ?? 0) + dir * step * mult, precision));
            setLocal(formatVal(next, precision));
            onChange?.(next);
        }
    }, [clamp, onChange, step, value, precision]);

    const onScrubStart = useCallback((e) => {
        if (disabled) return;
        if (e.button !== 0) return;
        e.preventDefault();
        scrubbing.current = { active: true, startX: e.clientX, startValue: value ?? 0, accum: 0 };
        document.body.style.cursor = 'ew-resize';
        document.body.style.userSelect = 'none';

        const onMove = (ev) => {
            if (!scrubbing.current.active) return;
            const dx = ev.clientX - scrubbing.current.startX;
            const mult = ev.shiftKey ? 10 : ev.altKey ? 0.1 : 1;
            const next = clamp(round(scrubbing.current.startValue + dx * step * scrubSpeed * mult, precision));
            setLocal(formatVal(next, precision));
            onChange?.(next);
        };
        const onUp = () => {
            scrubbing.current.active = false;
            document.body.style.cursor = '';
            document.body.style.userSelect = '';
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('pointerup', onUp);
        };
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
    }, [clamp, disabled, onChange, precision, scrubSpeed, step, value]);

    return (
        <div className={`olo-numinput ${className}`} style={style}>
            {label && (
                <span
                    className="olo-numinput__label olo-numinput__label--scrub"
                    onPointerDown={onScrubStart}
                    title="Trascina per modificare"
                >
                    {label}
                </span>
            )}
            <input
                ref={inputRef}
                type="text"
                inputMode="numeric"
                value={local}
                onChange={(e) => setLocal(e.target.value)}
                onFocus={() => { isFocused.current = true; }}
                onBlur={(e) => { isFocused.current = false; commit(e.target.value); }}
                onKeyDown={handleKey}
                disabled={disabled}
                className="olo-numinput__input"
            />
            {suffix && <span className="olo-numinput__suffix">{suffix}</span>}
        </div>
    );
}

function round(n, p) {
    const m = Math.pow(10, p);
    return Math.round(n * m) / m;
}

function formatVal(v, p) {
    if (v == null || Number.isNaN(v)) return '';
    return p > 0 ? Number(v).toFixed(p) : String(Math.round(v));
}
