import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        stripe: {
          purple: "#635BFF",
          dark: "#0A2540",
          light: "#F6F9FC",
          green: "#00D924",
          pink: "#FF5996",
          cyan: "#11EFE3",
          border: "#E3E8EE",
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
      },
      boxShadow: {
        card: "0 4px 24px rgba(10, 37, 64, 0.08)",
        "card-hover": "0 8px 40px rgba(10, 37, 64, 0.14)",
      },
      borderRadius: {
        card: "12px",
      },
    },
  },
  plugins: [],
};

export default config;
