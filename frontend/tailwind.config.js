/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        canvas: "#f7f8fa",
        brand: {
          50: "#f2f1ff",
          100: "#e8e6ff",
          200: "#d4d0ff",
          300: "#b7b0ff",
          400: "#958aff",
          500: "#7669f5",
          600: "#6250e6",
          700: "#5140cc",
          800: "#4236a8",
          900: "#382f87",
        },
      },
      boxShadow: {
        card: "0 1px 2px rgb(15 23 42 / 0.03), 0 4px 14px rgb(15 23 42 / 0.025)",
      },
    },
  },
  plugins: [],
};
