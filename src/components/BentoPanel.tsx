import React, { useRef, useState } from 'react';

interface BentoPanelProps {
  children: React.ReactNode;
  className?: string;
  featured?: boolean;
  tiltStrength?: number;
  id?: string;
  ariaLabel?: string;
}

export function BentoPanel({
  children,
  className = '',
  featured = false,
  tiltStrength = 2.6,
  id,
  ariaLabel,
}: BentoPanelProps) {
  const ref = useRef<HTMLElement | null>(null);
  const [transformStyle, setTransformStyle] = useState<string>(
    'perspective(1300px) rotateX(0deg) rotateY(0deg) translateZ(0px)'
  );
  const [glowPos, setGlowPos] = useState<{ x: number; y: number; active: boolean }>({
    x: 50,
    y: 25,
    active: false,
  });

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    if (tiltStrength <= 0) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rotateY = (px - 0.5) * tiltStrength * 2;
    const rotateX = (0.5 - py) * tiltStrength * 2;
    setTransformStyle(
      `perspective(1300px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translateZ(4px)`
    );
    setGlowPos({ x: px * 100, y: py * 100, active: true });
  };

  const handleMouseLeave = () => {
    setTransformStyle('perspective(1300px) rotateX(0deg) rotateY(0deg) translateZ(0px)');
    setGlowPos((prev) => ({ ...prev, active: false }));
  };

  return (
    <section
      id={id}
      aria-label={ariaLabel}
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{ transform: transformStyle }}
      className={`bento-panel overflow-hidden ${featured ? 'bento-panel-featured' : ''} ${className}`}
    >
      {/* Subtle pointer-reactive warm bronze ambient sheen */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[22px] transition-opacity duration-300"
        style={{
          opacity: glowPos.active ? 1 : 0,
          background: `radial-gradient(360px circle at ${glowPos.x}% ${glowPos.y}%, rgba(198, 147, 103, 0.09), transparent 62%)`,
        }}
      />
      <div className="relative z-10 h-full flex flex-col">{children}</div>
    </section>
  );
}
