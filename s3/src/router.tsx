import { createRouter } from "@tanstack/react-router";
import { AppErrorComponent } from "@/lib/error-component";
import { previewPathRewrite } from "@/lib/preview-path-prefix";
import { routeTree } from "./routeTree.gen";

export function getRouter() {
  return createRouter({
    routeTree,
    basepath: import.meta.env.BASE_URL || "/",   /* v2.3.107 served under /s3/ inside Prime */
    rewrite: previewPathRewrite(),
    defaultErrorComponent: AppErrorComponent,
  });
}
