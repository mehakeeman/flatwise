import React, { useState } from 'react';
import { Roommate } from '../types';

interface AvatarProps {
  member: Pick<Roommate, 'name' | 'avatarUrl' | 'initials'>;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES = {
  xs: 'w-6 h-6 text-[10px]',
  sm: 'w-8 h-8 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-12 h-12 text-base',
};

export const Avatar: React.FC<AvatarProps> = ({ member, size = 'md', className = '' }) => {
  const [imgError, setImgError] = useState(false);

  if (member.avatarUrl && !imgError) {
    return (
      <img
        src={member.avatarUrl}
        alt={`${member.name} avatar`}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={`${SIZE_CLASSES[size]} rounded-full object-cover border border-slate-700/80 shrink-0 bg-slate-800 ${className}`}
      />
    );
  }

  return (
    <div
      aria-label={member.name}
      className={`${SIZE_CLASSES[size]} rounded-full bg-slate-800 border border-slate-700/80 text-slate-200 font-display font-semibold flex items-center justify-center shrink-0 select-none ${className}`}
    >
      {member.initials}
    </div>
  );
};
