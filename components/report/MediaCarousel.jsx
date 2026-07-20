"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { ChevronLeft, ChevronRight, Play } from "lucide-react";

/**
 * MediaCarousel
 * Accepts an array of { id, type: 'image'|'video', url, thumbnail? }
 * (same shape as Supabase-stored media from the reports table)
 */
export function MediaCarousel({ media = [], className = "" }) {
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);

  if (!media.length) return null;

  const current = media[index];

  const go = (dir) => {
    setDirection(dir);
    setIndex((prev) => (prev + dir + media.length) % media.length);
  };

  const variants = {
    enter:  (d) => ({ opacity: 0, x: d * 30, scale: 0.98 }),
    center: { opacity: 1, x: 0, scale: 1 },
    exit:   (d) => ({ opacity: 0, x: -d * 30, scale: 0.98 }),
  };

  return (
    <div className={`relative overflow-hidden rounded-2xl ${className}`} style={{ minHeight: "200px" }}>
      {/* Media display */}
      <AnimatePresence custom={direction} mode="wait">
        <motion.div
          key={index}
          custom={direction}
          variants={variants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ duration: 0.25, ease: "easeInOut" }}
          className="w-full h-full absolute inset-0"
        >
          {current.type === "image" ? (
            <img
              src={current.url}
              alt={`Media ${index + 1}`}
              className="w-full h-full object-cover"
              onError={(e) => {
                e.target.src = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='300'%3E%3Crect fill='%23111827' width='400' height='300'/%3E%3Ctext x='50%25' y='50%25' text-anchor='middle' fill='%23374151' font-size='14' dy='.3em'%3EImage unavailable%3C/text%3E%3C/svg%3E";
              }}
            />
          ) : (
            <div className="relative w-full h-full flex items-center justify-center bg-black">
              <img
                src={current.thumbnail || current.url}
                alt={`Video ${index + 1}`}
                className="w-full h-full object-cover"
              />
              <div
                className="absolute inset-0 flex items-center justify-center"
                style={{ background: "rgba(0,0,0,0.35)" }}
              >
                <div
                  className="w-16 h-16 rounded-full flex items-center justify-center"
                  style={{ background: "rgba(255,255,255,0.92)" }}
                >
                  <Play className="w-7 h-7 ml-1 text-gray-800" />
                </div>
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      {/* Nav arrows */}
      {media.length > 1 && (
        <>
          <button
            id="carousel-prev"
            onClick={(e) => { e.stopPropagation(); go(-1); }}
            className="absolute left-2 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full flex items-center justify-center transition-all"
            style={{ background: "rgba(0,0,0,0.55)", color: "#fff", backdropFilter: "blur(4px)" }}
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            id="carousel-next"
            onClick={(e) => { e.stopPropagation(); go(1); }}
            className="absolute right-2 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full flex items-center justify-center transition-all"
            style={{ background: "rgba(0,0,0,0.55)", color: "#fff", backdropFilter: "blur(4px)" }}
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </>
      )}

      {/* Counter badge */}
      {media.length > 1 && (
        <div
          className="absolute top-3 right-3 z-10 text-xs px-2 py-0.5 rounded-full text-white"
          style={{ background: "rgba(0,0,0,0.65)", backdropFilter: "blur(4px)" }}
        >
          {index + 1}/{media.length}
        </div>
      )}

      {/* Dot indicators */}
      {media.length > 1 && (
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 flex gap-1.5">
          {media.map((_, i) => (
            <button
              key={i}
              id={`carousel-dot-${i}`}
              onClick={(e) => { e.stopPropagation(); setDirection(i > index ? 1 : -1); setIndex(i); }}
              className="transition-all rounded-full"
              style={{
                width: i === index ? "20px" : "6px",
                height: "6px",
                background: i === index ? "rgba(255,255,255,0.95)" : "rgba(255,255,255,0.4)",
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
