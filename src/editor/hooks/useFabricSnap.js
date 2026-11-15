import { useEffect } from 'react';

/**
 * Snap to grid and snap to other objects.
 * Hooks into object:moving to align edges/centers.
 * Writes the active guides into snapGuidesRef.current — the bones overlay reads them and draws.
 */
export default function useFabricSnap({
    fabricCanvasRef, snapToGridRef, snapToObjectsRef, gridSizeRef, layersRef,
    snapGuidesRef, ready,
}) {
    useEffect(() => {
        if (!ready) return;
        const canvas = fabricCanvasRef.current;
        if (!canvas) return;

        const SNAP_DIST = 6;

        function snapToGridValue(v, size) {
            return Math.round(v / size) * size;
        }

        const onMoving = (e) => {
            const obj = e.target;
            if (!obj || !obj._oloLayerId) return;
            const wantGrid = snapToGridRef.current;
            const wantObjects = snapToObjectsRef.current;
            if (!wantGrid && !wantObjects) {
                snapGuidesRef.current = [];
                return;
            }

            let dx = 0, dy = 0;
            const guides = [];

            if (wantGrid) {
                const size = gridSizeRef.current || 20;
                const snappedLeft = snapToGridValue(obj.left, size);
                const snappedTop = snapToGridValue(obj.top, size);
                if (Math.abs(snappedLeft - obj.left) < SNAP_DIST) dx = snappedLeft - obj.left;
                if (Math.abs(snappedTop - obj.top) < SNAP_DIST) dy = snappedTop - obj.top;
            }

            if (wantObjects) {
                const objBR = obj.getBoundingRect(true);
                const objLeft = objBR.left;
                const objRight = objBR.left + objBR.width;
                const objCenterX = objBR.left + objBR.width / 2;
                const objTop = objBR.top;
                const objBottom = objBR.top + objBR.height;
                const objCenterY = objBR.top + objBR.height / 2;

                let bestDx = dx, bestDy = dy;
                let bestDxAbs = dx !== 0 ? Math.abs(dx) : SNAP_DIST;
                let bestDyAbs = dy !== 0 ? Math.abs(dy) : SNAP_DIST;

                const others = layersRef.current
                    .filter(l => l.fabricObject && l.id !== obj._oloLayerId && l.visible !== false)
                    .map(l => l.fabricObject);

                others.forEach(other => {
                    const br = other.getBoundingRect(true);
                    const lefts = [br.left, br.left + br.width / 2, br.left + br.width];
                    const tops = [br.top, br.top + br.height / 2, br.top + br.height];

                    [objLeft, objCenterX, objRight].forEach((src) => {
                        lefts.forEach(target => {
                            const d = target - src;
                            if (Math.abs(d) < bestDxAbs) {
                                bestDxAbs = Math.abs(d);
                                bestDx = d;
                                guides.push({ type: 'v', x: target });
                            }
                        });
                    });
                    [objTop, objCenterY, objBottom].forEach((src) => {
                        tops.forEach(target => {
                            const d = target - src;
                            if (Math.abs(d) < bestDyAbs) {
                                bestDyAbs = Math.abs(d);
                                bestDy = d;
                                guides.push({ type: 'h', y: target });
                            }
                        });
                    });
                });
                dx = bestDx;
                dy = bestDy;
            }

            if (dx !== 0 || dy !== 0) {
                obj.left += dx;
                obj.top += dy;
                obj.setCoords();
            }

            snapGuidesRef.current = guides;
        };

        const onUp = () => {
            snapGuidesRef.current = [];
            canvas.requestRenderAll();
        };

        canvas.on('object:moving', onMoving);
        canvas.on('mouse:up', onUp);
        return () => {
            canvas.off('object:moving', onMoving);
            canvas.off('mouse:up', onUp);
        };
    }, [ready]);
}
