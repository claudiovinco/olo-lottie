import { describe, it, expect } from 'vitest';
import { applyEasing, getEasingBezier } from '../easing';

describe('easing', () => {
    it('linear returns t as-is', () => {
        expect(applyEasing(0, 'linear')).toBe(0);
        expect(applyEasing(0.5, 'linear')).toBe(0.5);
        expect(applyEasing(1, 'linear')).toBe(1);
    });

    it('easeIn accelerates from 0', () => {
        expect(applyEasing(0.5, 'easeIn')).toBeLessThan(0.5);
    });

    it('easeOut decelerates near 1', () => {
        expect(applyEasing(0.5, 'easeOut')).toBeGreaterThan(0.5);
    });

    it('unknown easing falls back to linear', () => {
        expect(applyEasing(0.42, 'banana')).toBe(0.42);
    });

    it('getEasingBezier returns a default for unknown', () => {
        const b = getEasingBezier('banana');
        expect(b.i).toBeDefined();
        expect(b.o).toBeDefined();
    });

    it('linear bezier matches Lottie spec', () => {
        const b = getEasingBezier('linear');
        expect(b.i.x).toEqual([1]);
        expect(b.i.y).toEqual([1]);
    });
});
