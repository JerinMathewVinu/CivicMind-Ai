/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./app/**/*.{js,ts,jsx,tsx}",
    "./components/**/*.{js,ts,jsx,tsx}",
    "./context/**/*.{js,ts,jsx,tsx}",
    "./hooks/**/*.{js,ts,jsx,tsx}",
    "./lib/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      // ── CivicMind design tokens ─────────────────────────────────────────
      colors: {
        // Primary brand — civic blue-green
        civic: {
          50:  "hsl(200, 80%, 96%)",
          100: "hsl(200, 75%, 90%)",
          200: "hsl(200, 70%, 78%)",
          300: "hsl(200, 65%, 62%)",
          400: "hsl(200, 60%, 48%)",
          500: "hsl(200, 65%, 38%)",   // primary
          600: "hsl(200, 70%, 28%)",
          700: "hsl(200, 75%, 20%)",
          800: "hsl(205, 80%, 14%)",
          900: "hsl(210, 85%, 9%)",
        },
        // Accent — saffron/amber (civic energy)
        saffron: {
          50:  "hsl(36, 100%, 96%)",
          100: "hsl(36, 100%, 88%)",
          200: "hsl(36, 100%, 75%)",
          300: "hsl(36, 100%, 60%)",   // highlights
          400: "hsl(36, 95%, 48%)",
          500: "hsl(36, 90%, 40%)",
        },
        // Status colors
        status: {
          pending:     "hsl(36, 95%, 48%)",
          analyzing:   "hsl(200, 65%, 48%)",
          assigned:    "hsl(260, 65%, 58%)",
          in_progress: "hsl(215, 80%, 52%)",
          resolved:    "hsl(142, 65%, 42%)",
          duplicate:   "hsl(0, 0%, 55%)",
          escalated:   "hsl(0, 75%, 52%)",
          critical:    "hsl(0, 80%, 50%)",
          high:        "hsl(24, 90%, 50%)",
          medium:      "hsl(44, 90%, 48%)",
          low:         "hsl(142, 60%, 45%)",
        },
        // Surface palette for glassmorphism / dark-mode backgrounds
        surface: {
          900: "hsl(220, 25%, 8%)",
          800: "hsl(220, 22%, 11%)",
          700: "hsl(220, 20%, 15%)",
          600: "hsl(220, 18%, 20%)",
          glass: "hsla(220, 25%, 15%, 0.6)",
        },
        civicbg: "var(--civic-bg)",
        civicsurface: "var(--civic-surface)",
        civicsurface2: "var(--civic-surface-2)",
        civictext: "var(--civic-text)",
        civicmuted: "var(--civic-muted)",
        civiccard: "var(--civic-card-bg)",
        civicglass: "var(--civic-glass-bg)",
        civicborder: "var(--civic-border)",
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        display: ["Outfit", "system-ui", "sans-serif"],
      },
      borderRadius: {
        "2xl": "1rem",
        "3xl": "1.25rem",
        "4xl": "1.75rem",
      },
      boxShadow: {
        "glow-civic":   "0 0 20px hsla(200, 65%, 48%, 0.3)",
        "glow-saffron": "0 0 20px hsla(36, 95%, 48%, 0.35)",
        "glow-red":     "0 0 20px hsla(0, 80%, 50%, 0.3)",
        "glass":        "0 8px 32px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.08)",
        "card":         "0 2px 12px rgba(0,0,0,0.2)",
        "fab":          "0 8px 24px rgba(0,0,0,0.45)",
      },
      backgroundImage: {
        "civic-gradient":   "linear-gradient(135deg, hsl(200,65%,38%) 0%, hsl(220,75%,28%) 100%)",
        "saffron-gradient": "linear-gradient(135deg, hsl(36,95%,48%) 0%, hsl(24,90%,50%) 100%)",
        "dark-hero":        "linear-gradient(180deg, hsl(220,25%,8%) 0%, hsl(220,22%,11%) 100%)",
        "card-glass":       "linear-gradient(135deg, hsla(220,25%,18%,0.8) 0%, hsla(220,20%,14%,0.6) 100%)",
      },
      backdropBlur: {
        xs: "2px",
      },
      keyframes: {
        "fade-in-up": {
          "0%":   { opacity: "0", transform: "translateY(16px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "fade-in": {
          "0%":   { opacity: "0" },
          "100%": { opacity: "1" },
        },
        "scale-in": {
          "0%":   { opacity: "0", transform: "scale(0.95)" },
          "100%": { opacity: "1", transform: "scale(1)" },
        },
        "slide-up": {
          "0%":   { transform: "translateY(100%)" },
          "100%": { transform: "translateY(0)" },
        },
        "pulse-glow": {
          "0%, 100%": { opacity: "1" },
          "50%":      { opacity: "0.6" },
        },
        "bounce-dot": {
          "0%, 80%, 100%": { transform: "scale(0.8)", opacity: "0.5" },
          "40%":           { transform: "scale(1)",   opacity: "1" },
        },
      },
      animation: {
        "fade-in-up":  "fade-in-up 0.4s ease-out",
        "fade-in":     "fade-in 0.3s ease-out",
        "scale-in":    "scale-in 0.25s ease-out",
        "slide-up":    "slide-up 0.35s cubic-bezier(0.32,0.72,0,1)",
        "pulse-glow":  "pulse-glow 2s ease-in-out infinite",
        "bounce-dot":  "bounce-dot 1.4s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};
