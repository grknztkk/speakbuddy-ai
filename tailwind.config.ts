import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./hooks/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        cream: "#FBF8F2",
        ink: "#1E2235",
        brand: {
          DEFAULT: "#22C55E",
          deep: "#16A34A",
        },
        grape: {
          DEFAULT: "#7C5CFC",
          deep: "#6440E0",
        },
        lime: "#A3E635",
        violet: "#A78BFA",
        soft: {
          red: "#F87171",
          green: "#34D399",
        },
      },
      fontFamily: {
        sans: [
          "var(--font-sans)",
          "ui-rounded",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "system-ui",
          "sans-serif",
        ],
      },
      boxShadow: {
        soft: "0 18px 50px -20px rgba(40, 30, 80, 0.30)",
        pill: "0 8px 24px -10px rgba(40, 30, 80, 0.35)",
      },
      borderRadius: {
        "4xl": "2rem",
      },
      keyframes: {
        "orb-pulse": {
          "0%, 100%": { transform: "scale(1)", opacity: "0.95" },
          "50%": { transform: "scale(1.05)", opacity: "1" },
        },
        "orb-ring": {
          "0%": { transform: "scale(0.85)", opacity: "0.7" },
          "100%": { transform: "scale(1.6)", opacity: "0" },
        },
        "orb-spin": {
          to: { transform: "rotate(360deg)" },
        },
        "wave-bounce": {
          "0%, 100%": { transform: "scaleY(0.4)" },
          "50%": { transform: "scaleY(1)" },
        },
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        "orb-pulse": "orb-pulse 3s ease-in-out infinite",
        "orb-ring": "orb-ring 1.8s ease-out infinite",
        "orb-spin": "orb-spin 1.4s linear infinite",
        "fade-up": "fade-up 0.4s ease-out both",
      },
    },
  },
  plugins: [],
};

export default config;
