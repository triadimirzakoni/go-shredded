import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    // Ini akan menyuruh Tailwind mencari ke SEMUA kemungkinan folder Anda!
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {},
  },
  plugins: [],
};
export default config;