import { defineConfig } from "wxt";
export default defineConfig({
  modules: ["@wxt-dev/module-react"],
  manifest: {
    name: "Miqat • ميقات",
    description: "Your prayers, always in sight.",
    permissions: ["storage"],
    optional_permissions: ["geolocation"],
    icons: { 16: "16.png", 32: "32.png", 48: "48.png", 128: "128.png" },
  },
});
