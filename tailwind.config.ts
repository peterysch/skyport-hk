import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        navy: "#0B1E36",
        navy2: "#122A47",
        ink: "#0F172A",
        paper: "#F7F8FA",
        line: "#E3E7ED",
        board: "#101723",
        cell: "#1A2331",
        amber: "#F0A11B",
        green: "#2FBF71",
        red: "#E5484D",
        sky: "#2E7DD1",
        muted: "#6B7684",
        faint: "#98A2B3",
      },
      fontFamily: {
        sans: [
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "PingFang HK",
          "Noto Sans HK",
          "Microsoft JhengHei",
          "Helvetica Neue",
          "Arial",
          "sans-serif",
        ],
        mono: ["SFMono-Regular", "Menlo", "Consolas", "Liberation Mono", "monospace"],
        display: ["Helvetica Neue", "Arial", "PingFang HK", "Noto Sans HK", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(11,30,54,0.04), 0 8px 24px rgba(11,30,54,0.06)",
        float: "0 12px 32px rgba(11,30,54,0.16)",
      },
      keyframes: {
        "fade-up": {
          from: { opacity: "0", transform: "translateY(6px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        pulseDot: {
          "0%, 100%": { opacity: "1", transform: "scale(1)" },
          "50%": { opacity: "0.35", transform: "scale(0.82)" },
        },
        flipIn: {
          from: { transform: "rotateX(-90deg)", opacity: "0.2" },
          to: { transform: "rotateX(0deg)", opacity: "1" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.45s cubic-bezier(0.22,1,0.36,1) both",
        pulseDot: "pulseDot 1.8s ease-in-out infinite",
        flipIn: "flipIn 0.35s ease-out both",
      },
    },
  },
  plugins: [],
};

export default config;
