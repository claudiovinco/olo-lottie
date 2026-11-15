import { describe, it, expect, beforeEach } from 'vitest';
import { KeyframeManager } from '../KeyframeManager';

describe('KeyframeManager', () => {
    let km;
    beforeEach(() => { km = new KeyframeManager(30, 3); });

    it('initializes with correct totalFrames', () => {
        expect(km.totalFrames).toBe(90);
    });

    it('updates totalFrames when fps changes', () => {
        km.setFps(60);
        expect(km.totalFrames).toBe(180);
    });

    it('updates totalFrames when duration changes', () => {
        km.setDuration(5);
        expect(km.totalFrames).toBe(150);
    });

    it('clamps currentFrame when duration shrinks', () => {
        km.setCurrentFrame(80);
        km.setDuration(2); // 60 frames total
        expect(km.currentFrame).toBeLessThanOrEqual(60);
    });

    it('adds and retrieves keyframes', () => {
        km.addKeyframe('layer1', 'opacity', 0, 0);
        km.addKeyframe('layer1', 'opacity', 30, 1);
        const kfs = km.getKeyframes('layer1', 'opacity');
        expect(kfs).toHaveLength(2);
        expect(kfs[0].frame).toBe(0);
        expect(kfs[1].frame).toBe(30);
    });

    it('replaces keyframe at same frame', () => {
        km.addKeyframe('layer1', 'opacity', 10, 0.5);
        km.addKeyframe('layer1', 'opacity', 10, 0.8);
        const kfs = km.getKeyframes('layer1', 'opacity');
        expect(kfs).toHaveLength(1);
        expect(kfs[0].value).toBe(0.8);
    });

    it('removes a keyframe', () => {
        km.addKeyframe('layer1', 'opacity', 0, 0);
        km.addKeyframe('layer1', 'opacity', 30, 1);
        km.removeKeyframe('layer1', 'opacity', 0);
        const kfs = km.getKeyframes('layer1', 'opacity');
        expect(kfs).toHaveLength(1);
        expect(kfs[0].frame).toBe(30);
    });

    it('removes all keyframes for a layer', () => {
        km.addKeyframe('layer1', 'opacity', 0, 0);
        km.addKeyframe('layer1', 'left', 0, 100);
        km.removeAllKeyframes('layer1');
        expect(km.getKeyframes('layer1', 'opacity')).toHaveLength(0);
        expect(km.getKeyframes('layer1', 'left')).toHaveLength(0);
    });

    it('returns null for layer with no keyframes', () => {
        expect(km.getValueAtFrame('layer1', 'opacity', 0)).toBeNull();
    });

    it('returns exact value at keyframe frame', () => {
        km.addKeyframe('layer1', 'opacity', 0, 0);
        km.addKeyframe('layer1', 'opacity', 30, 1);
        expect(km.getValueAtFrame('layer1', 'opacity', 0)).toBe(0);
        expect(km.getValueAtFrame('layer1', 'opacity', 30)).toBe(1);
    });

    it('clamps to first keyframe before start', () => {
        km.addKeyframe('layer1', 'opacity', 10, 0.5);
        km.addKeyframe('layer1', 'opacity', 30, 1);
        expect(km.getValueAtFrame('layer1', 'opacity', 0)).toBe(0.5);
    });

    it('clamps to last keyframe after end', () => {
        km.addKeyframe('layer1', 'opacity', 10, 0.5);
        km.addKeyframe('layer1', 'opacity', 30, 1);
        expect(km.getValueAtFrame('layer1', 'opacity', 60)).toBe(1);
    });

    it('linearly interpolates between two keyframes', () => {
        km.addKeyframe('layer1', 'opacity', 0, 0, 'linear');
        km.addKeyframe('layer1', 'opacity', 100, 1, 'linear');
        expect(km.getValueAtFrame('layer1', 'opacity', 50)).toBeCloseTo(0.5, 3);
        expect(km.getValueAtFrame('layer1', 'opacity', 25)).toBeCloseTo(0.25, 3);
    });

    it('uses cache for repeated queries', () => {
        km.addKeyframe('layer1', 'opacity', 0, 0, 'linear');
        km.addKeyframe('layer1', 'opacity', 100, 1, 'linear');
        const v1 = km.getValueAtFrame('layer1', 'opacity', 50);
        const v2 = km.getValueAtFrame('layer1', 'opacity', 50);
        expect(v1).toBe(v2);
    });

    it('invalidates cache on addKeyframe', () => {
        km.addKeyframe('layer1', 'opacity', 0, 0, 'linear');
        km.addKeyframe('layer1', 'opacity', 100, 1, 'linear');
        km.getValueAtFrame('layer1', 'opacity', 50);
        km.addKeyframe('layer1', 'opacity', 50, 0.7, 'linear');
        expect(km.getValueAtFrame('layer1', 'opacity', 50)).toBe(0.7);
    });

    it('hasKeyframeAt detects exact frame', () => {
        km.addKeyframe('layer1', 'opacity', 30, 0.5);
        expect(km.hasKeyframeAt('layer1', 'opacity', 30)).toBe(true);
        expect(km.hasKeyframeAt('layer1', 'opacity', 31)).toBe(false);
    });

    it('serializes and restores keyframes via JSON', () => {
        km.addKeyframe('layer1', 'opacity', 0, 0);
        km.addKeyframe('layer1', 'opacity', 30, 1);
        const data = km.toJSON();
        const km2 = new KeyframeManager();
        km2.fromJSON(data);
        expect(km2.fps).toBe(30);
        expect(km2.duration).toBe(3);
        expect(km2.getKeyframes('layer1', 'opacity')).toHaveLength(2);
    });

    it('notifies subscribers on changes', () => {
        let count = 0;
        const off = km.subscribe(() => count++);
        km.addKeyframe('layer1', 'opacity', 0, 0);
        km.removeKeyframe('layer1', 'opacity', 0);
        km.setFps(60);
        expect(count).toBe(3);
        off();
        km.addKeyframe('layer1', 'opacity', 0, 0);
        expect(count).toBe(3);
    });

    it('bumps snapshot version on change', () => {
        const v0 = km.getSnapshotVersion();
        km.addKeyframe('layer1', 'opacity', 0, 0);
        expect(km.getSnapshotVersion()).toBeGreaterThan(v0);
    });

    it('handles binary search on large keyframe set efficiently', () => {
        for (let i = 0; i <= 100; i += 5) {
            km.addKeyframe('layer1', 'opacity', i, i / 100);
        }
        expect(km.getValueAtFrame('layer1', 'opacity', 50)).toBeCloseTo(0.5, 3);
        expect(km.getValueAtFrame('layer1', 'opacity', 25)).toBeCloseTo(0.25, 3);
    });
});
