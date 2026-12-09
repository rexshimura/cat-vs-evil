import React from 'react';

interface IconProps {
  className?: string;
}

export const FishGemIcon: React.FC<IconProps> = ({ className = 'h-4 w-4' }) => (
  <img
    src="/assets/currency/fish-gem.png"
    alt="Fish Gem"
    className={`inline-block shrink-0 object-contain drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)] ${className}`}
    draggable={false}
  />
);

export const PawCoinIcon: React.FC<IconProps> = ({ className = 'h-4 w-4' }) => (
  <img
    src="/assets/currency/paw-coin.png"
    alt="Paw Coin"
    className={`inline-block shrink-0 object-contain drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)] ${className}`}
    draggable={false}
  />
);
