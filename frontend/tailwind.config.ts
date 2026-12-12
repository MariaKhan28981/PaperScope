import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        canvas: "#F4F0E6",
        surface: "#FFFFFF",
        sunken: "#EBE5D6",
        line: "#DDD5C3",
        ink: "#1C1A16",
        muted: "#6E6757",
        accent: {
          DEFAULT: "#24408E",
          hover: "#1B3270",
          soft: "#E3E9F7",
        },
        mark: "#F6D55C",
        success: "#2F7D5B",
        danger: "#B4412F",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "Arial", "sans-serif"],
        serif: ["var(--font-source-serif-4)", "Georgia", "serif"],
      },
    },
  },
  plugins: [require("@tailwindcss/typography")],
};
export default config;
