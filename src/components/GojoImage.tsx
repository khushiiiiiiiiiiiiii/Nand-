import { useState } from 'react';
import { BookOpen } from 'lucide-react';

interface GojoImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export function GojoImage({ src, alt, className = '', fallbackLabel }: GojoImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#0B1A3D] via-[#070E24] to-[#03060E] text-sky-300/70 ${className}`}
        role="img"
        aria-label={alt}
      >
        <BookOpen className="w-8 h-8 mb-2 opacity-70" />
        {fallbackLabel && <span className="text-xs font-medium text-sky-100/70">{fallbackLabel}</span>}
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
