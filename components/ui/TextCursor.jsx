"use client";

import { useState, useEffect, useRef, useCallback } from 'react';
import { AnimatePresence, motion } from 'motion/react';

let idCounter = 0;

export default function TextCursor({
  text = '✨',
  delay = 0,
  spacing = 100,
  followMouseDirection = true,
  randomFloat = true,
  exitDuration = 0.5,
  removalInterval = 20,
  maxPoints = 10,
}) {
  const [points, setPoints] = useState([]);
  const lastPos = useRef(null);
  const lastAngle = useRef(0);

  const addPoint = useCallback(
    (x, y, angle) => {
      const id = idCounter++;
      const floatX = randomFloat ? (Math.random() - 0.5) * 30 : 0;
      const floatY = randomFloat ? (Math.random() - 0.5) * 30 : 0;
      setPoints((prev) => {
        const next = [...prev, { id, x, y, angle, floatX, floatY }];
        return next.length > maxPoints ? next.slice(next.length - maxPoints) : next;
      });
    },
    [maxPoints, randomFloat]
  );

  useEffect(() => {
    let moved = 0;

    const handleMouseMove = (e) => {
      const { clientX: x, clientY: y } = e;

      if (lastPos.current) {
        const dx = x - lastPos.current.x;
        const dy = y - lastPos.current.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        moved += dist;

        if (followMouseDirection) {
          lastAngle.current = Math.atan2(dy, dx) * (180 / Math.PI);
        }

        if (moved >= spacing) {
          addPoint(x, y, lastAngle.current);
          moved = 0;
        }
      }

      lastPos.current = { x, y };
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [spacing, followMouseDirection, addPoint]);

  // Remove oldest point at interval
  useEffect(() => {
    const interval = setInterval(() => {
      setPoints((prev) => (prev.length > 0 ? prev.slice(1) : prev));
    }, removalInterval);
    return () => clearInterval(interval);
  }, [removalInterval]);

  return (
    <AnimatePresence>
      {points.map((pt) => (
        <motion.div
          key={pt.id}
          initial={{ opacity: 1, scale: 1, x: pt.x, y: pt.y }}
          animate={{
            opacity: [1, 0.8, 0],
            scale: [1, 1.1, 0.5],
            x: pt.x + pt.floatX,
            y: pt.y + pt.floatY - 20,
          }}
          exit={{ opacity: 0 }}
          transition={{ duration: exitDuration, ease: 'easeOut' }}
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            pointerEvents: 'none',
            zIndex: 9999,
            userSelect: 'none',
            fontSize: '1.25rem',
            transform: followMouseDirection
              ? `rotate(${pt.angle}deg)`
              : 'none',
          }}
        >
          {text}
        </motion.div>
      ))}
    </AnimatePresence>
  );
}
