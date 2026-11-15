/**
 * EditorBus — typed event bus that replaces window globals.
 * Used by components and hooks to coordinate without coupling.
 */

export class EditorBus {
    constructor() {
        this.listeners = new Map();
    }

    on(event, fn) {
        if (!this.listeners.has(event)) this.listeners.set(event, new Set());
        this.listeners.get(event).add(fn);
        return () => this.off(event, fn);
    }

    off(event, fn) {
        const set = this.listeners.get(event);
        if (set) set.delete(fn);
    }

    emit(event, payload) {
        const set = this.listeners.get(event);
        if (!set) return;
        for (const fn of set) {
            try { fn(payload); } catch (e) { console.error('[EditorBus]', event, e); }
        }
    }
}

// Event names — single source of truth
export const Events = {
    SAVE: 'save',
    LOAD_LAYERS: 'load-layers',
    IMPORT_SVG: 'import-svg',
    EYEDROPPER: 'eyedropper',
    OPEN_EXPORT: 'open-export',
    OPEN_PALETTE: 'open-palette',
    APPLY_PRESET: 'apply-preset',
    UNDO: 'undo',
    REDO: 'redo',
    REFRESH_PREVIEW: 'refresh-preview',
};
