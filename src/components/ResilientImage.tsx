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
        className={`bg-gradient-to-br from-[#1E293B] via-[#334155] to-[#0F172A] flex flex-col items-center justify-center p-4 text-white/85 select-none ${className}`}
        role="img"
        aria-label={alt}
      >
        <ImageIcon className="w-7 h-7 opacity-70 mb-2" />
        <span className="text-xs font-medium text-center line-clamp-2 opacity-80">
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
