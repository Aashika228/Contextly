import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./global.css";

const container = document.getElementById("root");

if (container) {
  // Use a global variable to store the root to avoid "container already passed to createRoot" warning during HMR
  const rootKey = "_reactRoot";
  let root = (window as any)[rootKey];
  
  if (!root) {
    root = createRoot(container);
    (window as any)[rootKey] = root;
  }
  
  root.render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
}
