import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        canvas: "#F5F2EA",
        surface: "#FFFEFB",
        sunken: "#ECE9E0",
        line: "#DDD9CD",
        ink: "#202C3A",
        muted: "#65717D",
        accent: {
          DEFAULT: "#2F7075",
          hover: "#245B60",
          soft: "#E2EFED",
        },
        mark: "#D5E7E4",
        success: "#2F7075",
        danger: "#202C3A",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "sans-serif"],
        serif: ["var(--font-source-serif-4)", "Georgia", "serif"],
      },
    },
  },
  plugins: [require("@tailwindcss/typography")],
};
export default config;
