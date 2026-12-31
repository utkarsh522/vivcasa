import * as maplibregl from "maplibre-gl";

let configured = false;

export function configureMapLibre() {
  if (configured || typeof window === "undefined") return;
  maplibregl.setWorkerUrl("/maplibre-gl-worker.mjs");
  configured = true;
}
