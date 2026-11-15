import React from 'react';
import Dropdown from '../ui/Dropdown';
import IconButton from '../ui/IconButton';
import Icon from '../ui/Icon';

const PRESETS = [
    { label: 'Square 1:1 — 1080', w: 1080, h: 1080 },
    { label: 'Square 1:1 — 500', w: 500, h: 500 },
    { label: 'Landscape 16:9 — 1920×1080', w: 1920, h: 1080 },
    { label: 'Landscape 16:9 — 1280×720', w: 1280, h: 720 },
    { label: 'Portrait 9:16 — 1080×1920', w: 1080, h: 1920 },
    { label: 'Story 9:16 — 720×1280', w: 720, h: 1280 },
    { label: 'Classic 4:3 — 800×600', w: 800, h: 600 },
    { label: 'Banner 3:1 — 1200×400', w: 1200, h: 400 },
    { label: 'Icon — 512×512', w: 512, h: 512 },
];

export default function CanvasSizePresets({ onSelect }) {
    const items = PRESETS.map(p => ({
        id: `${p.w}x${p.h}`,
        label: p.label,
        onClick: () => onSelect(p.w, p.h),
    }));

    return (
        <Dropdown
            align="end"
            trigger={
                <IconButton size="sm" label="Canvas size presets" icon="chevron-down">
                    Preset
                </IconButton>
            }
            items={items}
        />
    );
}
