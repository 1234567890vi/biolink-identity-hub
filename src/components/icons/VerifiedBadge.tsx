import React from 'react';
import { VerifiedStyle } from '../../types';

interface VerifiedBadgeProps {
  style?: VerifiedStyle;
  className?: string;
  size?: number;
}

export const VerifiedBadge: React.FC<VerifiedBadgeProps> = ({
  style = 'blue',
  className = '',
  size = 18,
}) => {
  const getColors = () => {
    switch (style) {
      case 'gold':
        return {
          bg: '#D4AF37',
          glow: 'rgba(212, 175, 55, 0.45)',
          stroke: '#FDE047',
        };
      case 'purple':
        return {
          bg: '#8B5CF6',
          glow: 'rgba(139, 92, 246, 0.45)',
          stroke: '#C4B5FD',
        };
      case 'emerald':
        return {
          bg: '#10B981',
          glow: 'rgba(16, 185, 129, 0.45)',
          stroke: '#6EE7B7',
        };
      case 'blue':
      default:
        return {
          bg: '#3B82F6',
          glow: 'rgba(59, 130, 246, 0.45)',
          stroke: '#93C5FD',
        };
    }
  };

  const { bg, glow, stroke } = getColors();

  return (
    <span
      className={`inline-flex items-center justify-center shrink-0 ${className}`}
      style={{
        filter: `drop-shadow(0 0 6px ${glow})`,
      }}
      title={`Verified (${style})`}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M12 2L14.7 4.2L18.1 4.5L19.3 7.7L22.2 9.5L21.7 13L23.2 16.1L20.6 18.4L20.2 21.8L16.8 22.2L14.7 24L12 22.8L9.3 24L7.2 22.2L3.8 21.8L3.4 18.4L0.8 16.1L2.3 13L1.8 9.5L4.7 7.7L5.9 4.5L9.3 4.2L12 2Z"
          fill={bg}
        />
        <path
          d="M9 12.5L11 14.5L15.5 9.5"
          stroke="#FFFFFF"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M12 2.5L14.5 4.5L17.8 4.8L18.9 7.8L21.7 9.5L21.2 12.8L22.6 15.8L20.1 18L19.7 21.3L16.4 21.7L14.5 23.3L12 22.2L9.5 23.3L7.6 21.7L4.3 21.3L3.9 18L1.4 15.8L2.8 12.8L2.3 9.5L5.1 7.8L6.2 4.8L9.5 4.5L12 2.5Z"
          stroke={stroke}
          strokeWidth="0.8"
          strokeOpacity="0.4"
        />
      </svg>
    </span>
  );
};
