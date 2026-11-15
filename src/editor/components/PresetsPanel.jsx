import React from 'react';
import { useEditor, useSelectedLayer } from '../core/EditorContext';
import Icon from '../ui/Icon';
import Modal from '../ui/Modal';
import { PRESETS, applyPreset } from '../features/presets';
import { useToast } from '../ui/Toast';

export default function PresetsPanel({ open, onClose }) {
    const { state, keyframeManager } = useEditor();
    const selectedLayer = useSelectedLayer();
    const toast = useToast();

    const handleApply = (preset) => {
        if (!selectedLayer) {
            toast.warning('Seleziona un layer per applicare il preset');
            return;
        }
        applyPreset(preset.id, keyframeManager, selectedLayer.id, state.fps, state.duration, state.currentFrame, selectedLayer.fabricObject);
        toast.success(`Preset "${preset.name}" applicato`);
        onClose();
    };

    return (
        <Modal open={open} onClose={onClose} title="Animation presets" size="md">
            {!selectedLayer && (
                <div className="olo-empty" style={{ marginBottom: 12 }}>
                    Seleziona un layer prima di applicare un preset.
                </div>
            )}
            <div className="olo-presets-grid">
                {PRESETS.map(p => (
                    <div key={p.id} className="olo-preset" onClick={() => handleApply(p)} title={p.description}>
                        <div className="olo-preset__icon"><Icon name={p.icon} size={20} /></div>
                        <div className="olo-preset__name">{p.name}</div>
                    </div>
                ))}
            </div>
        </Modal>
    );
}
