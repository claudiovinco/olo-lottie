import { useEffect } from 'react';

/**
 * Draws grid + onion skin overlays on the bones canvas (which acts as our overlay layer).
 */
export default function useCanvasOverlays({
    fabricCanvasRef, overlayRef, drawHookRef, state, keyframeManager, layersRef,
}) {
    useEffect(() => {
        if (!drawHookRef) return;
        const canvas = fabricCanvasRef.current;
        if (!canvas) return;

        const draw = () => {
            const ov = overlayRef.current;
            if (!ov) return;
            const ctx = ov.getContext('2d');
            if (!ctx) return;

            // Find Fabric's lower canvas offset relative to overlay
            const lower = canvas.lowerCanvasEl;
            if (!lower) return;
            const ovRect = ov.getBoundingClientRect();
            const fabricRect = lower.getBoundingClientRect();
            const offX = fabricRect.left - ovRect.left;
            const offY = fabricRect.top - ovRect.top;
            const vpt = canvas.viewportTransform;

            // Don't clear here — bones overlay calls clearRect first in its drawBones.
            // We piggyback: bones drawHook will call us if registered.

            // GRID
            if (state.showGrid) {
                const size = state.gridSize || 20;
                const w = canvas.getWidth();
                const h = canvas.getHeight();
                ctx.save();
                ctx.strokeStyle = 'rgba(180, 180, 200, 0.12)';
                ctx.lineWidth = 1;
                ctx.beginPath();
                for (let x = 0; x <= w; x += size) {
                    const sx = x * vpt[0] + vpt[4] + offX;
                    ctx.moveTo(sx, offY);
                    ctx.lineTo(sx, offY + h * vpt[3]);
                }
                for (let y = 0; y <= h; y += size) {
                    const sy = y * vpt[3] + vpt[5] + offY;
                    ctx.moveTo(offX, sy);
                    ctx.lineTo(offX + w * vpt[0], sy);
                }
                ctx.stroke();
                ctx.restore();
            }

            // ONION SKIN — draw silhouettes of layers at currentFrame±1, ±2
            if (state.showOnionSkin) {
                const offsets = [-2, -1, 1, 2];
                const alphas = { '-2': 0.10, '-1': 0.20, '1': 0.20, '2': 0.10 };
                const colors = { '-2': '#fb7185', '-1': '#fb7185', '1': '#4ade80', '2': '#4ade80' };
                offsets.forEach(off => {
                    const f = state.currentFrame + off;
                    if (f < 0 || f > Math.round(state.fps * state.duration)) return;
                    ctx.save();
                    ctx.globalAlpha = alphas[off];
                    ctx.strokeStyle = colors[off];
                    ctx.fillStyle = colors[off];
                    ctx.lineWidth = 1;
                    layersRef.current.forEach(layer => {
                        const obj = layer.fabricObject;
                        if (!obj || layer.visible === false) return;

                        // Get keyframed left/top/scale/angle at frame f
                        const left = keyframeManager.getValueAtFrame(layer.id, 'left', f) ?? obj.left ?? 0;
                        const top = keyframeManager.getValueAtFrame(layer.id, 'top', f) ?? obj.top ?? 0;
                        const sx = keyframeManager.getValueAtFrame(layer.id, 'scaleX', f) ?? obj.scaleX ?? 1;
                        const sy = keyframeManager.getValueAtFrame(layer.id, 'scaleY', f) ?? obj.scaleY ?? 1;
                        const angle = keyframeManager.getValueAtFrame(layer.id, 'angle', f) ?? obj.angle ?? 0;
                        const w = (obj.width || 0) * sx;
                        const h = (obj.height || 0) * sy;

                        ctx.save();
                        const cx = left + w / 2;
                        const cy = top + h / 2;
                        const sx2 = cx * vpt[0] + vpt[4] + offX;
                        const sy2 = cy * vpt[3] + vpt[5] + offY;
                        ctx.translate(sx2, sy2);
                        ctx.rotate((angle * Math.PI) / 180);
                        const ww = w * vpt[0];
                        const hh = h * vpt[3];
                        ctx.strokeRect(-ww / 2, -hh / 2, ww, hh);
                        ctx.restore();
                    });
                    ctx.restore();
                });
            }
        };

        drawHookRef.current = draw;
    }, [state.showGrid, state.showOnionSkin, state.gridSize, state.currentFrame, state.fps, state.duration, fabricCanvasRef.current]);
}
