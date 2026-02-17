const { getDefaultConfig } = require("expo/metro-config");

// Expo SDK 52+ auto-configures monorepos (watchFolders, resolver) when using expo/metro-config.
// Manual overrides were removed per expo doctor and https://docs.expo.dev/guides/monorepos
const config = getDefaultConfig(__dirname);
module.exports = config;
