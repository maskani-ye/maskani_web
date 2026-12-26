import type { Config } from "tailwindcss";
import forms from "@tailwindcss/forms";
import { AppDecorationStyles } from "./lib/core/themes/app_decoration_styles";
import { AppLightTheme, AppTheme } from "./lib/core/themes/app_themes";

const config: Config = {
  content: ["./components/**/*.{ts,tsx}", "./app/**/*.{ts,tsx}"],
  theme: {
    screens: AppDecorationStyles.screens,
    extend: AppLightTheme.theme,
  },
  plugins: [forms, AppTheme],
};
export default config;
