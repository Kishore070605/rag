/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Custom color palette tailored for ChatGPT style layout
        chatBg: {
          light: '#ffffff',
          dark: '#212121',
        },
        sidebarBg: {
          light: '#f9f9f9',
          dark: '#171717',
        },
        chatInput: {
          light: '#f4f4f4',
          dark: '#2f2f2f',
        },
        primary: {
          DEFAULT: '#10a37f', // OpenAI Green
          hover: '#0d8a6b',
        }
      },
      animation: {
        'typing': 'blink 1.2s infinite'
      },
      keyframes: {
        blink: {
          '0%, 100%': { opacity: 1 },
          '50%': { opacity: 0 }
        }
      }
    },
  },
  plugins: [],
}
