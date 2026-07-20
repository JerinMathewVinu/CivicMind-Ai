"use client";

import { motion } from "motion/react";
import { MapPin, Cpu, Users } from "lucide-react";

export function LoadingScreen({ message = "Initializing CivicMind…" }) {
  return (
    <div
      className="fixed inset-0 z-[9999] flex flex-col items-center justify-center"
      style={{ background: "hsl(220, 25%, 8%)" }}
    >
      {/* Ambient glow circles */}
      <div
        className="absolute w-80 h-80 rounded-full opacity-10 blur-3xl"
        style={{ background: "radial-gradient(circle, hsl(200,65%,48%) 0%, transparent 70%)", top: "10%", left: "50%", transform: "translateX(-50%)" }}
      />
      <div
        className="absolute w-64 h-64 rounded-full opacity-8 blur-3xl"
        style={{ background: "radial-gradient(circle, hsl(260,65%,55%) 0%, transparent 70%)", bottom: "15%", right: "10%" }}
      />

      <motion.div
        className="relative flex flex-col items-center text-center px-8"
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: "easeOut" }}
      >
        {/* Logo ring */}
        <motion.div
          className="relative mb-8"
          animate={{ scale: [1, 1.04, 1] }}
          transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut" }}
        >
          {/* Outer spinning ring */}
          <motion.div
            className="absolute inset-0 rounded-full"
            style={{
              background: "conic-gradient(from 0deg, hsl(200,65%,48%), hsl(260,65%,55%), hsl(36,95%,48%), hsl(200,65%,48%))",
              padding: "3px",
              borderRadius: "9999px",
              width: "96px",
              height: "96px",
            }}
            animate={{ rotate: 360 }}
            transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
          />
          {/* Inner dark circle */}
          <div
            className="w-24 h-24 rounded-full flex items-center justify-center"
            style={{ background: "hsl(220,25%,8%)", position: "relative", zIndex: 1, margin: "3px" }}
          >
            <MapPin className="w-10 h-10" style={{ color: "hsl(200,65%,62%)" }} />
          </div>
        </motion.div>

        {/* App name */}
        <motion.h1
          className="text-3xl font-bold mb-1"
          style={{
            fontFamily: "'Outfit', sans-serif",
            background: "linear-gradient(135deg, hsl(200,65%,72%) 0%, hsl(200,65%,52%) 100%)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            backgroundClip: "text",
          }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
        >
          CivicMind
        </motion.h1>

        <motion.p
          className="text-sm mb-10"
          style={{ color: "hsl(220, 15%, 50%)" }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
        >
          {message}
        </motion.p>

        {/* Dots loader */}
        <div className="flex gap-2 mb-10">
          {[0, 1, 2].map((i) => (
            <motion.div
              key={i}
              className="w-2 h-2 rounded-full"
              style={{ background: "hsl(200, 65%, 48%)" }}
              animate={{ scale: [0.8, 1.3, 0.8], opacity: [0.4, 1, 0.4] }}
              transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.2 }}
            />
          ))}
        </div>

        {/* Feature badges */}
        <motion.div
          className="flex gap-3 flex-wrap justify-center"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8 }}
        >
          {[
            { icon: Cpu,   label: "AI-Powered" },
            { icon: Users, label: "Crowdsourced" },
            { icon: MapPin,label: "Geotagged" },
          ].map(({ icon: Icon, label }) => (
            <div
              key={label}
              className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full"
              style={{
                background: "hsla(220,25%,18%,0.8)",
                border: "1px solid hsla(220,30%,50%,0.12)",
                color: "hsl(220,15%,60%)",
              }}
            >
              <Icon className="w-3 h-3" style={{ color: "hsl(200,65%,55%)" }} />
              {label}
            </div>
          ))}
        </motion.div>
      </motion.div>
    </div>
  );
}
