import React, { useEffect, useState } from 'react';
import { Image as ImageIcon } from 'lucide-react';
import { useResolvedMediaUrl } from '../lib/firebase';
import { isSafeHttpUrl } from '../types/school';

interface ResilientImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export const ResilientImage: React.FC<ResilientImageProps> = ({
  src,
  alt,
  className = 'w-full h-full object-cover object-top',
  fallbackLabel,
}) => {
  const [failed, setFailed] = useState(false);
  const resolvedSrc = useResolvedMediaUrl(src);

  useEffect(() => {
    setFailed(false);
  }, [src, resolvedSrc]);

  if (!src || !isSafeHttpUrl(src) || !resolvedSrc || failed) {
    return (
      <div
        className={`bg-gradient-to-br from-[#EFF6FF] via-[#DBEAFE] to-[#BFDBFE] flex flex-col items-center justify-center p-4 text-[#1E3A8A]/85 select-none ${className}`}
        role="img"
        aria-label={alt}
      >
        <ImageIcon className="w-7 h-7 opacity-75 mb-2 text-[#1D4ED8]" />
        <span className="text-xs font-medium text-center line-clamp-2 opacity-85">
          {fallbackLabel || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
