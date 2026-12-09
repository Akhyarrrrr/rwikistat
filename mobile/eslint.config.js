const { defineConfig } = require("eslint/config");
const expoConfig = require("eslint-config-expo/flat");

module.exports = defineConfig([
  expoConfig,
  // Retain the 4.0.3 screen structure while adopting SDK 58's lint rules.
  {
    files: ["app/**/*.tsx"],
    rules: {
      "react-hooks/set-state-in-effect": "warn",
      "react-hooks/static-components": "warn",
    },
  },
  { ignores: ["dist*/**", ".migration-cache/**"] },
]);
