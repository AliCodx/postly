/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "class",
  content: [
    "./App.{js,jsx,ts,tsx}",
    "./app/**/*.{js,jsx,ts,tsx}",
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        alabaster: "#F6F3EC",
        "alabaster-deep": "#ECE8DF",
        "alabaster-subtle": "#EFECE4",
        ink: "#171614",
        "ink-muted": "#5C5852",
        "ink-faint": "#8A847B",
        burnt: "#B84014",
        "burnt-pressed": "#9A330E",
      },
    },
  },
  plugins: [],
};
