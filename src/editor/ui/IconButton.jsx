import React, { forwardRef } from 'react';
import Icon from './Icon';

const IconButton = forwardRef(function IconButton(
    { icon, label, active = false, disabled = false, variant = 'ghost', size = 'md', onClick, children, className = '', ...rest },
    ref
) {
    const cls = [
        'olo-iconbtn',
        `olo-iconbtn--${variant}`,
        `olo-iconbtn--${size}`,
        active && 'olo-iconbtn--active',
        disabled && 'olo-iconbtn--disabled',
        className,
    ].filter(Boolean).join(' ');

    return (
        <button
            ref={ref}
            type="button"
            className={cls}
            onClick={disabled ? undefined : onClick}
            disabled={disabled}
            aria-label={label}
            title={label}
            data-tooltip={label}
            {...rest}
        >
            {icon && <Icon name={icon} size={size === 'sm' ? 14 : size === 'lg' ? 20 : 16} />}
            {children}
        </button>
    );
});

export default IconButton;
