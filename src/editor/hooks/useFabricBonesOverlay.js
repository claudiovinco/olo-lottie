import { useEffect } from 'react';

/**
 * Draws ALL overlays above Fabric canvas:
 *   1. Grid (showGrid)
 *   2. Onion skin (showOnionSkin)
 *   3. Snap guides (set externally via snapGuidesRef)
 *   4. Bones lines + parent joints
 *   5. Anchor crosshairs
 * Plus handles anchor dragging.
 */
export default function useFabricBonesOverlay({
    fabricCanvasRef,
    bonesCanvasRef,
    bonesDrawRef,
    layersRef,
    showBonesRef,
    selectedLayerIdsRef,
    showGridRef,
    gridSizeRef,
    showOnionSkinRef,
    onionFrameRef, // { frame, fps, duration }
    keyframeManager,
    snapGuidesRef, // { current: [{type:'v',x}|{type:'h',y}] }
    dispatch,
    ready,
}) {
    useEffect(() => {
        if (!ready) return;
        const canvas = fabricCanvasRef.current;
        if (!canvas) return;

        const isDraggingAnchorRef = { current: false, layerId: null };

        function toScreen(x, y) {
            const vpt = canvas.viewportTransform;
            const fabricX = x * vpt[0] + vpt[4];
            const fabricY = y * vpt[3] + vpt[5];
            if (!bonesCanvasRef.current || !canvas.lowerCanvasEl) return { x: fabricX, y: fabricY };
            const bonesRect = bonesCanvasRef.current.getBoundingClientRect();
            const fabricRect = canvas.lowerCanvasEl.getBoundingClientRect();
            return {
                x: fabricX + (fabricRect.left - bonesRect.left),
                y: fabricY + (fabricRect.top - bonesRect.top),
            };
        }

        function getAnchorWorld(layer) {
            const obj = layer.fabricObject;
            if (!obj) return null;
            const ax = layer.anchorX || 0;
            const ay = layer.anchorY || 0;
            const sx = obj.scaleX || 1;
            const sy = obj.scaleY || 1;
            const w = obj.width || 0;
            const h = obj.height || 0;
            const cx = ax - w * sx / 2;
            const cy = ay - h * sy / 2;
            const rad = ((obj.angle || 0) * Math.PI) / 180;
            const cos = Math.cos(rad);
            const sin = Math.sin(rad);
            const rx = cx * cos - cy * sin;
            const ry = cx * sin + cy * cos;
            const center = obj.getCenterPoint();
            return { x: center.x + rx, y: center.y + ry };
        }

        function worldToAnchor(obj, worldX, worldY) {
            const center = obj.getCenterPoint();
            const dx = worldX - center.x;
            const dy = worldY - center.y;
            const rad = -((obj.angle || 0) * Math.PI) / 180;
            const cos = Math.cos(rad);
            const sin = Math.sin(rad);
            const localX = dx * cos - dy * sin;
            const localY = dx * sin + dy * cos;
            const sx = obj.scaleX || 1;
            const sy = obj.scaleY || 1;
            const w = obj.width || 0;
            const h = obj.height || 0;
            return { x: localX + w * sx / 2, y: localY + h * sy / 2 };
        }

        function drawGrid(ctx, w, h) {
            if (!showGridRef.current) return;
            const size = gridSizeRef.current || 20;
            const fw = canvas.getWidth();
            const fh = canvas.getHeight();
            const vpt = canvas.viewportTransform;
            const lower = canvas.lowerCanvasEl;
            if (!lower) return;
            const bonesRect = bonesCanvasRef.current.getBoundingClientRect();
            const fabricRect = lower.getBoundingClientRect();
            const offX = fabricRect.left - bonesRect.left;
            const offY = fabricRect.top - bonesRect.top;
            ctx.save();
            // Minor grid lines
            ctx.strokeStyle = 'rgba(180, 180, 200, 0.18)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            for (let x = 0; x <= fw; x += size) {
                const sx = Math.floor(x * vpt[0] + vpt[4] + offX) + 0.5;
                ctx.moveTo(sx, offY);
                ctx.lineTo(sx, offY + fh * vpt[3]);
            }
            for (let y = 0; y <= fh; y += size) {
                const sy = Math.floor(y * vpt[3] + vpt[5] + offY) + 0.5;
                ctx.moveTo(offX, sy);
                ctx.lineTo(offX + fw * vpt[0], sy);
            }
            ctx.stroke();
            // Major grid (every 5 cells)
            ctx.strokeStyle = 'rgba(180, 180, 200, 0.32)';
            ctx.beginPath();
            const major = size * 5;
            for (let x = 0; x <= fw; x += major) {
                const sx = Math.floor(x * vpt[0] + vpt[4] + offX) + 0.5;
                ctx.moveTo(sx, offY);
                ctx.lineTo(sx, offY + fh * vpt[3]);
            }
            for (let y = 0; y <= fh; y += major) {
                const sy = Math.floor(y * vpt[3] + vpt[5] + offY) + 0.5;
                ctx.moveTo(offX, sy);
                ctx.lineTo(offX + fw * vpt[0], sy);
            }
            ctx.stroke();
            ctx.restore();
        }

        function drawOnion(ctx) {
            if (!showOnionSkinRef.current || !onionFrameRef.current) return;
            const { frame, fps, duration } = onionFrameRef.current;
            const totalFrames = Math.round(fps * duration);
            const offsets = [-2, -1, 1, 2];
            const meta = { '-2': { a: 0.10, c: '#fb7185' }, '-1': { a: 0.22, c: '#fb7185' }, '1': { a: 0.22, c: '#4ade80' }, '2': { a: 0.10, c: '#4ade80' } };
            offsets.forEach(off => {
                const f = frame + off;
                if (f < 0 || f > totalFrames) return;
                ctx.save();
                ctx.globalAlpha = meta[off].a;
                ctx.strokeStyle = meta[off].c;
                ctx.lineWidth = 1.5;
                layersRef.current.forEach(layer => {
                    const obj = layer.fabricObject;
                    if (!obj || layer.visible === false) return;
                    const left = keyframeManager.getValueAtFrame(layer.id, 'left', f) ?? obj.left ?? 0;
                    const top = keyframeManager.getValueAtFrame(layer.id, 'top', f) ?? obj.top ?? 0;
                    const sx = keyframeManager.getValueAtFrame(layer.id, 'scaleX', f) ?? obj.scaleX ?? 1;
                    const sy = keyframeManager.getValueAtFrame(layer.id, 'scaleY', f) ?? obj.scaleY ?? 1;
                    const angle = keyframeManager.getValueAtFrame(layer.id, 'angle', f) ?? obj.angle ?? 0;
                    const w = (obj.width || 0) * sx;
                    const h = (obj.height || 0) * sy;
                    const cx = left + w / 2;
                    const cy = top + h / 2;
                    const center = toScreen(cx, cy);
                    const vpt = canvas.viewportTransform;
                    ctx.save();
                    ctx.translate(center.x, center.y);
                    ctx.rotate((angle * Math.PI) / 180);
                    const ww = w * vpt[0];
                    const hh = h * vpt[3];
                    ctx.strokeRect(-ww / 2, -hh / 2, ww, hh);
                    ctx.restore();
                });
                ctx.restore();
            });
        }

        function drawSnapGuides(ctx) {
            const guides = snapGuidesRef?.current;
            if (!guides || guides.length === 0) return;
            ctx.save();
            ctx.strokeStyle = '#fb7185';
            ctx.lineWidth = 1;
            ctx.setLineDash([4, 4]);
            const ovW = bonesCanvasRef.current.width;
            const ovH = bonesCanvasRef.current.height;
            guides.forEach(g => {
                ctx.beginPath();
                if (g.type === 'v') {
                    const pt = toScreen(g.x, 0);
                    ctx.moveTo(pt.x, 0);
                    ctx.lineTo(pt.x, ovH);
                } else {
                    const pt = toScreen(0, g.y);
                    ctx.moveTo(0, pt.y);
                    ctx.lineTo(ovW, pt.y);
                }
                ctx.stroke();
            });
            ctx.restore();
        }

        function drawBones(ctx) {
            if (!showBonesRef.current) return;
            const layers = layersRef.current;
            const selIds = new Set(selectedLayerIdsRef.current || []);
            layers.forEach(layer => {
                const obj = layer.fabricObject;
                if (!obj || layer.visible === false) return;
                const center = obj.getCenterPoint();
                const cs = toScreen(center.x, center.y);
                ctx.beginPath();
                ctx.arc(cs.x, cs.y, 2.5, 0, Math.PI * 2);
                ctx.fillStyle = 'rgba(150, 150, 165, 0.4)';
                ctx.fill();
                const anchor = getAnchorWorld(layer);
                const as = toScreen(anchor.x, anchor.y);
                const isSel = selIds.has(layer.id);
                const hasCustom = layer.anchorX || layer.anchorY;
                if (hasCustom || isSel) {
                    const size = isSel ? 12 : 8;
                    ctx.save();
                    ctx.strokeStyle = 'rgba(0,0,0,0.5)';
                    ctx.lineWidth = isSel ? 3 : 2;
                    ctx.beginPath();
                    ctx.moveTo(as.x - size, as.y); ctx.lineTo(as.x + size, as.y);
                    ctx.moveTo(as.x, as.y - size); ctx.lineTo(as.x, as.y + size);
                    ctx.stroke();
                    ctx.beginPath(); ctx.arc(as.x, as.y, size, 0, Math.PI * 2); ctx.stroke();
                    ctx.strokeStyle = isSel ? '#7c93ff' : 'rgba(124,147,255,0.6)';
                    ctx.lineWidth = isSel ? 2 : 1.2;
                    ctx.beginPath();
                    ctx.moveTo(as.x - size, as.y); ctx.lineTo(as.x + size, as.y);
                    ctx.moveTo(as.x, as.y - size); ctx.lineTo(as.x, as.y + size);
                    ctx.stroke();
                    ctx.beginPath(); ctx.arc(as.x, as.y, size, 0, Math.PI * 2); ctx.stroke();
                    ctx.beginPath(); ctx.arc(as.x, as.y, isSel ? 4 : 3, 0, Math.PI * 2);
                    ctx.fillStyle = isSel ? '#7c93ff' : 'rgba(124,147,255,0.7)';
                    ctx.fill();
                    ctx.restore();
                }
            });
            layers.forEach(layer => {
                if (!layer.parentId) return;
                const parent = layers.find(l => l.id === layer.parentId);
                if (!parent) return;
                const cA = getAnchorWorld(layer);
                const pA = getAnchorWorld(parent);
                if (!cA || !pA) return;
                const cs = toScreen(cA.x, cA.y);
                const ps = toScreen(pA.x, pA.y);
                ctx.save();
                const dx = cs.x - ps.x;
                const dy = cs.y - ps.y;
                const len = Math.sqrt(dx * dx + dy * dy);
                if (len > 2) {
                    const nx = -dy / len * 4;
                    const ny = dx / len * 4;
                    ctx.fillStyle = 'rgba(251,146,60,0.25)';
                    ctx.strokeStyle = 'rgba(251,146,60,0.7)';
                    ctx.lineWidth = 1.5;
                    ctx.beginPath();
                    ctx.moveTo(ps.x, ps.y);
                    ctx.lineTo(cs.x + nx, cs.y + ny);
                    ctx.lineTo(cs.x, cs.y);
                    ctx.lineTo(cs.x - nx, cs.y - ny);
                    ctx.closePath();
                    ctx.fill();
                    ctx.stroke();
                }
                [ps, cs].forEach((pt, i) => {
                    ctx.beginPath(); ctx.arc(pt.x, pt.y, i === 0 ? 4 : 3, 0, Math.PI * 2);
                    ctx.fillStyle = i === 0 ? 'rgba(251,146,60,0.9)' : 'rgba(251,146,60,0.7)';
                    ctx.fill();
                    ctx.strokeStyle = '#14141b';
                    ctx.lineWidth = 1;
                    ctx.stroke();
                });
                ctx.restore();
            });
        }

        const drawAll = () => {
            const bc = bonesCanvasRef.current;
            if (!bc) return;
            const ctx = bc.getContext('2d');
            if (!ctx) return;
            const w = bc.width;
            const h = bc.height;
            ctx.clearRect(0, 0, w, h);
            drawGrid(ctx, w, h);
            drawOnion(ctx);
            drawSnapGuides(ctx);
            drawBones(ctx);
        };

        canvas.on('after:render', drawAll);
        bonesDrawRef.current = drawAll;

        // Anchor dragging
        const onDownBefore = (e) => {
            if (!showBonesRef.current) return;
            const selIds = selectedLayerIdsRef.current;
            if (!selIds || selIds.length !== 1) return;
            const selLayer = layersRef.current.find(l => l.id === selIds[0]);
            if (!selLayer?.fabricObject) return;
            const pointer = canvas.getScenePoint(e.e);
            const anchor = getAnchorWorld(selLayer);
            if (!anchor) return;
            const dist = Math.sqrt((pointer.x - anchor.x) ** 2 + (pointer.y - anchor.y) ** 2);
            const threshold = 12 / (canvas.viewportTransform[0] || 1);
            if (dist < threshold) {
                isDraggingAnchorRef.current = true;
                isDraggingAnchorRef.layerId = selIds[0];
                e.e.stopPropagation();
                canvas.selection = false;
                selLayer.fabricObject.selectable = false;
            }
        };
        const onMove = (e) => {
            if (!isDraggingAnchorRef.current) return;
            const layerId = isDraggingAnchorRef.layerId;
            const layer = layersRef.current.find(l => l.id === layerId);
            if (!layer?.fabricObject) return;
            const pointer = canvas.getScenePoint(e.e);
            const local = worldToAnchor(layer.fabricObject, pointer.x, pointer.y);
            dispatch({
                type: 'SET_ANCHOR',
                payload: { id: layerId, anchorX: Math.round(local.x), anchorY: Math.round(local.y) },
                meta: { skipHistory: true },
            });
            canvas.requestRenderAll();
        };
        const onUp = () => {
            if (isDraggingAnchorRef.current) {
                const layerId = isDraggingAnchorRef.layerId;
                const layer = layersRef.current.find(l => l.id === layerId);
                if (layer?.fabricObject) layer.fabricObject.selectable = true;
                canvas.selection = true;
                isDraggingAnchorRef.current = false;
                isDraggingAnchorRef.layerId = null;
            }
        };
        canvas.on('mouse:down:before', onDownBefore);
        canvas.on('mouse:move', onMove);
        canvas.on('mouse:up', onUp);

        return () => {
            canvas.off('after:render', drawAll);
            canvas.off('mouse:down:before', onDownBefore);
            canvas.off('mouse:move', onMove);
            canvas.off('mouse:up', onUp);
        };
    }, [ready]);
}
