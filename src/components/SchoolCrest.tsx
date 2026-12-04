import React, { useEffect, useState } from 'react';
import { DEFAULT_LOGO_URL } from '../data/defaultSchoolData';
import { useResolvedMediaUrl } from '../lib/firebase';
import { isSafeHttpUrl } from '../types/school';

interface SchoolCrestProps {
  logoUrl?: string;
  size?: number;
  className?: string;
  inverted?: boolean;
}

export const SchoolCrest: React.FC<SchoolCrestProps> = ({
  logoUrl,
  size = 44,
  className = '',
  inverted = false,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const targetLogo = logoUrl && logoUrl.trim() ? logoUrl : DEFAULT_LOGO_URL;
  const resolvedLogo = useResolvedMediaUrl(targetLogo);

  useEffect(() => {
    setImgFailed(false);
  }, [targetLogo, resolvedLogo]);

  if (targetLogo && isSafeHttpUrl(targetLogo) && resolvedLogo && !imgFailed) {
    return (
      <img
        src={resolvedLogo}
        alt="Halsa Secondary School Official Logo (Est. 1970)"
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        style={{ width: size, height: size }}
        className={`rounded-full object-cover shrink-0 bg-[#0F294D] ${
          inverted ? 'ring-1 ring-white/30' : 'ring-1 ring-[#1D4ED8]/30'
        } ${className}`}
      />
    );
  }

  const shieldFill = inverted ? '#FFFFFF' : '#1D4ED8';
  const innerStroke = inverted ? '#1D4ED8' : '#FFFFFF';
  const accentFill = inverted ? '#1E3A8A' : '#0F294D';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Halsa Secondary School Crest Est. 1970"
      className={`shrink-0 ${className}`}
    >
      {/* Outer Institutional Shield */}
      <path
        d="M32 4L56 12V31C56 45.8 45.8 56.2 32 60C18.2 56.2 8 45.8 8 31V12L32 4Z"
        fill={shieldFill}
        stroke={accentFill}
        strokeWidth="2.5"
      />
      <path
        d="M32 8.5L51.5 15V31C51.5 43.2 43.2 51.8 32 55.2C20.8 51.8 12.5 43.2 12.5 31V15L32 8.5Z"
        stroke={innerStroke}
        strokeWidth="1.2"
        strokeOpacity="0.85"
      />
      {/* Torch Flame of Knowledge */}
      <path
        d="M32 13C32 13 36 17.2 36 20.4C36 22.7 34.2 24.4 32 24.4C29.8 24.4 28 22.7 28 20.4C28 17.2 32 13 32 13Z"
        fill={innerStroke}
      />
      {/* Open Book */}
      <path
        d="M19 29C23.5 27.5 28.5 28.5 32 31C35.5 28.5 40.5 27.5 45 29V41C40.5 39.5 35.5 40.5 32 43C28.5 40.5 23.5 39.5 19 41V29Z"
        stroke={innerStroke}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <line
        x1="32"
        y1="31"
        x2="32"
        y2="43"
        stroke={innerStroke}
        strokeWidth="1.6"
      />
      {/* Est. 1970 Band */}
      <text
        x="32"
        y="51"
        textAnchor="middle"
        fill={innerStroke}
        fontSize="7"
        fontWeight="700"
        fontFamily="monospace"
        letterSpacing="0.8"
      >
        1970
      </text>
    </svg>
  );
};
