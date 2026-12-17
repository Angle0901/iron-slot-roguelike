import React from 'react';
import { SymbolId } from '../types/game';

interface UnitIconProps {
  symbol: SymbolId;
  size?: number;
  promoted?: boolean;
}

/** 暗黑霓虹街机风定制矢量徽章 */
export const UnitIcon: React.FC<UnitIconProps> = ({
  symbol,
  size = 24,
  promoted = false
}) => {
  const glow = promoted ? 'drop-shadow(0 0 4px #facc15)' : undefined;

  switch (symbol) {
    case 'shield':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" style={{ filter: glow }}>
          <path
            d="M12 2L4 5.5v6c0 5.1 3.4 9.6 8 10.9 4.6-1.3 8-5.8 8-10.9v-6L12 2z"
            fill="#1d4ed8"
            stroke="#60a5fa"
            strokeWidth="1.8"
          />
          <path d="M12 5v14M7 10h10" stroke="#e0f2fe" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'ranger':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" style={{ filter: glow }}>
          <path
            d="M5 19L19 5M19 5h-6M19 5v6"
            stroke="#4ade80"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M7 7c4 0 10 6 10 10"
            fill="none"
            stroke="#22c55e"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'mage':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" style={{ filter: glow }}>
          <circle cx="12" cy="12" r="7.5" fill="#581c87" stroke="#c084fc" strokeWidth="1.8" />
          <path
            d="M12 6l1.8 4.2L18 12l-4.2 1.8L12 18l-1.8-4.2L6 12l4.2-1.8z"
            fill="#f3e8ff"
          />
        </svg>
      );
    case 'banner':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" style={{ filter: glow }}>
          <path d="M6 3v18" stroke="#fde047" strokeWidth="2.2" strokeLinecap="round" />
          <path
            d="M6 4h12l-2.5 4L18 12H6z"
            fill="#d97706"
            stroke="#facc15"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'devourer':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" style={{ filter: glow }}>
          <path d="M6 19L17 8" stroke="#cbd5e1" strokeWidth="2.2" strokeLinecap="round" />
          <path
            d="M12 4c4 1 7 4 8 8-3.5-1-6.5-4-8-8z"
            fill="#be123c"
            stroke="#fb7185"
            strokeWidth="1.6"
          />
          <path
            d="M18 14c-1.5 2-4 3-6 2"
            fill="none"
            stroke="#fb7185"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'wild':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" style={{ filter: 'drop-shadow(0 0 4px #facc15)' }}>
          <path
            d="M12 2.5l2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"
            fill="#facc15"
            stroke="#fef08a"
            strokeWidth="1.4"
          />
        </svg>
      );
  }
};
