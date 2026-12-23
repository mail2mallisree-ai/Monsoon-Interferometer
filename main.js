"use strict";

const GAME_WIDTH = 960;
const GAME_HEIGHT = 540;

const container = document.querySelector("#game-container");
const canvas = document.querySelector("#game-canvas");
const status = document.querySelector("#canvas-status");
const ctx = canvas ? canvas.getContext("2d") : null;

if (!container || !canvas || !ctx) {
  if (status) {
    status.textContent = "2D Canvas is unavailable in this browser.";
  }
} else {
  function configureCanvas() {
    const pixelRatio = window.devicePixelRatio || 1;
    canvas.width = GAME_WIDTH * pixelRatio;
    canvas.height = GAME_HEIGHT * pixelRatio;
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  }

  function render() {
    ctx.clearRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // Base game screen background
    ctx.fillStyle = "#0b1218";
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // Subtle reference grid
    ctx.strokeStyle = "rgba(118, 214, 193, 0.08)";
    ctx.lineWidth = 1;
    const gridSize = 48;

    for (let x = gridSize; x < GAME_WIDTH; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, GAME_HEIGHT);
      ctx.stroke();
    }

    for (let y = gridSize; y < GAME_HEIGHT; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(GAME_WIDTH, y);
      ctx.stroke();
    }

    // Center title indicator
    ctx.fillStyle = "#76d6c1";
    ctx.font = '600 14px "Segoe UI", sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("MONSOON INTERFEROMETER — 2D GAME CANVAS READY", GAME_WIDTH / 2, GAME_HEIGHT / 2);
  }

  function gameLoop() {
    render();
    window.requestAnimationFrame(gameLoop);
  }

  window.addEventListener("resize", configureCanvas);
  configureCanvas();
  window.requestAnimationFrame(gameLoop);
}
