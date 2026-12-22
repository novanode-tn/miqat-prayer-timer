import { defineConfig } from "wxt";
export default defineConfig({
  modules: ["@wxt-dev/module-react"],
  manifest: {
    name: "__MSG_name__",
    short_name: "Miqat",
    description: "__MSG_description__",
    default_locale: "en",
    minimum_chrome_version: "116",
    homepage_url: "https://github.com/novanode-tn/miqat-prayer-timer",
    permissions: ["storage", "alarms"],
    optional_permissions: ["notifications"],
    icons: { 16: "16.png", 32: "32.png", 48: "48.png", 128: "128.png" },
  },
});
