import { useEffect } from 'react';

/**
 * Forward Kinematics: when a parent moves/rotates, descendants follow.
 * Children with a parent are constrained to rotate around the joint when dragged.
 */
export default function useFabricFK({ fabricCanvasRef, layersRef, isUserInteractingRef, ready }) {
    useEffect(() => {
        if (!ready) return;
        const canvas = fabricCanvasRef.current;
        if (!canvas) return;

        function getDescendants(parentId) {
            const layers = layersRef.current;
            const result = [];
            const stack = [parentId];
            while (stack.length) {
                const pid = stack.pop();
                layers.forEach(l => {
                    if (l.parentId === pid && l.fabricObject) {
                        result.push(l);
                        stack.push(l.id);
                    }
                });
            }
            return result;
        }

        function snapChildToParent(child) {
            const cObj = child.fabricObject;
            if (!cObj || !child.parentId) return;
            const parent = layersRef.current.find(l => l.id === child.parentId);
            if (!parent?.fabricObject) return;
            const pObj = parent.fabricObject;
            const pRad = ((pObj.angle || 0) * Math.PI) / 180;
            const pAx = parent.anchorX || 0;
            const pAy = parent.anchorY || 0;
            const jointX = (pObj.left || 0) + pAx * Math.cos(pRad) - pAy * Math.sin(pRad);
            const jointY = (pObj.top || 0) + pAx * Math.sin(pRad) + pAy * Math.cos(pRad);

            const cRad = ((cObj.angle || 0) * Math.PI) / 180;
            const cAx = child.anchorX || 0;
            const cAy = child.anchorY || 0;
            const cAnchorX = (cObj.left || 0) + cAx * Math.cos(cRad) - cAy * Math.sin(cRad);
            const cAnchorY = (cObj.top || 0) + cAx * Math.sin(cRad) + cAy * Math.cos(cRad);

            cObj.left += jointX - cAnchorX;
            cObj.top += jointY - cAnchorY;
            cObj.setCoords();
        }

        const onMoving = (e) => {
            isUserInteractingRef.current = true;
            const obj = e.target;
            if (!obj || !obj._oloLayerId) return;
            const movingLayer = layersRef.current.find(l => l.id === obj._oloLayerId);

            if (movingLayer?.parentId) {
                const parent = layersRef.current.find(l => l.id === movingLayer.parentId);
                if (parent?.fabricObject) {
                    const pObj = parent.fabricObject;
                    const pRad = ((pObj.angle || 0) * Math.PI) / 180;
                    const pAx = parent.anchorX || 0;
                    const pAy = parent.anchorY || 0;
                    const jointX = (pObj.left || 0) + pAx * Math.cos(pRad) - pAy * Math.sin(pRad);
                    const jointY = (pObj.top || 0) + pAx * Math.sin(pRad) + pAy * Math.cos(pRad);

                    const mouseAngle = Math.atan2(obj.top - jointY, obj.left - jointX);
                    const cAx = movingLayer.anchorX || 0;
                    const cAy = movingLayer.anchorY || 0;
                    const cRad = ((obj.angle || 0) * Math.PI) / 180;

                    if (obj._oloBoneDist == null) {
                        const oldCAnchX = (obj._oloPrevLeft || obj.left) + cAx * Math.cos(cRad) - cAy * Math.sin(cRad);
                        const oldCAnchY = (obj._oloPrevTop || obj.top) + cAx * Math.sin(cRad) + cAy * Math.cos(cRad);
                        const ddx = (obj._oloPrevLeft || obj.left) - oldCAnchX;
                        const ddy = (obj._oloPrevTop || obj.top) - oldCAnchY;
                        obj._oloBoneDist = Math.sqrt(ddx * ddx + ddy * ddy);
                        obj._oloBoneAngleOffset = Math.atan2(ddy, ddx);
                        const jdx = oldCAnchX - jointX;
                        const jdy = oldCAnchY - jointY;
                        obj._oloBoneLen = Math.sqrt(jdx * jdx + jdy * jdy) || 1;
                    }
                    const newAnchorX = jointX + obj._oloBoneLen * Math.cos(mouseAngle);
                    const newAnchorY = jointY + obj._oloBoneLen * Math.sin(mouseAngle);
                    obj.left = newAnchorX - cAx * Math.cos(cRad) + cAy * Math.sin(cRad);
                    obj.top = newAnchorY - cAx * Math.sin(cRad) - cAy * Math.cos(cRad);
                    obj.setCoords();
                }
            }

            const prevLeft = obj._oloPrevLeft != null ? obj._oloPrevLeft : obj.left;
            const prevTop = obj._oloPrevTop != null ? obj._oloPrevTop : obj.top;
            const dx = obj.left - prevLeft;
            const dy = obj.top - prevTop;
            obj._oloPrevLeft = obj.left;
            obj._oloPrevTop = obj.top;
            if (dx === 0 && dy === 0) return;

            const descendants = getDescendants(obj._oloLayerId);
            descendants.forEach(child => {
                const cObj = child.fabricObject;
                cObj.left += dx;
                cObj.top += dy;
                cObj.setCoords();
                snapChildToParent(child);
                cObj._oloPrevLeft = cObj.left;
                cObj._oloPrevTop = cObj.top;
            });
            if (descendants.length > 0) canvas.requestRenderAll();
        };

        const onRotating = (e) => {
            isUserInteractingRef.current = true;
            const obj = e.target;
            if (!obj || !obj._oloLayerId) return;
            const prevAngle = obj._oloPrevAngle != null ? obj._oloPrevAngle : obj.angle;
            const dAngle = obj.angle - prevAngle;
            obj._oloPrevAngle = obj.angle;
            if (dAngle === 0) return;
            const descendants = getDescendants(obj._oloLayerId);
            descendants.forEach(child => {
                const cObj = child.fabricObject;
                cObj.angle = (cObj.angle || 0) + dAngle;
                cObj.setCoords();
                snapChildToParent(child);
                cObj._oloPrevLeft = cObj.left;
                cObj._oloPrevTop = cObj.top;
                cObj._oloPrevAngle = cObj.angle;
            });
            if (descendants.length > 0) canvas.requestRenderAll();
        };

        const onScaling = () => { isUserInteractingRef.current = true; };

        const onUp = () => {
            canvas.getObjects().forEach(obj => {
                delete obj._oloPrevLeft;
                delete obj._oloPrevTop;
                delete obj._oloPrevAngle;
                delete obj._oloBoneDist;
                delete obj._oloBoneAngleOffset;
                delete obj._oloBoneLen;
            });
        };

        canvas.on('object:moving', onMoving);
        canvas.on('object:rotating', onRotating);
        canvas.on('object:scaling', onScaling);
        canvas.on('mouse:up', onUp);

        return () => {
            canvas.off('object:moving', onMoving);
            canvas.off('object:rotating', onRotating);
            canvas.off('object:scaling', onScaling);
            canvas.off('mouse:up', onUp);
        };
    }, [ready]);
}
