import React from 'react';

interface BrandMarkProps {
  className?: string;
  /** Solid square background; turn off when the parent already provides one. */
  filled?: boolean;
}

/** Audionix logo: five level bars on a rounded square. Mirrors public/icons/icon.svg. */
export function BrandMark({ className, filled = true }: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      role="img"
      aria-label="Audionix"
      xmlns="http://www.w3.org/2000/svg"
    >
      {filled && <rect width="64" height="64" rx="14" fill="#101828" />}
      <g fill={filled ? '#F2F4F7' : 'currentColor'}>
        <rect x="12" y="26" width="6" height="14" rx="2" />
        <rect x="21.5" y="18" width="6" height="30" rx="2" />
        <rect x="31" y="10" width="6" height="44" rx="2" fill="#3B82F6" />
        <rect x="40.5" y="20" width="6" height="26" rx="2" />
        <rect x="50" y="28" width="6" height="10" rx="2" />
      </g>
    </svg>
  );
}
