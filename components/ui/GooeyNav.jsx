"use client";

import { useRef, useEffect, useState } from 'react';

/* ─── CSS injected as a module-level side-effect ──────────────────────────── */
const GOOEY_CSS = `
:root {
  --linear-ease: linear(
    0, 0.068, 0.19 2.7%, 0.804 8.1%, 1.037, 1.199 13.2%, 1.245,
    1.27 15.8%, 1.274, 1.272 17.4%, 1.249 19.1%, 0.996 28%, 0.949,
    0.928 33.3%, 0.926, 0.933 36.8%, 1.001 45.6%, 1.013,
    1.019 50.8%, 1.018 54.4%, 1 63.1%, 0.995 68%, 1.001 85%, 1
  );
}

.gooey-nav-container {
  position: relative;
}

.gooey-nav-container nav {
  display: flex;
  position: relative;
  transform: translate3d(0, 0, 0.01px);
}

.gooey-nav-container nav ul {
  display: flex;
  gap: 2em;
  list-style: none;
  padding: 0 1em;
  margin: 0;
  position: relative;
  z-index: 3;
  color: white;
  text-shadow: 0 1px 1px hsl(205deg 30% 10% / 0.2);
}

.gooey-nav-container nav ul li {
  border-radius: 100vw;
  position: relative;
  cursor: pointer;
  transition: background-color 0.3s ease, color 0.3s ease, box-shadow 0.3s ease;
  box-shadow: 0 0 0.5px 1.5px transparent;
  color: white;
}

.gooey-nav-container nav ul li a {
  display: inline-block;
  padding: 0.6em 1em;
  text-decoration: none;
  color: inherit;
}

.gooey-nav-container nav ul li.active {
  background-color: hsl(205deg 30% 15% / 0.5);
  box-shadow: 0 0 0.5px 1.5px hsl(205deg 30% 10% / 0.3);
}

.gooey-nav-container .indicator {
  position: absolute;
  inset: 0;
  border-radius: 100vw;
  background-color: hsl(205deg 30% 10% / 0.5);
  box-shadow: 0 2px 10px 2px hsl(205deg 30% 5% / 0.4);
  transition: all 0.6s var(--linear-ease);
  z-index: 2;
}

.gooey-nav-container .indicator-drop {
  transition: all 0.3s ease;
  z-index: 1;
}

.gooey-nav-container .filter {
  filter: url(#goo-filter);
  position: absolute;
  inset: 0;
  z-index: 0;
  pointer-events: none;
}

.gooey-nav-container .particle {
  position: absolute;
  border-radius: 50%;
  pointer-events: none;
  z-index: 0;
}

@keyframes gooey-particle {
  0% {
    transform: translate(var(--sx), var(--sy)) scale(1) rotate(var(--r));
    opacity: 1;
  }
  80% {
    opacity: 0.8;
  }
  100% {
    transform: translate(var(--ex), var(--ey)) scale(0) rotate(var(--r));
    opacity: 0;
  }
}
`;

function injectGooeyCSS() {
  if (typeof document === 'undefined') return;
  if (document.getElementById('gooey-nav-style')) return;
  const style = document.createElement('style');
  style.id = 'gooey-nav-style';
  style.textContent = GOOEY_CSS;
  document.head.appendChild(style);
}

