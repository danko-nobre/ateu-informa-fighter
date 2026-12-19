import { render } from "solid-js/web";
import { createGameController } from "./app/controller";
import { attachDebugBridge } from "./app/debug-bridge";
import { App } from "./ui/App";
import "./ui/styles/app.css";

const root = document.getElementById("root");
if (!root) {
  throw new Error("Root element #root not found");
}

const controller = createGameController();
if (import.meta.env.VITE_DISABLE_DEBUG_BRIDGE !== "1") {
  attachDebugBridge(controller);
}

render(() => <App controller={controller} />, root);
