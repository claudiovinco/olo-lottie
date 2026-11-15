/**
 * Animation presets — quickly add keyframes to a layer
 */

export const PRESETS = [
    {
        id: 'fade-in',
        name: 'Fade In',
        icon: 'eye',
        description: 'Opacity 0 → 100',
        apply(km, layerId, totalFrames, startFrame = 0) {
            km.addKeyframe(layerId, 'opacity', startFrame, 0, 'easeOut');
            km.addKeyframe(layerId, 'opacity', startFrame + totalFrames, 1, 'easeOut');
        },
    },
    {
        id: 'fade-out',
        name: 'Fade Out',
        icon: 'eye-off',
        description: 'Opacity 100 → 0',
        apply(km, layerId, totalFrames, startFrame = 0) {
            km.addKeyframe(layerId, 'opacity', startFrame, 1, 'easeIn');
            km.addKeyframe(layerId, 'opacity', startFrame + totalFrames, 0, 'easeIn');
        },
    },
    {
        id: 'slide-in-left',
        name: 'Slide In Left',
        icon: 'arrow-right',
        description: 'Enter from left',
        apply(km, layerId, totalFrames, startFrame, obj) {
            const startLeft = (obj?.left ?? 0) - 200;
            const endLeft = obj?.left ?? 0;
            km.addKeyframe(layerId, 'left', startFrame, startLeft, 'easeOut');
            km.addKeyframe(layerId, 'left', startFrame + totalFrames, endLeft, 'easeOut');
            km.addKeyframe(layerId, 'opacity', startFrame, 0, 'easeOut');
            km.addKeyframe(layerId, 'opacity', startFrame + totalFrames, 1, 'easeOut');
        },
    },
    {
        id: 'slide-in-right',
        name: 'Slide In Right',
        icon: 'arrow-right',
        description: 'Enter from right',
        apply(km, layerId, totalFrames, startFrame, obj) {
            const startLeft = (obj?.left ?? 0) + 200;
            const endLeft = obj?.left ?? 0;
            km.addKeyframe(layerId, 'left', startFrame, startLeft, 'easeOut');
            km.addKeyframe(layerId, 'left', startFrame + totalFrames, endLeft, 'easeOut');
            km.addKeyframe(layerId, 'opacity', startFrame, 0, 'easeOut');
            km.addKeyframe(layerId, 'opacity', startFrame + totalFrames, 1, 'easeOut');
        },
    },
    {
        id: 'scale-up',
        name: 'Scale Up',
        icon: 'maximize',
        description: 'Scale 0 → 1',
        apply(km, layerId, totalFrames, startFrame, obj) {
            const sx = obj?.scaleX ?? 1;
            const sy = obj?.scaleY ?? 1;
            km.addKeyframe(layerId, 'scaleX', startFrame, 0, 'easeOut');
            km.addKeyframe(layerId, 'scaleY', startFrame, 0, 'easeOut');
            km.addKeyframe(layerId, 'scaleX', startFrame + totalFrames, sx, 'easeOut');
            km.addKeyframe(layerId, 'scaleY', startFrame + totalFrames, sy, 'easeOut');
        },
    },
    {
        id: 'rotate-360',
        name: 'Rotate 360°',
        icon: 'refresh',
        description: 'Full spin',
        apply(km, layerId, totalFrames, startFrame, obj) {
            const a = obj?.angle ?? 0;
            km.addKeyframe(layerId, 'angle', startFrame, a, 'linear');
            km.addKeyframe(layerId, 'angle', startFrame + totalFrames, a + 360, 'linear');
        },
    },
    {
        id: 'pulse',
        name: 'Pulse',
        icon: 'sparkles',
        description: 'Bounce scale',
        apply(km, layerId, totalFrames, startFrame, obj) {
            const sx = obj?.scaleX ?? 1;
            const sy = obj?.scaleY ?? 1;
            const mid = Math.floor(totalFrames / 2);
            km.addKeyframe(layerId, 'scaleX', startFrame, sx, 'easeInOut');
            km.addKeyframe(layerId, 'scaleY', startFrame, sy, 'easeInOut');
            km.addKeyframe(layerId, 'scaleX', startFrame + mid, sx * 1.15, 'easeInOut');
            km.addKeyframe(layerId, 'scaleY', startFrame + mid, sy * 1.15, 'easeInOut');
            km.addKeyframe(layerId, 'scaleX', startFrame + totalFrames, sx, 'easeInOut');
            km.addKeyframe(layerId, 'scaleY', startFrame + totalFrames, sy, 'easeInOut');
        },
    },
    {
        id: 'shake',
        name: 'Shake',
        icon: 'alert-triangle',
        description: 'Quick wobble',
        apply(km, layerId, totalFrames, startFrame, obj) {
            const a = obj?.angle ?? 0;
            const steps = 8;
            for (let i = 0; i <= steps; i++) {
                const t = startFrame + Math.round((totalFrames * i) / steps);
                const offset = i === 0 || i === steps ? 0 : (i % 2 === 0 ? 8 : -8);
                km.addKeyframe(layerId, 'angle', t, a + offset, 'easeInOut');
            }
        },
    },
    {
        id: 'bounce-in',
        name: 'Bounce In',
        icon: 'arrow-down-up',
        description: 'Drop into place',
        apply(km, layerId, totalFrames, startFrame, obj) {
            const t = obj?.top ?? 0;
            km.addKeyframe(layerId, 'top', startFrame, t - 200, 'easeIn');
            km.addKeyframe(layerId, 'top', startFrame + Math.floor(totalFrames * 0.7), t + 10, 'easeOut');
            km.addKeyframe(layerId, 'top', startFrame + totalFrames, t, 'easeOut');
        },
    },
];

export function applyPreset(presetId, km, layerId, fps, duration, currentFrame, obj) {
    const preset = PRESETS.find(p => p.id === presetId);
    if (!preset) return;
    const frames = Math.round(fps * duration * 0.5);
    preset.apply(km, layerId, frames, currentFrame, obj);
}
