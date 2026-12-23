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

  function drawSkyAndHills() {
    const skyGrad = ctx.createLinearGradient(0, 0, 0, GAME_HEIGHT * 0.55);
    skyGrad.addColorStop(0, "#0e1a22");
    skyGrad.addColorStop(0.55, "#1b333e");
    skyGrad.addColorStop(1, "#2b4b54");
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // Distant misty monsoon ridges
    ctx.fillStyle = "#172c35";
    ctx.beginPath();
    ctx.moveTo(0, 170);
    ctx.quadraticCurveTo(180, 95, 390, 145);
    ctx.quadraticCurveTo(610, 190, 820, 110);
    ctx.lineTo(GAME_WIDTH, 135);
    ctx.lineTo(GAME_WIDTH, GAME_HEIGHT);
    ctx.lineTo(0, GAME_HEIGHT);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#1d373c";
    ctx.beginPath();
    ctx.moveTo(0, 210);
    ctx.quadraticCurveTo(240, 145, 480, 195);
    ctx.quadraticCurveTo(720, 240, GAME_WIDTH, 175);
    ctx.lineTo(GAME_WIDTH, GAME_HEIGHT);
    ctx.lineTo(0, GAME_HEIGHT);
    ctx.closePath();
    ctx.fill();
  }

  function drawTerraces(time) {
    // Hillside slope base
    ctx.fillStyle = "#233c2e";
    ctx.beginPath();
    ctx.moveTo(0, 185);
    ctx.lineTo(GAME_WIDTH, 255);
    ctx.lineTo(GAME_WIDTH, GAME_HEIGHT);
    ctx.lineTo(0, GAME_HEIGHT);
    ctx.closePath();
    ctx.fill();

    const terraces = [
      { y: 200, h: 48, xStart: 40, xEnd: 520, waterTint: "#2d5860", grassTint: "#2e5a3b" },
      { y: 256, h: 56, xStart: 85, xEnd: 680, waterTint: "#28515a", grassTint: "#2a5437" },
      { y: 320, h: 64, xStart: 120, xEnd: 820, waterTint: "#244a53", grassTint: "#274e34" },
      { y: 392, h: 72, xStart: 60, xEnd: 910, waterTint: "#20434c", grassTint: "#23472f" },
      { y: 472, h: 68, xStart: 0, xEnd: 960, waterTint: "#1b3b44", grassTint: "#1f402a" },
    ];

    terraces.forEach((t, idx) => {
      // Flooded paddy water surface
      const waterGrad = ctx.createLinearGradient(t.xStart, t.y, t.xStart, t.y + t.h);
      waterGrad.addColorStop(0, t.waterTint);
      waterGrad.addColorStop(1, "#18333b");
      ctx.fillStyle = waterGrad;
      ctx.beginPath();
      ctx.roundRect(t.xStart, t.y, t.xEnd - t.xStart, t.h, 6);
      ctx.fill();

      // Subtle monsoon sky shimmer on water
      ctx.strokeStyle = "rgba(150, 215, 220, 0.14)";
      ctx.lineWidth = 1.5;
      for (let r = 0; r < 4; r++) {
        const rx = t.xStart + 45 + r * ((t.xEnd - t.xStart - 90) / 3) + Math.sin(time * 0.0015 + r + idx) * 8;
        const ry = t.y + 14 + (r % 2) * 14;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx + 36, ry);
        ctx.stroke();
      }

      // Paddy crop rows
      ctx.strokeStyle = t.grassTint;
      ctx.lineWidth = 2;
      for (let x = t.xStart + 22; x < t.xEnd - 22; x += 26) {
        for (let row = 0; row < 2; row++) {
          const baseY = t.y + 16 + row * (t.h * 0.36);
          const sway = Math.sin(time * 0.003 + x * 0.05) * 1.5;
          ctx.beginPath();
          ctx.moveTo(x, baseY + 8);
          ctx.lineTo(x + sway, baseY);
          ctx.moveTo(x + 5, baseY + 8);
          ctx.lineTo(x + 5 + sway, baseY + 1);
          ctx.stroke();
        }
      }

      // Retaining bund (mud & stone embankment)
      ctx.fillStyle = "#3a4538";
      ctx.fillRect(t.xStart - 4, t.y + t.h - 6, t.xEnd - t.xStart + 8, 10);
      ctx.fillStyle = "#4d5948";
      ctx.fillRect(t.xStart - 4, t.y + t.h - 6, t.xEnd - t.xStart + 8, 3);
    });
  }

  function drawWaterChannels(time) {
    // Narrow stone-lined channels connecting upper hillside to lower terraces
    const channels = [
      { x1: 240, y1: 185, x2: 260, y2: 256, w: 18 },
      { x1: 440, y1: 248, x2: 455, y2: 320, w: 20 },
      { x1: 630, y1: 312, x2: 650, y2: 392, w: 22 },
      { x1: 340, y1: 384, x2: 355, y2: 472, w: 22 },
    ];

    channels.forEach((ch, idx) => {
      // Stone channel walls
      ctx.fillStyle = "#49534c";
      ctx.beginPath();
      ctx.moveTo(ch.x1 - ch.w / 2 - 4, ch.y1);
      ctx.lineTo(ch.x1 + ch.w / 2 + 4, ch.y1);
      ctx.lineTo(ch.x2 + ch.w / 2 + 4, ch.y2);
      ctx.lineTo(ch.x2 - ch.w / 2 - 4, ch.y2);
      ctx.closePath();
      ctx.fill();

      // Flowing water inside channel
      ctx.fillStyle = "#357882";
      ctx.beginPath();
      ctx.moveTo(ch.x1 - ch.w / 2, ch.y1);
      ctx.lineTo(ch.x1 + ch.w / 2, ch.y1);
      ctx.lineTo(ch.x2 + ch.w / 2, ch.y2);
      ctx.lineTo(ch.x2 - ch.w / 2, ch.y2);
      ctx.closePath();
      ctx.fill();

      // Animated flow streaks
      ctx.strokeStyle = "rgba(180, 240, 245, 0.45)";
      ctx.lineWidth = 1.5;
      const offset = ((time * 0.06 + idx * 17) % 24) / 24;
      for (let s = 0; s < 3; s++) {
        const t = (s / 3 + offset) % 1;
        const fx = ch.x1 + (ch.x2 - ch.x1) * t;
        const fy = ch.y1 + (ch.y2 - ch.y1) * t;
        ctx.beginPath();
        ctx.moveTo(fx, fy - 4);
        ctx.lineTo(fx + 2, fy + 5);
        ctx.stroke();
      }
    });
  }

  function drawSluiceGate(x, y, width, openRatio) {
    const pierW = 7;
    const gateH = 26;

    // Stone piers
    ctx.fillStyle = "#5c665f";
    ctx.fillRect(x - width / 2 - pierW, y - gateH, pierW, gateH + 8);
    ctx.fillRect(x + width / 2, y - gateH, pierW, gateH + 8);

    // Top timber crossbar
    ctx.fillStyle = "#5e432c";
    ctx.fillRect(x - width / 2 - pierW - 2, y - gateH - 4, width + pierW * 2 + 4, 6);

    // Movable wooden sluice board
    const lift = openRatio * 14;
    ctx.fillStyle = "#7a583b";
    ctx.fillRect(x - width / 2, y - gateH + 4 - lift, width, gateH - 6);

    // Iron reinforcement & handle
    ctx.fillStyle = "#2b3336";
    ctx.fillRect(x - width / 2, y - gateH + 10 - lift, width, 2);
    ctx.fillRect(x - 2, y - gateH - 12 - lift, 4, 12);
    ctx.beginPath();
    ctx.arc(x, y - gateH - 13 - lift, 4, 0, Math.PI * 2);
    ctx.strokeStyle = "#95a5a6";
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  function drawLandscapeDetails() {
    // Mossy boulders & hillside foliage
    const rocks = [
      { x: 26, y: 196, r: 14 },
      { x: 550, y: 215, r: 12 },
      { x: 745, y: 295, r: 16 },
      { x: 880, y: 375, r: 18 },
      { x: 42, y: 458, r: 15 },
    ];
    rocks.forEach((rk) => {
      ctx.fillStyle = "#3f4a45";
      ctx.beginPath();
      ctx.ellipse(rk.x, rk.y, rk.r, rk.r * 0.65, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#34593d";
      ctx.beginPath();
      ctx.ellipse(rk.x - 2, rk.y - 3, rk.r * 0.7, rk.r * 0.3, 0, 0, Math.PI * 2);
      ctx.fill();
    });

    // Sluice gates at channel junctions
    drawSluiceGate(250, 204, 20, 0.35);
    drawSluiceGate(448, 266, 22, 0.55);
    drawSluiceGate(640, 330, 24, 0.25);
    drawSluiceGate(348, 402, 24, 0.5);
  }

  function drawMonsoonRain(time) {
    ctx.strokeStyle = "rgba(185, 225, 235, 0.18)";
    ctx.lineWidth = 1;
    const dropCount = 70;
    for (let i = 0; i < dropCount; i++) {
      const rx = ((i * 97 + time * 0.18) % (GAME_WIDTH + 60)) - 30;
      const ry = ((i * 53 + time * 0.55) % (GAME_HEIGHT + 40)) - 20;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 5, ry + 14);
      ctx.stroke();
    }
  }

  function render(time) {
    ctx.clearRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    drawSkyAndHills();
    drawTerraces(time);
    drawWaterChannels(time);
    drawLandscapeDetails();
    drawMonsoonRain(time);
  }

  function gameLoop(timestamp) {
    render(timestamp);
    window.requestAnimationFrame(gameLoop);
  }

  window.addEventListener("resize", configureCanvas);
  configureCanvas();
  window.requestAnimationFrame(gameLoop);
}
