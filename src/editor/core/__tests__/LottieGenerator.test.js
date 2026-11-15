import { describe, it, expect, beforeEach } from 'vitest';
import { KeyframeManager } from '../KeyframeManager';
import { LottieGenerator } from '../LottieGenerator';

function fakeRect(opts = {}) {
    const base = {
        type: 'rect',
        width: 100, height: 80,
        left: 50, top: 40,
        scaleX: 1, scaleY: 1, angle: 0, opacity: 1,
        fill: '#ff0000', stroke: '', strokeWidth: 0,
        getCenterPoint() {
            return {
                x: (this.left || 0) + (this.width || 0) * (this.scaleX || 1) / 2,
                y: (this.top || 0) + (this.height || 0) * (this.scaleY || 1) / 2,
            };
        },
    };
    return Object.assign(base, opts);
}

describe('LottieGenerator', () => {
    let km, gen;
    beforeEach(() => {
        km = new KeyframeManager(30, 3);
        gen = new LottieGenerator(km);
    });

    it('returns a valid Lottie shell', () => {
        const json = gen.generate([], 800, 600);
        expect(json.v).toBe('5.7.4');
        expect(json.fr).toBe(30);
        expect(json.w).toBe(800);
        expect(json.h).toBe(600);
        expect(json.layers).toEqual([]);
    });

    it('converts a single rect layer', () => {
        const layer = {
            id: 'l1', name: 'Box', type: 'rect',
            fabricObject: fakeRect(),
        };
        const json = gen.generate([layer], 800, 600);
        expect(json.layers).toHaveLength(1);
        const lottieLayer = json.layers[0];
        expect(lottieLayer.ty).toBe(4);
        expect(lottieLayer.nm).toBe('Box');
        expect(lottieLayer.shapes).toHaveLength(1);
    });

    it('skips layers without fabricObject', () => {
        const json = gen.generate([{ id: 'l1', name: 'Empty', type: 'rect' }], 800, 600);
        expect(json.layers).toHaveLength(0);
    });

    it('builds animated opacity when keyframes exist', () => {
        const layer = { id: 'l1', name: 'A', type: 'rect', fabricObject: fakeRect() };
        km.addKeyframe('l1', 'opacity', 0, 0, 'linear');
        km.addKeyframe('l1', 'opacity', 30, 1, 'linear');
        const json = gen.generate([layer], 800, 600);
        expect(json.layers[0].ks.o.a).toBe(1);
        expect(json.layers[0].ks.o.k).toHaveLength(2);
    });

    it('builds static opacity when no keyframes', () => {
        const layer = { id: 'l1', name: 'A', type: 'rect', fabricObject: fakeRect() };
        const json = gen.generate([layer], 800, 600);
        expect(json.layers[0].ks.o.a).toBe(0);
        expect(json.layers[0].ks.o.k).toBe(100);
    });

    it('parents child to parent index', () => {
        const a = { id: 'a', name: 'A', type: 'rect', fabricObject: fakeRect() };
        const b = { id: 'b', name: 'B', type: 'rect', fabricObject: fakeRect(), parentId: 'a' };
        const json = gen.generate([a, b], 800, 600);
        // Layers iterate in reverse: b first
        const bLayer = json.layers.find(l => l.nm === 'B');
        expect(bLayer.parent).toBeDefined();
    });
});
