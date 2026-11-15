import { describe, it, expect } from 'vitest';
import { hexToRgb, hexToLottieColor, interpolateColor } from '../color';

describe('color utils', () => {
    it('hexToRgb parses 6-digit hex', () => {
        expect(hexToRgb('#ff0000')).toEqual({ r: 255, g: 0, b: 0 });
        expect(hexToRgb('#00ff00')).toEqual({ r: 0, g: 255, b: 0 });
        expect(hexToRgb('#0000ff')).toEqual({ r: 0, g: 0, b: 255 });
    });

    it('hexToRgb works without leading #', () => {
        expect(hexToRgb('ff0000')).toEqual({ r: 255, g: 0, b: 0 });
    });

    it('hexToRgb returns null on invalid input', () => {
        expect(hexToRgb('not-a-color')).toBeNull();
    });

    it('hexToLottieColor returns normalized RGBA', () => {
        const c = hexToLottieColor('#ff0000');
        expect(c[0]).toBeCloseTo(1, 3);
        expect(c[1]).toBeCloseTo(0, 3);
        expect(c[2]).toBeCloseTo(0, 3);
        expect(c[3]).toBe(1);
    });

    it('hexToLottieColor handles transparent', () => {
        expect(hexToLottieColor('transparent')).toEqual([0, 0, 0, 1]);
        expect(hexToLottieColor('')).toEqual([0, 0, 0, 1]);
    });

    it('interpolateColor at t=0 returns from', () => {
        expect(interpolateColor('#000000', '#ffffff', 0)).toBe('#000000');
    });

    it('interpolateColor at t=1 returns to', () => {
        expect(interpolateColor('#000000', '#ffffff', 1)).toBe('#ffffff');
    });

    it('interpolateColor at t=0.5 returns mid-gray', () => {
        const mid = interpolateColor('#000000', '#ffffff', 0.5);
        // round(255 * 0.5) = 128 = 0x80
        expect(mid.toLowerCase()).toBe('#808080');
    });
});
