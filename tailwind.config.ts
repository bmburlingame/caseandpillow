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
        ivory: "#F7F4EE",
        linen: "#EFEAE0",
        sand: "#E3DACB",
        olive: {
          DEFAULT: "#667052",
          light: "#818C6B",
          dark: "#4C543C",
          muted: "#DDE2D4",
        },
        terracotta: {
          DEFAULT: "#B66345",
          light: "#CE7E60",
          dark: "#934C32",
          muted: "#F2DDD4",
        },
        charcoal: "#25221E",
        stone: "#625B52",
      },
      fontFamily: {
        serif: ["var(--font-serif)", "Georgia", "serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
