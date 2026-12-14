import React from 'react';

interface SkeletonBlockProps {
  className?: string;
}

export const SkeletonBlock: React.FC<SkeletonBlockProps> = ({ className = 'h-20 w-full' }) => {
  return <div className={`rounded bg-surface-container-high animate-pulse ${className}`} />;
};
