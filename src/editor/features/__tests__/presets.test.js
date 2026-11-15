import { describe, it, expect, beforeEach } from 'vitest';
import { KeyframeManager } from '../../core/KeyframeManager';
import { PRESETS, applyPreset } from '../presets';

describe('presets', () => {
    let km;
    beforeEach(() => { km = new KeyframeManager(30, 2); });

    it('exports the expected preset count', () => {
        expect(PRESETS.length).toBeGreaterThanOrEqual(8);
    });

    it('every preset has id, name, icon, apply', () => {
        PRESETS.forEach(p => {
            expect(p.id).toBeDefined();
            expect(p.name).toBeDefined();
            expect(p.icon).toBeDefined();
            expect(typeof p.apply).toBe('function');
        });
    });

    it('fade-in creates opacity keyframes', () => {
        applyPreset('fade-in', km, 'layer1', 30, 2, 0, {});
        const kfs = km.getKeyframes('layer1', 'opacity');
        expect(kfs.length).toBeGreaterThanOrEqual(2);
        expect(kfs[0].value).toBe(0);
        expect(kfs[kfs.length - 1].value).toBe(1);
    });

    it('rotate-360 creates angle 0 → 360', () => {
        applyPreset('rotate-360', km, 'layer1', 30, 2, 0, { angle: 0 });
        const kfs = km.getKeyframes('layer1', 'angle');
        expect(kfs[0].value).toBe(0);
        expect(kfs[kfs.length - 1].value).toBe(360);
    });

    it('pulse creates 3 scale keyframes (start, mid, end)', () => {
        applyPreset('pulse', km, 'layer1', 30, 2, 0, { scaleX: 1, scaleY: 1 });
        const kfs = km.getKeyframes('layer1', 'scaleX');
        expect(kfs.length).toBeGreaterThanOrEqual(3);
        // Middle should be larger
        const mid = kfs[Math.floor(kfs.length / 2)];
        expect(mid.value).toBeGreaterThan(1);
    });

    it('unknown preset is a no-op', () => {
        applyPreset('nope', km, 'layer1', 30, 2, 0, {});
        expect(km.getKeyframes('layer1', 'opacity')).toHaveLength(0);
    });
});
