/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ocean: "#0e7490",
        slateDeep: "#0f172a"
      }
    }
  },
  plugins: []
};
