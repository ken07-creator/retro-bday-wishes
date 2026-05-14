/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        midnight: "#07070f",
        neonPink: "#ff4fd8",
        neonCyan: "#4cf6ff",
        neonOrange: "#ffb16a",
        deepBlue: "#121f4a",
      },
      boxShadow: {
        neon: "0 0 15px rgba(255, 79, 216, 0.6), 0 0 30px rgba(76, 246, 255, 0.4)",
      },
    },
  },
  plugins: [],
};

