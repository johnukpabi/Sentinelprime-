import React from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "@tanstack/react-router";
import { getRouter } from "./router";
import "./styles.css";

/* v2.3.107 Prime port: plain SPA entry (the Grok TanStack Start SSR shell is removed;
   Prime serves this build statically at /s3/). */
const el = document.getElementById("root");
if (el) {
  createRoot(el).render(
    <React.StrictMode>
      <RouterProvider router={getRouter()} />
    </React.StrictMode>
  );
}
