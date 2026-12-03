import { useState } from 'react';
import { Car } from 'lucide-react';

interface ResilientImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}

export function ResilientImage({ src, alt, className = '', fallbackTitle }: ResilientImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#16181D] via-[#101115] to-[#0B0B0D] text-neutral-400 p-6 ${className}`}
        role="img"
        aria-label={alt}
      >
        <Car className="w-8 h-8 text-[#C5A059]/70 mb-2" strokeWidth={1.25} />
        <span className="text-xs tracking-wide text-neutral-400 text-center">
          {fallbackTitle || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
