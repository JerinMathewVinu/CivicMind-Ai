import { useState, useRef } from 'react';
import { motion, useMotionValue, useAnimationFrame, useTransform } from 'motion/react';

export default function GradientText({
  children,
  className = '',
  colors = ['#5227FF', '#FF9FFC', '#B497CF'],
  animationSpeed = 8,
  showBorder = false,
  direction = 'horizontal',
  pauseOnHover = false,
  yoyo = true,
}) {
  const [isPaused, setIsPaused] = useState(false);
  const progress = useMotionValue(0);
  const elapsedRef = useRef(0);
  const lastTimeRef = useRef(null);

  const animationDuration = animationSpeed * 1000;

  useAnimationFrame((time) => {
    if (isPaused) {
      lastTimeRef.current = null;
      return;
    }
    if (lastTimeRef.current === null) {
      lastTimeRef.current = time;
      return;
    }
    const deltaTime = time - lastTimeRef.current;
    lastTimeRef.current = time;
    elapsedRef.current += deltaTime;

    if (yoyo) {
      const fullCycle = animationDuration * 2;
      const cycleTime = elapsedRef.current % fullCycle;
      if (cycleTime < animationDuration) {
        progress.set(cycleTime / animationDuration);
      } else {
        progress.set(1 - (cycleTime - animationDuration) / animationDuration);
      }
    } else {
      progress.set((elapsedRef.current % animationDuration) / animationDuration);
    }
  });

  const gradientStops = colors.join(', ');
  const backgroundSize = `${colors.length * 100}%`;

  const backgroundPosition = useTransform(progress, (val) => {
    if (direction === 'horizontal') {
      return `${val * 100}% center`;
    }
    return `center ${val * 100}%`;
  });

  const gradientDirection =
    direction === 'horizontal' ? 'to right' : 'to bottom';

  return (
    <span
      className={`animated-gradient-text ${showBorder ? 'with-border' : ''} ${className}`}
      onMouseEnter={() => pauseOnHover && setIsPaused(true)}
      onMouseLeave={() => pauseOnHover && setIsPaused(false)}
      style={{ display: 'inline-block', position: 'relative' }}
    >
      {showBorder && (
        <motion.span
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: 'inherit',
            padding: '1px',
            background: `linear-gradient(${gradientDirection}, ${gradientStops})`,
            backgroundSize,
            backgroundPosition,
            WebkitMask:
              'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
            WebkitMaskComposite: 'xor',
            maskComposite: 'exclude',
            pointerEvents: 'none',
          }}
        />
      )}
      <motion.span
        style={{
          backgroundImage: `linear-gradient(${gradientDirection}, ${gradientStops})`,
          backgroundSize,
          backgroundPosition,
          backgroundClip: 'text',
          WebkitBackgroundClip: 'text',
          color: 'transparent',
          display: 'inline',
        }}
      >
        {children}
      </motion.span>
    </span>
  );
}
