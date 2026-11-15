import { useEffect } from 'react';
import { Rect, Circle, Ellipse, Line, IText, Path, Polygon } from 'fabric';
import { nextLayerId } from '../utils/layerId';
import { generateStarPoints, generatePolygonPoints, generateArrowPath, pointsToSVGPath } from '../utils/geometry';

const DEFAULT_FILL = '#7c93ff';
const DEFAULT_STROKE = '#5b76e6';

export default function useFabricDrawingTools({
    fabricCanvasRef,
    activeToolRef,
    zoomRef,
    dispatch,
    bus,
    isDrawingRef,
    drawStartRef,
    tempShapeRef,
    penPointsRef,
    penLinesRef,
    penPreviewLineRef,
    isPanningRef,
    panStartRef,
    ready,
}) {
    useEffect(() => {
        if (!ready) return;
        const canvas = fabricCanvasRef.current;
        if (!canvas) return;

        const finalizePen = (closed) => {
            const points = penPointsRef.current;
            penLinesRef.current.forEach(l => canvas.remove(l));
            penLinesRef.current = [];
            if (penPreviewLineRef.current) {
                canvas.remove(penPreviewLineRef.current);
                penPreviewLineRef.current = null;
            }
            if (points.length < 2) {
                penPointsRef.current = [];
                canvas.renderAll();
                return;
            }
            const pathData = pointsToSVGPath(points, closed);
            const id = nextLayerId();
            const path = new Path(pathData, {
                fill: closed ? DEFAULT_FILL : 'transparent',
                stroke: closed ? DEFAULT_STROKE : DEFAULT_FILL,
                strokeWidth: 2,
                selectable: true, evented: true,
            });
            path._oloLayerId = id;
            canvas.add(path);
            canvas.setActiveObject(path);
            canvas.renderAll();
            dispatch({
                type: 'ADD_LAYER',
                payload: { id, name: closed ? 'Polygon' : 'Polyline', type: 'path', visible: true, locked: false, color: DEFAULT_FILL, fabricObject: path },
            });
            dispatch({ type: 'SET_TOOL', payload: 'select' });
            penPointsRef.current = [];
        };

        const onMouseDown = (opt) => {
            const tool = activeToolRef.current;
            if (tool === 'select' || tool === 'pencil') return;

            const pointer = opt.scenePoint;
            const nativeEvent = opt.e;

            if (tool === 'pan') {
                isPanningRef.current = true;
                panStartRef.current = { x: nativeEvent.clientX, y: nativeEvent.clientY };
                canvas.defaultCursor = 'grabbing';
                return;
            }

            if (tool === 'zoom_in' || tool === 'zoom_out') {
                const factor = tool === 'zoom_in' ? 1.25 : 0.8;
                const curZoom = zoomRef.current || 1;
                const newZoom = Math.max(0.1, Math.min(10, curZoom * factor));
                dispatch({ type: 'SET_ZOOM', payload: newZoom });
                const vpt = canvas.viewportTransform.slice();
                vpt[0] = newZoom;
                vpt[3] = newZoom;
                vpt[4] = pointer.x * (1 - newZoom);
                vpt[5] = pointer.y * (1 - newZoom);
                canvas.setViewportTransform(vpt);
                canvas.renderAll();
                return;
            }

            if (tool === 'eyedropper') {
                if (opt.target && opt.target.fill) {
                    bus.emit('eyedropper', { color: opt.target.fill });
                }
                return;
            }

            if (tool === 'eraser') {
                if (opt.target && opt.target._oloLayerId) {
                    canvas.remove(opt.target);
                    dispatch({ type: 'REMOVE_LAYER', payload: opt.target._oloLayerId });
                    canvas.renderAll();
                }
                return;
            }

            if (tool === 'pen') {
                const points = penPointsRef.current;
                points.push({ x: pointer.x, y: pointer.y });

                if (points.length > 1) {
                    const prev = points[points.length - 2];
                    const line = new Line([prev.x, prev.y, pointer.x, pointer.y], {
                        stroke: '#7c93ff', strokeWidth: 2,
                        selectable: false, evented: false,
                        strokeDashArray: [5, 3],
                    });
                    penLinesRef.current.push(line);
                    canvas.add(line);
                }

                const dot = new Circle({
                    left: pointer.x - 3, top: pointer.y - 3,
                    radius: 3, fill: '#7c93ff',
                    selectable: false, evented: false,
                });
                penLinesRef.current.push(dot);
                canvas.add(dot);
                canvas.renderAll();
                return;
            }

            // Shape drawing
            isDrawingRef.current = true;
            drawStartRef.current = { x: pointer.x, y: pointer.y };

            const id = nextLayerId();
            let obj = null;
            let layerType = tool;

            if (tool === 'rect' || tool === 'roundrect') {
                obj = new Rect({
                    left: pointer.x, top: pointer.y, width: 0, height: 0,
                    rx: tool === 'roundrect' ? 12 : 0,
                    ry: tool === 'roundrect' ? 12 : 0,
                    fill: DEFAULT_FILL, stroke: DEFAULT_STROKE, strokeWidth: 0,
                    selectable: false, evented: false,
                });
                layerType = 'rect';
            } else if (tool === 'ellipse') {
                obj = new Ellipse({
                    left: pointer.x, top: pointer.y, rx: 0, ry: 0,
                    fill: '#4ade80', stroke: '#22c55e', strokeWidth: 0,
                    selectable: false, evented: false,
                });
            } else if (tool === 'star') {
                obj = new Polygon(generateStarPoints(0, 0, 0, 0, 5), {
                    left: pointer.x, top: pointer.y,
                    fill: '#fbbf24', stroke: '#f59e0b', strokeWidth: 0,
                    selectable: false, evented: false,
                });
            } else if (tool === 'polygon') {
                obj = new Polygon(generatePolygonPoints(0, 0, 0, 6), {
                    left: pointer.x, top: pointer.y,
                    fill: '#c084fc', stroke: '#a855f7', strokeWidth: 0,
                    selectable: false, evented: false,
                });
            } else if (tool === 'triangle') {
                obj = new Polygon([{ x: 0, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 0 }], {
                    left: pointer.x, top: pointer.y,
                    fill: '#f87171', stroke: '#dc2626', strokeWidth: 0,
                    selectable: false, evented: false,
                });
            } else if (tool === 'line') {
                obj = new Line([pointer.x, pointer.y, pointer.x, pointer.y], {
                    stroke: '#e8e8ec', strokeWidth: 2,
                    selectable: false, evented: false,
                });
            } else if (tool === 'arrow') {
                obj = new Path(generateArrowPath(pointer.x, pointer.y, pointer.x, pointer.y), {
                    stroke: '#e8e8ec', strokeWidth: 2, fill: 'transparent',
                    selectable: false, evented: false,
                });
            } else if (tool === 'text') {
                obj = new IText('Text', {
                    left: pointer.x, top: pointer.y,
                    fontSize: 28, fill: '#e8e8ec', fontFamily: 'sans-serif',
                });
                obj._oloLayerId = id;
                canvas.add(obj);
                canvas.setActiveObject(obj);
                obj.enterEditing();
                dispatch({
                    type: 'ADD_LAYER',
                    payload: { id, name: 'Text', type: 'text', visible: true, locked: false, color: '#e8e8ec', fabricObject: obj },
                });
                dispatch({ type: 'SET_TOOL', payload: 'select' });
                isDrawingRef.current = false;
                return;
            }

            if (obj) {
                obj._oloLayerId = id;
                obj._oloLayerType = layerType;
                tempShapeRef.current = { obj, id, type: layerType };
                canvas.add(obj);
                canvas.renderAll();
            }
        };

        const onMouseDblClick = (opt) => {
            const tool = activeToolRef.current;
            if (tool === 'pen' && penPointsRef.current.length >= 2) {
                const pointer = opt.scenePoint;
                const first = penPointsRef.current[0];
                const dist = Math.sqrt((pointer.x - first.x) ** 2 + (pointer.y - first.y) ** 2);
                finalizePen(dist < 20);
            }
        };

        const onMouseMove = (opt) => {
            const tool = activeToolRef.current;
            const nativeEvent = opt.e;

            if (tool === 'pan' && isPanningRef.current) {
                const dx = nativeEvent.clientX - panStartRef.current.x;
                const dy = nativeEvent.clientY - panStartRef.current.y;
                panStartRef.current = { x: nativeEvent.clientX, y: nativeEvent.clientY };
                const vpt = canvas.viewportTransform.slice();
                vpt[4] += dx;
                vpt[5] += dy;
                canvas.setViewportTransform(vpt);
                canvas.renderAll();
                return;
            }

            if (tool === 'pen' && penPointsRef.current.length > 0) {
                const pointer = opt.scenePoint;
                const lastPt = penPointsRef.current[penPointsRef.current.length - 1];
                if (penPreviewLineRef.current) canvas.remove(penPreviewLineRef.current);
                const preview = new Line([lastPt.x, lastPt.y, pointer.x, pointer.y], {
                    stroke: '#7c93ff', strokeWidth: 1,
                    selectable: false, evented: false,
                    strokeDashArray: [3, 3], opacity: 0.5,
                });
                penPreviewLineRef.current = preview;
                canvas.add(preview);
                canvas.renderAll();
                return;
            }

            if (!isDrawingRef.current || !tempShapeRef.current) return;
            const pointer = opt.scenePoint;
            const start = drawStartRef.current;
            const { obj, type } = tempShapeRef.current;

            if (type === 'rect') {
                obj.set({
                    left: Math.min(start.x, pointer.x),
                    top: Math.min(start.y, pointer.y),
                    width: Math.abs(pointer.x - start.x),
                    height: Math.abs(pointer.y - start.y),
                });
            } else if (type === 'ellipse') {
                obj.set({
                    left: Math.min(start.x, pointer.x),
                    top: Math.min(start.y, pointer.y),
                    rx: Math.abs(pointer.x - start.x) / 2,
                    ry: Math.abs(pointer.y - start.y) / 2,
                });
            } else if (type === 'star') {
                const radius = Math.sqrt((pointer.x - start.x) ** 2 + (pointer.y - start.y) ** 2);
                const pts = generateStarPoints(0, 0, radius, radius * 0.4, 5);
                canvas.remove(obj);
                const newObj = new Polygon(pts, {
                    fill: obj.fill, stroke: obj.stroke, strokeWidth: obj.strokeWidth,
                    selectable: false, evented: false,
                });
                newObj.set({ left: (newObj.left || 0) + start.x, top: (newObj.top || 0) + start.y });
                newObj.setCoords();
                newObj._oloLayerId = tempShapeRef.current.id;
                newObj._oloLayerType = 'star';
                tempShapeRef.current.obj = newObj;
                canvas.add(newObj);
            } else if (type === 'polygon') {
                const radius = Math.sqrt((pointer.x - start.x) ** 2 + (pointer.y - start.y) ** 2);
                const pts = generatePolygonPoints(0, 0, radius, 6);
                canvas.remove(obj);
                const newObj = new Polygon(pts, {
                    fill: obj.fill, stroke: obj.stroke, strokeWidth: obj.strokeWidth,
                    selectable: false, evented: false,
                });
                newObj.set({ left: (newObj.left || 0) + start.x, top: (newObj.top || 0) + start.y });
                newObj.setCoords();
                newObj._oloLayerId = tempShapeRef.current.id;
                newObj._oloLayerType = 'polygon';
                tempShapeRef.current.obj = newObj;
                canvas.add(newObj);
            } else if (type === 'triangle') {
                const w = pointer.x - start.x;
                const h = pointer.y - start.y;
                const pts = [
                    { x: 0, y: -h / 2 },
                    { x: w / 2, y: h / 2 },
                    { x: -w / 2, y: h / 2 },
                ];
                canvas.remove(obj);
                const newObj = new Polygon(pts, {
                    fill: obj.fill, stroke: obj.stroke, strokeWidth: obj.strokeWidth,
                    selectable: false, evented: false,
                });
                newObj.set({ left: (newObj.left || 0) + start.x + w / 2, top: (newObj.top || 0) + start.y + h / 2 });
                newObj.setCoords();
                newObj._oloLayerId = tempShapeRef.current.id;
                newObj._oloLayerType = 'triangle';
                tempShapeRef.current.obj = newObj;
                canvas.add(newObj);
            } else if (type === 'line') {
                obj.set({ x2: pointer.x, y2: pointer.y });
            } else if (type === 'arrow') {
                const pathData = generateArrowPath(start.x, start.y, pointer.x, pointer.y);
                canvas.remove(obj);
                const newObj = new Path(pathData, {
                    stroke: obj.stroke, strokeWidth: obj.strokeWidth,
                    fill: 'transparent', selectable: false, evented: false,
                });
                newObj._oloLayerId = tempShapeRef.current.id;
                newObj._oloLayerType = 'arrow';
                tempShapeRef.current.obj = newObj;
                canvas.add(newObj);
            }

            canvas.renderAll();
        };

        const onMouseUp = () => {
            if (isPanningRef.current) {
                isPanningRef.current = false;
                canvas.defaultCursor = 'grab';
                return;
            }
            if (!isDrawingRef.current || !tempShapeRef.current) return;
            isDrawingRef.current = false;

            const { obj, id, type } = tempShapeRef.current;
            const minSize = 5;
            let tooSmall = false;
            if (type === 'rect' && (obj.width < minSize || obj.height < minSize)) tooSmall = true;
            if (type === 'ellipse' && (obj.rx < minSize && obj.ry < minSize)) tooSmall = true;

            if (tooSmall) {
                canvas.remove(obj);
                tempShapeRef.current = null;
                return;
            }

            obj.set({ selectable: true, evented: true });
            const names = {
                rect: 'Rectangle', ellipse: 'Ellipse', line: 'Line',
                star: 'Star', polygon: 'Polygon', triangle: 'Triangle', arrow: 'Arrow',
            };
            dispatch({
                type: 'ADD_LAYER',
                payload: {
                    id, name: names[type] || type, type,
                    visible: true, locked: false,
                    color: obj.fill || obj.stroke || DEFAULT_FILL,
                    fabricObject: obj,
                },
            });
            dispatch({ type: 'SET_TOOL', payload: 'select' });
            canvas.setActiveObject(obj);
            canvas.renderAll();
            tempShapeRef.current = null;
        };

        const onPathCreated = (e) => {
            const path = e.path;
            if (!path) return;
            const id = nextLayerId();
            path._oloLayerId = id;
            path.set({ selectable: true, evented: true });
            dispatch({
                type: 'ADD_LAYER',
                payload: {
                    id, name: 'Freehand', type: 'path',
                    visible: true, locked: false,
                    color: path.stroke || DEFAULT_FILL,
                    fabricObject: path,
                },
            });
            dispatch({ type: 'SET_TOOL', payload: 'select' });
        };

        canvas.on('mouse:down', onMouseDown);
        canvas.on('mouse:dblclick', onMouseDblClick);
        canvas.on('mouse:move', onMouseMove);
        canvas.on('mouse:up', onMouseUp);
        canvas.on('path:created', onPathCreated);

        return () => {
            canvas.off('mouse:down', onMouseDown);
            canvas.off('mouse:dblclick', onMouseDblClick);
            canvas.off('mouse:move', onMouseMove);
            canvas.off('mouse:up', onMouseUp);
            canvas.off('path:created', onPathCreated);
        };
    }, [ready]);
}
