import { describe, it, expect } from 'vitest';
import { createHistory, pushSnapshot, undoHistory, redoHistory, canUndoHistory, canRedoHistory } from '../history';

describe('history', () => {
    it('starts empty', () => {
        const h = createHistory();
        expect(canUndoHistory(h)).toBe(false);
        expect(canRedoHistory(h)).toBe(false);
    });

    it('pushes snapshot and enables undo', () => {
        const h = createHistory();
        pushSnapshot(h, { v: 1 });
        pushSnapshot(h, { v: 2 });
        expect(canUndoHistory(h)).toBe(true);
        expect(canRedoHistory(h)).toBe(false);
    });

    it('undoes to previous state', () => {
        const h = createHistory();
        pushSnapshot(h, { v: 1 });
        pushSnapshot(h, { v: 2 });
        pushSnapshot(h, { v: 3 });
        const r1 = undoHistory(h);
        expect(r1.v).toBe(2);
        const r2 = undoHistory(h);
        expect(r2.v).toBe(1);
    });

    it('returns null when nothing to undo', () => {
        const h = createHistory();
        expect(undoHistory(h)).toBeNull();
    });

    it('redoes after undo', () => {
        const h = createHistory();
        pushSnapshot(h, { v: 1 });
        pushSnapshot(h, { v: 2 });
        undoHistory(h);
        const r = redoHistory(h);
        expect(r.v).toBe(2);
    });

    it('clears redo stack on new push', () => {
        const h = createHistory();
        pushSnapshot(h, { v: 1 });
        pushSnapshot(h, { v: 2 });
        undoHistory(h);
        expect(canRedoHistory(h)).toBe(true);
        pushSnapshot(h, { v: 99 });
        expect(canRedoHistory(h)).toBe(false);
    });

    it('caps history at MAX (80)', () => {
        const h = createHistory();
        for (let i = 0; i < 200; i++) pushSnapshot(h, { v: i });
        // current + past should be 80
        expect(h.past.length).toBeLessThanOrEqual(80);
    });
});
