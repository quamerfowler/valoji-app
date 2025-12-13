//DO NOT REMOVE THIS CODE
console.log("[index] Project ID is: ", process.env.EXPO_PUBLIC_VIBECODE_PROJECT_ID);
import "./global.css";
import "react-native-get-random-values";
import { LogBox } from "react-native";
LogBox.ignoreLogs([
  "Expo AV has been deprecated",
  "Disconnected from Metro",
  "Couldn't find a navigation context", // NativeWind CSS interop debug warning
]);

// Suppress NativeWind navigation context error in console
const originalConsoleLog = console.log;
console.log = (...args: unknown[]) => {
  const message = args[0];
  if (typeof message === "object" && message instanceof Error && message.message.includes("navigation context")) {
    return;
  }
  if (typeof message === "string" && message.includes("navigation context")) {
    return;
  }
  originalConsoleLog.apply(console, args);
};

import { registerRootComponent } from "expo";

import App from "./App";

// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
// It also ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately
registerRootComponent(App);
