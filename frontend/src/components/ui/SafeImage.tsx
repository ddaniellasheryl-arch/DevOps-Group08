import React, { useState } from 'react';
import { ImageOff } from 'lucide-react';

interface SafeImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackText?: string;
}

export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  alt,
  className = '',
  fallbackText,
}) => {
  const [errored, setErrored] = useState(false);

  if (!src || errored) {
    const initials = (fallbackText || alt)
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase())
      .join('');

    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex items-center justify-center bg-[#E2E8F0] text-[#334155] font-display font-semibold select-none ${className}`}
      >
        {initials ? (
          <span className="text-xs tracking-wide">{initials}</span>
        ) : (
          <ImageOff className="w-4 h-4 text-[#64748B]" />
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setErrored(true)}
      className={className}
    />
  );
};
