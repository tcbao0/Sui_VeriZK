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
        sui: {
          purple: "#6F37FF",
          blue: "#28B4F9",
          dark: "#0A0A0F",
          light: "#F5F5F7",
        },
        bgDark: "#0A0A0F",
        surface: "#11111A",
        primary: "#28B4F9",
        cta: "#6F37FF",
      },
      fontFamily: {
        sans: ['"DM Sans"', 'system-ui', 'sans-serif'],
        space: ['"Space Grotesk"', 'sans-serif'],
      },
    },
  },
  plugins: [],
};

export default config;
