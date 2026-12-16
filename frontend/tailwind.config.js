/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ink: {
          DEFAULT: "#F8F3EC",
          surface: "#FFFCF8",
          raised: "#F1E6DA",
          line: "#E8DACB",
        },
        coral: {
          DEFAULT: "#F15A29",
          soft: "#FF8154",
          dim: "#CE4318",
        },
        gold: {
          DEFAULT: "#9A5B24",
        },
        moss: {
          DEFAULT: "#527A52",
        },
        cream: {
          DEFAULT: "#382820",
          muted: "#89766A",
        },
        peach: "#F4C7A7",
        cocoa: "#35231C",
      },
      fontFamily: {
        display: ["'Bebas Neue'", "sans-serif"],
        subtitle: ["Montserrat", "sans-serif"],
        signature: ["'Brittany Signature'", "Allura", "cursive"],
        body: ["Manrope", "sans-serif"],
      },
      borderRadius: {
        sm: "10px",
        DEFAULT: "14px",
        lg: "20px",
        xl: "28px",
        "2xl": "34px",
      },
      boxShadow: {
        soft: "0 12px 40px rgba(77, 48, 31, 0.08)",
        card: "0 5px 20px rgba(77, 48, 31, 0.06)",
        float: "0 16px 45px rgba(64, 38, 24, 0.16)",
      },
    },
  },
  plugins: [],
};
