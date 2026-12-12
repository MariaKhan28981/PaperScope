import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        canvas: "#e9e6de",
        surface: "#f2f0e9",
        "surface-muted": "#e2ded4",
        line: "#c9c4b8",
        ink: "#252720",
        muted: "#65665d",
        accent: "#8a5107",
      },
      fontFamily: {
        sans: ["Arial", "Helvetica", "sans-serif"],
        serif: ["Georgia", "Cambria", "serif"],
      },
    },
  },
  plugins: [],
};
export default config;
