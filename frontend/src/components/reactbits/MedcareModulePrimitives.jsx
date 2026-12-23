import React from 'react';
import BlurText from './BlurText';
import CountUp from './CountUp';
import SpotlightCard from './SpotlightCard';
import ShinyText from './ShinyText';
import AnimatedContent from './AnimatedContent';
import ClickSpark from './ClickSpark';
import Magnet from './Magnet';
import StarBorder from './StarBorder';
import { useThemeStore } from '../../store/themeStore';

export {
  BlurText,
  CountUp,
  SpotlightCard,
  ShinyText,
  AnimatedContent,
  ClickSpark,
  Magnet,
  StarBorder,
};

/**
 * Theme-aware React Bits SpotlightCard tuned for Med-Care clinical Light & Dark cards.
 */
export function ThemedSpotlightCard({
  children,
  className = '',
  spotlightColor,
  intensity = 0.12,
  borderGlow = 0.4,
  spotlightSize = 260,
  theme: explicitTheme,
  ...props
}) {
  const isDarkMode = useThemeStore((s) => s.isDarkMode);
  const resolvedTheme = explicitTheme || (isDarkMode ? 'dark' : 'light');
  const resolvedColor =
    spotlightColor ||
    (resolvedTheme === 'dark' ? 'rgba(56, 189, 248, 0.45)' : 'rgba(37, 99, 235, 0.18)');

  return (
    <SpotlightCard
      theme={resolvedTheme}
      spotlightColor={resolvedColor}
      spotlightSize={spotlightSize}
      intensity={intensity}
      borderGlow={borderGlow}
      className={className}
      style={
        resolvedTheme === 'dark'
          ? {
              '--spotlight-card-surface': 'rgba(13, 20, 36, 0.72)',
              '--spotlight-card-border': 'rgba(255, 255, 255, 0.1)',
            }
          : undefined
      }
      {...props}
    >
      {children}
    </SpotlightCard>
  );
}

/**
 * React Bits GSAP reveal wrapper safe across browsers & jsdom unit tests.
 */
export function ModuleReveal({
  children,
  delay = 0,
  distance = 22,
  duration = 0.48,
  direction = 'vertical',
  stagger = 0,
  className = '',
  ...props
}) {
  return (
    <AnimatedContent
      trigger="mount"
      distance={distance}
      duration={duration}
      delay={delay}
      direction={direction}
      stagger={stagger}
      ease="power3.out"
      className={className}
      {...props}
    >
      {children}
    </AnimatedContent>
  );
}

/**
 * Standard module title with React Bits BlurText reveal and optional ShinyText subtitle.
 */
export function ModuleHeader({
  title,
  subtitle,
  badge,
  rightContent,
  className = '',
  titleClassName = 'text-2xl font-black text-slate-900 dark:text-white tracking-tight',
}) {
  const isDarkMode = useThemeStore((s) => s.isDarkMode);

  return (
    <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${className}`}>
      <div>
        {badge && (
          <div className="mb-1.5 inline-flex items-center px-2.5 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200/70 dark:border-blue-800/60">
            <ShinyText
              text={badge}
              speed={3}
              color={isDarkMode ? '#7dd3fc' : '#1d4ed8'}
              shineColor={isDarkMode ? '#ffffff' : '#60a5fa'}
              className="text-[10px] font-black uppercase tracking-widest"
            />
          </div>
        )}
        <BlurText
          text={String(title || '')}
          trigger="load"
          animateBy="words"
          delay={45}
          stepDuration={0.22}
          distance={16}
          blur={6}
          className={titleClassName}
        />
        {subtitle && (
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</p>
        )}
      </div>
      {rightContent && <div className="shrink-0">{rightContent}</div>}
    </div>
  );
}

/**
 * Safe numeric KPI counter powered by React Bits CountUp (falls back cleanly when IntersectionObserver is absent).
 */
export function StatCountUp({ value, prefix = '', suffix = '', decimals, className = '' }) {
  const numeric = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(numeric) || typeof IntersectionObserver === 'undefined') {
    return (
      <span className={className}>
        {prefix}
        {value}
        {suffix}
      </span>
    );
  }
  return (
    <CountUp
      to={numeric}
      from={0}
      trigger="load"
      duration={0.9}
      prefix={prefix}
      suffix={suffix}
      decimals={decimals}
      className={className}
    />
  );
}
