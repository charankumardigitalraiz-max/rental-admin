'use client';

import React, { useEffect, useRef, useState } from 'react';

export type RevealVariant = 'curtain' | 'deck' | 'split-left' | 'split-right' | 'glide-up';

interface ScrollRevealProps {
  children: React.ReactNode;
  className?: string;
  variant?: RevealVariant;
  delayMs?: number;
}

export function ScrollProgressBar() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let rafId = 0;
    const update = () => {
      rafId = 0;
      const doc = document.documentElement;
      const scrollTop = window.scrollY || doc.scrollTop;
      const maxScroll = doc.scrollHeight - window.innerHeight;
      setProgress(maxScroll > 0 ? Math.min(100, Math.max(0, (scrollTop / maxScroll) * 100)) : 0);
    };
    const onScroll = () => {
      if (!rafId) rafId = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  return (
    <div
      className="fixed top-0 left-0 right-0 z-50 h-[2.5px] pointer-events-none bg-transparent"
      aria-hidden
    >
      <div
        className="h-full bg-gradient-to-r from-[#023526] via-[#c5a880] to-[#e3cca8] shadow-[0_0_10px_rgba(197,168,128,0.65)] transition-[width] duration-150 ease-out"
        style={{ width: `${progress}%` }}
      />
    </div>
  );
}

export default function ScrollReveal({
  children,
  className = '',
  variant = 'deck',
  delayMs = 0,
}: ScrollRevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [fromAbove, setFromAbove] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        if (entry.isIntersecting) {
          setIsVisible(true);
        } else {
          setFromAbove(entry.boundingClientRect.top < 0);
          setIsVisible(false);
        }
      },
      {
        threshold: 0.08,
        rootMargin: '0px 0px -80px 0px',
      },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const getHiddenStyle = (): React.CSSProperties => {
    switch (variant) {
      case 'curtain':
        return {
          opacity: 0,
          transform: fromAbove
            ? 'translate3d(0, -24px, 0) scale(0.985)'
            : 'translate3d(0, 32px, 0) scale(0.985)',
        };
      case 'deck':
        return {
          opacity: 0,
          transform: fromAbove
            ? 'perspective(1200px) rotateX(-3deg) translate3d(0, -28px, 0) scale(0.98)'
            : 'perspective(1200px) rotateX(4deg) translate3d(0, 36px, 0) scale(0.98)',
        };
      case 'split-left':
        return {
          opacity: 0,
          transform: fromAbove
            ? 'translate3d(-20px, -18px, 0) scale(0.985)'
            : 'translate3d(-20px, 24px, 0) scale(0.985)',
        };
      case 'split-right':
        return {
          opacity: 0,
          transform: fromAbove
            ? 'translate3d(20px, -18px, 0) scale(0.985)'
            : 'translate3d(20px, 24px, 0) scale(0.985)',
        };
      case 'glide-up':
      default:
        return {
          opacity: 0,
          transform: fromAbove
            ? 'translate3d(0, -22px, 0) scale(0.985)'
            : 'translate3d(0, 30px, 0) scale(0.985)',
        };
    }
  };

  const visibleStyle: React.CSSProperties = {
    opacity: 1,
    transform: 'perspective(1200px) rotateX(0deg) translate3d(0, 0, 0) scale(1)',
  };

  return (
    <div
      ref={ref}
      style={{
        ...(isVisible ? visibleStyle : getHiddenStyle()),
        willChange: 'opacity, transform',
        transitionProperty: 'opacity, transform',
        transitionDuration: '750ms',
        transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
        transitionDelay: isVisible ? `${delayMs}ms` : '0ms',
      }}
      className={`will-change-[opacity,transform,filter,clip-path] motion-reduce:transition-none motion-reduce:transform-none motion-reduce:opacity-100 motion-reduce:[filter:none] ${className}`}
    >
      {children}
    </div>
  );
}
