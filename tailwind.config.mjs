/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        trade: {
          bg: "#09090b", // Ultra-dark crisp obsidian (Zero brown)
          surface: "#121216", // Modern sleek card
          panel: "#18181e", // Elevated panel
          card: "#1e1e26",
          hover: "#262632",
          border: "#272732", // Sharp modern border
          borderLight: "#3f3f50",
          gold: "#f1b844", // Clean vibrant champagne gold
          goldSoft: "#fde68a",
          goldDark: "#b4821a",
          ink: "#f4f4f7", // Pure clean text
          muted: "#9494a6", // Crisp modern muted
          subtle: "#5c5c6f",
          success: "#10b981",
          warning: "#f59e0b",
          danger: "#f43f5e",
          info: "#38bdf8",
        },
      },
      fontFamily: {
        sans: [
          "'Plus Jakarta Sans'",
          "-apple-system",
          "BlinkMacSystemFont",
          "'Segoe UI'",
          "Roboto",
          "sans-serif",
        ],
        serif: ["'Playfair Display'", "Georgia", "serif"],
      },
      boxShadow: {
        modern: "0 10px 30px -10px rgba(0, 0, 0, 0.5)",
        goldGlow: "0 0 25px -5px rgba(241, 184, 68, 0.25)",
        goldGlowSm: "0 0 15px -3px rgba(241, 184, 68, 0.2)",
      },
    },
  },
  plugins: [],
};
