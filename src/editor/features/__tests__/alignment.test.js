import { describe, it, expect, vi } from 'vitest';
import { alignObjects, distributeObjects } from '../alignment';

function fakeObj(x, y, w, h) {
    return {
        left: x, top: y,
        getBoundingRect() { return { left: x, top: y, width: w, height: h }; },
        setCoords: vi.fn(),
        fire: vi.fn(),
    };
}

function fakeCanvas() {
    return { requestRenderAll: vi.fn(), fire: vi.fn() };
}

describe('alignment', () => {
    it('aligns left edges to the leftmost object', () => {
        const o1 = fakeObj(10, 0, 50, 50);
        const o2 = fakeObj(30, 0, 50, 50);
        const o3 = fakeObj(20, 0, 50, 50);
        alignObjects(fakeCanvas(), [{ fabricObject: o1 }, { fabricObject: o2 }, { fabricObject: o3 }], 'left');
        expect(o1.left).toBe(10);
        expect(o2.left).toBe(10);
        expect(o3.left).toBe(10);
    });

    it('aligns top edges', () => {
        const o1 = fakeObj(0, 10, 50, 50);
        const o2 = fakeObj(0, 30, 50, 50);
        alignObjects(fakeCanvas(), [{ fabricObject: o1 }, { fabricObject: o2 }], 'top');
        expect(o1.top).toBe(10);
        expect(o2.top).toBe(10);
    });

    it('centers horizontally on the bounding box center', () => {
        const o1 = fakeObj(0, 0, 100, 50);
        const o2 = fakeObj(50, 0, 100, 50);
        // bbox: left=0, right=150, center=75
        alignObjects(fakeCanvas(), [{ fabricObject: o1 }, { fabricObject: o2 }], 'centerH');
        // o1 center should be 75 → left should be 25
        expect(o1.left).toBe(25);
        expect(o2.left).toBe(25);
    });

    it('distributes objects evenly horizontally', () => {
        // first at 0, last at 200, middle should land at 100
        const o1 = fakeObj(0, 0, 20, 20);
        const o2 = fakeObj(70, 0, 20, 20);
        const o3 = fakeObj(200, 0, 20, 20);
        distributeObjects(fakeCanvas(), [{ fabricObject: o1 }, { fabricObject: o2 }, { fabricObject: o3 }], 'horizontal');
        // o1 and o3 unchanged
        expect(o1.left).toBe(0);
        expect(o3.left).toBe(200);
        // o1 center=10, o3 center=210; step=(210-10)/2=100; o2 target center=110; width 20 -> left=100
        expect(o2.left).toBe(100);
    });

    it('does nothing with single object', () => {
        const o = fakeObj(10, 10, 50, 50);
        alignObjects(fakeCanvas(), [{ fabricObject: o }], 'left');
        expect(o.left).toBe(10);
    });

    it('distribute does nothing with fewer than 3 objects', () => {
        const o1 = fakeObj(0, 0, 20, 20);
        const o2 = fakeObj(100, 0, 20, 20);
        distributeObjects(fakeCanvas(), [{ fabricObject: o1 }, { fabricObject: o2 }], 'horizontal');
        expect(o1.left).toBe(0);
        expect(o2.left).toBe(100);
    });
});
