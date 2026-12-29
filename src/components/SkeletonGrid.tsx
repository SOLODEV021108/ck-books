import React from 'react';

export const SkeletonGrid: React.FC<{ count?: number }> = ({ count = 10 }) => (
  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
    {Array.from({ length: count }).map((_, i) => (
      <div key={i} className="rounded-xl overflow-hidden border nx-surface">
        <div className="aspect-[2/3] nx-skeleton" />
        <div className="p-3 space-y-2">
          <div className="h-3.5 rounded nx-skeleton w-4/5" />
          <div className="h-3 rounded nx-skeleton w-3/5" />
          <div className="h-4 rounded nx-skeleton w-2/5 mt-2" />
        </div>
      </div>
    ))}
  </div>
);
