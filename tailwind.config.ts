import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        lumica: {
          50: "#FFF5F9",
          100: "#FCE7F3",
          200: "#FBCFE8",
          300: "#F9A8D4",
          400: "#F472B6",
          500: "#F0529C",
          600: "#DB2777",
          700: "#BE185D",
          800: "#9D174D",
          900: "#831843",
        },
        ink: {
          DEFAULT: "#1E2433",
          muted: "#5B6475",
          subtle: "#8B95A5",
        },
      },
      fontFamily: {
        serif: ["var(--font-playfair)", "Georgia", "serif"],
        sans: ["var(--font-jakarta)", "system-ui", "sans-serif"],
      },
      boxShadow: {
        soft: "0 10px 40px -12px rgba(240, 82, 156, 0.14)",
        card: "0 4px 24px -4px rgba(30, 36, 51, 0.06)",
        pink: "0 8px 24px -6px rgba(240, 82, 156, 0.35)",
      },
    },
  },
  plugins: [],
};

export default config;
