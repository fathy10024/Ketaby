import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        ink: "#1F2A24",
        page: "#FBF8F1",
        brand: {
          50: "#F0F5EE",
          100: "#DCE9D6",
          300: "#9FC28E",
          500: "#4C7A3E",
          600: "#3C6231",
          700: "#2E4B26",
        },
        clay: "#B5562B",
      },
      fontFamily: {
        display: ["var(--font-display)", "serif"],
        body: ["var(--font-body)", "sans-serif"],
      },
      borderRadius: {
        xl2: "1.25rem",
      },
    },
  },
  plugins: [],
};

export default config;
