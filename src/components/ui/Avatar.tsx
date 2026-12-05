import React from 'react';
import type { TeamMember } from '../../types/workspace';

const PALETTES = [
  { bg: '#FFE2D1', hair: '#1F2430', shirt: '#FF5500', skin: '#F6C7A6' },
  { bg: '#E7E0FF', hair: '#3B234A', shirt: '#6E56CF', skin: '#F2BE9C' },
  { bg: '#DDF2FF', hair: '#1E293B', shirt: '#2563EB', skin: '#E9B794' },
  { bg: '#DDF9F0', hair: '#451A03', shirt: '#0D9488', skin: '#F8D0B4' },
  { bg: '#FFF2CC', hair: '#27272A', shirt: '#D97706', skin: '#E0AC86' },
  { bg: '#FFE4EC', hair: '#312E81', shirt: '#E11D48', skin: '#F4C4A4' },
  { bg: '#E6EEFF', hair: '#18181B', shirt: '#4F46E5', skin: '#D9A17C' },
];

interface AvatarProps {
  member?: TeamMember;
  variant?: number;
  size?: number;
  className?: string;
  showRing?: boolean;
}

export const Avatar: React.FC<AvatarProps> = ({
  member,
  variant,
  size = 28,
  className = '',
  showRing = true,
}) => {
  const idx = (variant ?? member?.avatarVariant ?? 0) % PALETTES.length;
  const p = PALETTES[idx];
  const title = member ? `${member.name} (${member.title})` : 'Üye';

  return (
    <span
      title={title}
      style={{ width: size, height: size, backgroundColor: p.bg }}
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full ${
        showRing ? 'ring-2 ring-white dark:ring-[#0D1117]' : ''
      } ${className}`}
    >
      <svg viewBox="0 0 40 40" className="h-full w-full">
        <rect width="40" height="40" fill={p.bg} />
        {/* Shoulders */}
        <path d="M6 42 C8 30 32 30 34 42 Z" fill={p.shirt} />
        {/* Head */}
        <circle cx="20" cy="18.5" r="8.2" fill={p.skin} />
        {/* Hair */}
        {idx % 2 === 0 ? (
          <path
            d="M11.6 17.5 C12 10.5 28 10.5 28.4 17.5 C26.5 14 14 14 11.6 17.5 Z"
            fill={p.hair}
          />
        ) : (
          <path
            d="M11 19 C11 9.5 29 9.5 29 19 C29 22 27.5 23.5 26.8 21.5 C26 15.5 14 15.5 13.2 21.5 C12.5 23.5 11 22 11 19 Z"
            fill={p.hair}
          />
        )}
        {/* Eyes & smile */}
        <circle cx="17.2" cy="18.6" r="1.15" fill="#18181B" />
        <circle cx="22.8" cy="18.6" r="1.15" fill="#18181B" />
        <path
          d="M17.6 22.1 Q20 24 22.4 22.1"
          fill="none"
          stroke="#18181B"
          strokeWidth="1.25"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
};

export const AvatarGroup: React.FC<{
  members: TeamMember[];
  max?: number;
  size?: number;
}> = ({ members, max = 3, size = 26 }) => {
  const shown = members.slice(0, max);
  const extra = Math.max(0, members.length - max);
  return (
    <div className="flex items-center -space-x-2">
      {shown.map((m) => (
        <Avatar key={m.id} member={m} size={size} />
      ))}
      {extra > 0 && (
        <span
          style={{ width: size, height: size }}
          className="inline-flex items-center justify-center rounded-full bg-[#17181E] text-[10px] font-semibold text-white ring-2 ring-white"
        >
          +{extra}
        </span>
      )}
    </div>
  );
};
