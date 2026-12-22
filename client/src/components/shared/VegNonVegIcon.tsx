import React from 'react';

export const VegNonVegIcon: React.FC<{ type: string; className?: string }> = ({ type, className = '' }) => {
  const isVeg = type === 'veg';
  const isEgg = type === 'egg';
  const borderColor = isVeg ? 'border-[#16845B]' : isEgg ? 'border-amber-600' : 'border-red-600';
  const dotColor = isVeg ? 'bg-[#16845B]' : isEgg ? 'bg-amber-600' : 'bg-red-600';

  return (
    <span
      title={isVeg ? 'Vegetarian' : isEgg ? 'Contains Egg' : 'Non-Vegetarian'}
      className={`inline-flex items-center justify-center w-3.5 h-3.5 rounded-[3px] border-[1.5px] bg-white shrink-0 ${borderColor} ${className}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${dotColor}`} />
    </span>
  );
};
