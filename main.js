"use strict";

const canvas = document.querySelector("#visualization");
const status = document.querySelector("#canvas-status");
const context = canvas.getContext("2d");

if (!context) {
  status.textContent = "Canvas is unavailable in this browser.";
} else {
  function resizeCanvas() {
    const bounds = canvas.getBoundingClientRect();
    const pixelRatio = window.devicePixelRatio || 1;

    canvas.width = Math.round(bounds.width * pixelRatio);
    canvas.height = Math.round(bounds.height * pixelRatio);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    context.clearRect(0, 0, bounds.width, bounds.height);
  }

  window.addEventListener("resize", resizeCanvas);
  resizeCanvas();
}
