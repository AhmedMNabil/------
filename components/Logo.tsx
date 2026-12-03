import React from 'react';

interface LogoMarkProps {
  size?: number;
  className?: string;
  alt?: string;
}

/** Raster brand mark, sharp enough for UI chrome and splash. */
export const LogoMark: React.FC<LogoMarkProps> = ({ size = 40, className = '', alt = 'التعليم هو الحل' }) => (
  <img
    src="/logo-192.png"
    alt={alt}
    width={size}
    height={size}
    draggable={false}
    className={`select-none rounded-[22%] object-contain ${className}`}
    style={{ width: size, height: size }}
  />
);

export const SplashScreen: React.FC = () => (
  <div role="status" className="flex h-[100dvh] flex-col items-center justify-center gap-5">
    <LogoMark size={84} alt="" />
    <p className="text-lg font-bold">التعليم هو الحل</p>
    <span className="sr-only">بنفتح الكورس</span>
  </div>
);
