/**
 * Alignment + distribution operations on Fabric objects.
 * Operates on the currently selected layer objects on canvas.
 */

function getBounds(objs) {
    let minL = Infinity, minT = Infinity, maxR = -Infinity, maxB = -Infinity;
    objs.forEach(o => {
        const br = o.getBoundingRect ? o.getBoundingRect(true) : { left: o.left, top: o.top, width: o.width, height: o.height };
        minL = Math.min(minL, br.left);
        minT = Math.min(minT, br.top);
        maxR = Math.max(maxR, br.left + br.width);
        maxB = Math.max(maxB, br.top + br.height);
    });
    return { left: minL, top: minT, right: maxR, bottom: maxB, width: maxR - minL, height: maxB - minT };
}

export function alignObjects(canvas, layers, mode) {
    if (layers.length < 2) return;
    const objs = layers.map(l => l.fabricObject).filter(Boolean);
    if (objs.length < 2) return;
    const bb = getBounds(objs);

    objs.forEach(o => {
        const br = o.getBoundingRect(true);
        let dx = 0, dy = 0;
        switch (mode) {
            case 'left':         dx = bb.left - br.left; break;
            case 'right':        dx = bb.right - (br.left + br.width); break;
            case 'centerH':      dx = (bb.left + bb.width / 2) - (br.left + br.width / 2); break;
            case 'top':          dy = bb.top - br.top; break;
            case 'bottom':       dy = bb.bottom - (br.top + br.height); break;
            case 'centerV':      dy = (bb.top + bb.height / 2) - (br.top + br.height / 2); break;
            default: break;
        }
        o.left += dx; o.top += dy;
        o.setCoords();
        if (o.fire) o.fire('modified');
    });
    canvas.requestRenderAll();
    canvas.fire('object:modified', { target: objs[0] });
}

export function distributeObjects(canvas, layers, axis) {
    if (layers.length < 3) return;
    const objs = layers.map(l => l.fabricObject).filter(Boolean);
    if (objs.length < 3) return;

    if (axis === 'horizontal') {
        const sorted = [...objs].sort((a, b) => {
            const ba = a.getBoundingRect(true), bb = b.getBoundingRect(true);
            return (ba.left + ba.width / 2) - (bb.left + bb.width / 2);
        });
        const first = sorted[0].getBoundingRect(true);
        const last = sorted[sorted.length - 1].getBoundingRect(true);
        const firstCenter = first.left + first.width / 2;
        const lastCenter = last.left + last.width / 2;
        const step = (lastCenter - firstCenter) / (sorted.length - 1);
        sorted.forEach((o, i) => {
            if (i === 0 || i === sorted.length - 1) return;
            const br = o.getBoundingRect(true);
            const targetCenter = firstCenter + step * i;
            o.left += targetCenter - (br.left + br.width / 2);
            o.setCoords();
            if (o.fire) o.fire('modified');
        });
    } else {
        const sorted = [...objs].sort((a, b) => {
            const ba = a.getBoundingRect(true), bb = b.getBoundingRect(true);
            return (ba.top + ba.height / 2) - (bb.top + bb.height / 2);
        });
        const first = sorted[0].getBoundingRect(true);
        const last = sorted[sorted.length - 1].getBoundingRect(true);
        const firstCenter = first.top + first.height / 2;
        const lastCenter = last.top + last.height / 2;
        const step = (lastCenter - firstCenter) / (sorted.length - 1);
        sorted.forEach((o, i) => {
            if (i === 0 || i === sorted.length - 1) return;
            const br = o.getBoundingRect(true);
            const targetCenter = firstCenter + step * i;
            o.top += targetCenter - (br.top + br.height / 2);
            o.setCoords();
            if (o.fire) o.fire('modified');
        });
    }

    canvas.requestRenderAll();
    canvas.fire('object:modified', { target: objs[0] });
}
