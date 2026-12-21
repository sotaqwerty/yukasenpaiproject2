import { useState } from 'react';
import type { ButtonHTMLAttributes, PointerEvent } from 'react';

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
}

interface Ripple {
  id: number;
  x: number;
  y: number;
  size: number;
}

const variants = {
  primary: 'themed-primary text-white',
  secondary: 'bg-gray-100 text-gray-800 hover:bg-gray-200 disabled:bg-gray-50 disabled:text-gray-400',
  danger: 'bg-red-500 text-white hover:bg-red-600 disabled:bg-red-300',
  ghost: 'text-gray-700 hover:bg-gray-100 disabled:text-gray-400',
};

const sizes = {
  sm: 'px-3 py-1.5 text-sm',
  md: 'px-4 py-2 text-sm',
  lg: 'px-6 py-3 text-base',
};

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function Button({ variant = 'primary', size = 'md', className = '', children, onPointerDown, ...props }: Props) {
  const [ripples, setRipples] = useState<Ripple[]>([]);

  // 押した位置を中心に波紋を出す
  const handlePointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    if (!prefersReducedMotion()) {
      const rect = e.currentTarget.getBoundingClientRect();
      const rippleSize = Math.max(rect.width, rect.height) * 2;
      setRipples((rs) => [
        ...rs,
        {
          id: e.timeStamp,
          x: e.clientX - rect.left - rippleSize / 2,
          y: e.clientY - rect.top - rippleSize / 2,
          size: rippleSize,
        },
      ]);
    }
    onPointerDown?.(e);
  };

  return (
    <button
      className={`btn-press relative overflow-hidden inline-flex items-center justify-center gap-2 rounded-lg font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] focus-visible:ring-offset-2 disabled:cursor-not-allowed ${variants[variant]} ${sizes[size]} ${className}`}
      onPointerDown={handlePointerDown}
      {...props}
    >
      {children}
      {ripples.map((r) => (
        <span
          key={r.id}
          className="ripple"
          style={{ left: r.x, top: r.y, width: r.size, height: r.size }}
          onAnimationEnd={() => setRipples((rs) => rs.filter((x) => x.id !== r.id))}
        />
      ))}
    </button>
  );
}