const GooeyNav = ({
  items,
  animationTime = 600,
  particleCount = 15,
  particleDistances = [90, 10],
  particleR = 100,
  timeVariance = 300,
  colors = [1, 2, 3, 1, 2, 3, 1, 4],
  initialActiveIndex = 0,
  onItemClick,
}) => {
  const containerRef = useRef(null);
  const navRef = useRef(null);
  const [activeIndex, setActiveIndex] = useState(initialActiveIndex);

  useEffect(() => {
    injectGooeyCSS();
  }, []);

  const noise = (n = 1) => n / 2 - Math.random() * n;

  const getXY = (distance, pointIndex, totalPoints) => {
    const angle =
      ((360 + noise(8)) / totalPoints) * pointIndex * (Math.PI / 180);
    return [distance * Math.cos(angle), distance * Math.sin(angle)];
  };

  const createParticle = (i, t, d, r) => {
    const rotate = noise(r / 10);
    return {
      start: getXY(d[0], particleCount - i, particleCount),
      end: getXY(d[1] + noise(7), particleCount - i, particleCount),
      time: t,
      scale: 1 + noise(0.2),
      color: colors[Math.floor(Math.random() * colors.length)],
      rotate:
        rotate > 0
          ? (rotate + r / 20) * 10
          : (rotate - r / 20) * 10,
    };
  };

  const COLOR_MAP = {
    1: '#00D4FF',
    2: '#6C63FF',
    3: '#8B5CF6',
    4: '#FF3CAC',
  };

  const makeParticles = (element) => {
    const d = particleDistances;
    const r = particleR;
    const bubbleTime = animationTime * 2 + timeVariance;
    element.style.setProperty('--time', `${bubbleTime}ms`);

    for (let i = 0; i < particleCount; i++) {
      const t = animationTime * 2 + noise(timeVariance * 2);
      const p = createParticle(i, t, d, r);
      element.classList.remove('active');

      setTimeout(() => {
        const particle = document.createElement('span');
        const [sx, sy] = p.start;
        const [ex, ey] = p.end;
        const size = Math.floor(Math.random() * 8 + 5);

        particle.classList.add('particle');
        particle.style.cssText = `
          --sx: ${sx}px; --sy: ${sy}px;
          --ex: ${ex}px; --ey: ${ey}px;
          --r: ${p.rotate}deg;
          width: ${size}px;
          height: ${size}px;
          background: ${COLOR_MAP[p.color] || '#00D4FF'};
          top: 50%;
          left: 50%;
          margin: -${size / 2}px 0 0 -${size / 2}px;
          animation: gooey-particle ${p.time}ms ease forwards;
        `;
        element.appendChild(particle);
        setTimeout(() => particle.remove(), p.time);
      }, 30);
    }
  };

  const handleClick = (index, item) => {
    if (index === activeIndex) return;
    setActiveIndex(index);

    // Animate particles from the newly active item
    const navEl = navRef.current;
    if (!navEl) return;
    const liEls = navEl.querySelectorAll('li');
    if (liEls[index]) makeParticles(liEls[index]);

    onItemClick?.(item, index);
  };

  const getIndicatorStyle = () => {
    if (!navRef.current) return {};
    const liEls = navRef.current.querySelectorAll('li');
    const active = liEls[activeIndex];
    if (!active) return {};
    const { offsetLeft, offsetWidth, offsetHeight, offsetTop } = active;
    return {
      left: offsetLeft,
      top: offsetTop,
      width: offsetWidth,
      height: offsetHeight,
    };
  };

  const [indicatorStyle, setIndicatorStyle] = useState({});
  useEffect(() => {
    const update = () => setIndicatorStyle(getIndicatorStyle());
    update();
    const ro = new ResizeObserver(update);
    if (navRef.current) ro.observe(navRef.current);
    return () => ro.disconnect();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeIndex]);

  return (
    <div className="gooey-nav-container" ref={containerRef}>
      {/* SVG goo filter */}
      <svg style={{ position: 'absolute', width: 0, height: 0 }} aria-hidden>
        <defs>
          <filter id="goo-filter">
            <feGaussianBlur in="SourceGraphic" stdDeviation="6" result="blur" />
            <feColorMatrix
              in="blur"
              mode="matrix"
              values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 -7"
              result="goo"
            />
            <feComposite in="SourceGraphic" in2="goo" operator="atop" />
          </filter>
        </defs>
      </svg>

      <nav ref={navRef} role="navigation" aria-label="Main navigation">
        {/* Goo background layer */}
        <div className="filter">
          <div
            className="indicator"
            style={{
              ...indicatorStyle,
              position: 'absolute',
              borderRadius: '100vw',
              background: 'rgba(108,99,255,0.35)',
              transition: 'left 0.45s cubic-bezier(0.25,1,0.5,1), top 0.45s cubic-bezier(0.25,1,0.5,1), width 0.45s cubic-bezier(0.25,1,0.5,1), height 0.45s cubic-bezier(0.25,1,0.5,1)',
            }}
          />
        </div>

        <ul>
          {items.map((item, idx) => (
            <li
              key={idx}
              className={idx === activeIndex ? 'active' : ''}
              onClick={() => handleClick(idx, item)}
            >
              {item.href ? (
                <a
                  href={item.href}
                  onClick={(e) => {
                    if (item.onClick || item.href?.startsWith('#')) {
                      e.preventDefault();
                    }
                    handleClick(idx, item);
                    if (item.href?.startsWith('#')) {
                      const el = document.querySelector(item.href);
                      el?.scrollIntoView({ behavior: 'smooth' });
                    }
                  }}
                >
                  {item.label}
                </a>
              ) : (
                <span>{item.label}</span>
              )}
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
};

export default GooeyNav;
