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
  const PLAYABLE_BOUNDS = {
    minX: 0,
    maxX: GAME_WIDTH,
    minY: 0,
    maxY: GAME_HEIGHT,
  };

  const CHANNEL_BOUNDARIES = [
    { x1: 240, y1: 185, x2: 260, y2: 256, w: 18 },
    { x1: 440, y1: 248, x2: 455, y2: 320, w: 20 },
    { x1: 630, y1: 312, x2: 650, y2: 392, w: 22 },
    { x1: 340, y1: 384, x2: 355, y2: 472, w: 22 },
  ];

  const SPLITTER_MOVE_STEP = 12;
  const WAVE_NUMBER = 0.045;
  const WAVE_ATTENUATION = 0.0045;
  const ALIGNMENT_THRESHOLD = 0.8;

  const levelState = {
    level: 1,
    title: "Level 1: Calm Hillside Paddy Sluice",
    introMode: true,
    completed: false,
    failed: false,
  };

  function saveLevelState(levelNumber) {
    levelStates[levelNumber] = {
      level: { ...levelState },
      gravity: { ...gravityState },
      monsoon: { ...monsoonState },
      physics: { ...physicsState },
      player: { ...playerState },
      sluiceGates: sluiceGates.map((gate) => ({ ...gate })),
      waveSplitters: waveSplitters.map((splitter) => ({ ...splitter })),
      interferometers: interferometers.map((interferometer) => ({ ...interferometer })),
    };
  }

  function loadLevel(levelNumber, reset = false) {
    if (!reset) {
      const saved = levelStates[levelNumber];
      if (saved) {
        Object.assign(levelState, saved.level);
        Object.assign(gravityState, saved.gravity);
        Object.assign(monsoonState, saved.monsoon);
        Object.assign(physicsState, saved.physics);
        Object.assign(playerState, saved.player);
        sluiceGates.splice(0, sluiceGates.length, ...saved.sluiceGates.map((gate) => ({ ...gate })));
        waveSplitters.splice(0, waveSplitters.length, ...saved.waveSplitters.map((splitter) => ({ ...splitter })));
        interferometers.splice(
          0,
          interferometers.length,
          ...saved.interferometers.map((interferometer) => ({ ...interferometer }))
        );
        interactiveObjects.splice(0, interactiveObjects.length, ...sluiceGates, ...waveSplitters, ...interferometers);
        return;
      }
    }

    if (reset) {
      levelStates[levelNumber] = undefined;
    }

    levelState.level = levelNumber;
    levelState.completed = false;
    levelState.failed = false;
    levelState.introMode = levelNumber === 1;
    levelState.title =
      levelNumber === 1
        ? "Level 1: Calm Hillside Paddy Sluice"
        : "Level 2: Multi-Node Monsoon Cascade";

    playerState.selectedId = null;
    playerState.hoveredId = null;
    playerState.draggingId = null;
    playerState.pointerX = -1;
    playerState.pointerY = -1;
    playerState.hasDragged = false;

    gravityState.directionIndex = 0;
    gravityState.x = GRAVITY_DIRECTIONS[0].x;
    gravityState.y = GRAVITY_DIRECTIONS[0].y;
    gravityState.label = GRAVITY_DIRECTIONS[0].label;
    gravityState.actionCount = 0;
    gravityState.lastFrameTime = 0;

    monsoonState.waterLevel = 0.25;
    monsoonState.overflowing = false;
    monsoonState.overflowTimer = 0;
    monsoonState.channelFlowSpeed = 1;
    monsoonState.baseRunoffRate = levelNumber === 1 ? 0.022 : 0.038;

    physicsState.overallCoherence = 0;
    physicsState.aligned = false;
    physicsState.destructiveCancelled = false;

    if (levelNumber === 1) {
      sluiceGates.splice(
        0,
        sluiceGates.length,
        { id: "sluice-1", type: "sluice", x: 250, y: 204, width: 28, height: 34, openRatio: 0.35, terrace: 0 },
        { id: "sluice-2", type: "sluice", x: 448, y: 266, width: 30, height: 34, openRatio: 0.55, terrace: 1 },
        { id: "sluice-3", type: "sluice", x: 640, y: 330, width: 32, height: 34, openRatio: 0.25, terrace: 2 },
        { id: "sluice-4", type: "sluice", x: 348, y: 402, width: 32, height: 34, openRatio: 0.5, terrace: 3 }
      );
      waveSplitters.splice(
        0,
        waveSplitters.length,
        { id: "splitter-1", type: "splitter", x: 350, y: 284, width: 34, height: 34, angle: 0, splitRatio: 0.5, vx: 0, vy: 0 },
        { id: "splitter-2", type: "splitter", x: 540, y: 352, width: 34, height: 34, angle: Math.PI / 4, splitRatio: 0.7, vx: 0, vy: 0 },
        { id: "splitter-3", type: "splitter", x: 490, y: 428, width: 34, height: 34, angle: -Math.PI / 6, splitRatio: 0.5, vx: 0, vy: 0 }
      );
      interferometers.splice(
        0,
        interferometers.length,
        { id: "interf-1", type: "interferometer", x: 220, y: 352, width: 52, height: 38, phase: 0.25, coherence: 0.85 },
        { id: "interf-2", type: "interferometer", x: 740, y: 428, width: 52, height: 38, phase: 0.6, coherence: 0.72 }
      );
      interactiveObjects.splice(0, interactiveObjects.length, ...sluiceGates, ...waveSplitters, ...interferometers);
    } else if (levelNumber === 2) {
      sluiceGates.splice(
        0,
        sluiceGates.length,
        { id: "sluice-1", type: "sluice", x: 190, y: 196, width: 28, height: 34, openRatio: 0.25, terrace: 0 },
        { id: "sluice-2", type: "sluice", x: 390, y: 248, width: 30, height: 34, openRatio: 0.5, terrace: 1 },
        { id: "sluice-3", type: "sluice", x: 585, y: 306, width: 32, height: 34, openRatio: 0.25, terrace: 2 },
        { id: "sluice-4", type: "sluice", x: 760, y: 368, width: 32, height: 34, openRatio: 0.5, terrace: 3 },
        { id: "sluice-5", type: "sluice", x: 310, y: 424, width: 32, height: 34, openRatio: 0.25, terrace: 3 }
      );
      waveSplitters.splice(
        0,
        waveSplitters.length,
        { id: "splitter-1", type: "splitter", x: 290, y: 268, width: 34, height: 34, angle: 0, splitRatio: 0.5, vx: 0, vy: 0 },
        { id: "splitter-2", type: "splitter", x: 480, y: 332, width: 34, height: 34, angle: Math.PI / 4, splitRatio: 0.7, vx: 0, vy: 0 },
        { id: "splitter-3", type: "splitter", x: 660, y: 396, width: 34, height: 34, angle: -Math.PI / 4, splitRatio: 0.5, vx: 0, vy: 0 },
        { id: "splitter-4", type: "splitter", x: 430, y: 452, width: 34, height: 34, angle: Math.PI / 2, splitRatio: 0.7, vx: 0, vy: 0 }
      );
      interferometers.splice(
        0,
        interferometers.length,
        { id: "interf-1", type: "interferometer", x: 185, y: 345, width: 52, height: 38, phase: 0.25, coherence: 0.5 },
        { id: "interf-2", type: "interferometer", x: 520, y: 215, width: 52, height: 38, phase: 0.5, coherence: 0.5 },
        { id: "interf-3", type: "interferometer", x: 800, y: 448, width: 52, height: 38, phase: 0.75, coherence: 0.5 }
      );
      interactiveObjects.splice(0, interactiveObjects.length, ...sluiceGates, ...waveSplitters, ...interferometers);
    }
  }

  function updateLevelState() {
    if (!levelState.completed && physicsState.aligned && !monsoonState.overflowing) {
      levelState.completed = true;
    }
  }

  const physicsState = {
    overallCoherence: 0,
    aligned: false,
    destructiveCancelled: false,
  };

  const OVERFLOW_THRESHOLD = 0.85;
  const MAX_WATER_LEVEL = 1.0;
  const MAX_OVERFLOW_DURATION = 12; // seconds before overflow failure in Level 1

  const monsoonState = {
    waterLevel: 0.25,
    baseRunoffRate: 0.022, // per second
    overflowing: false,
    overflowTimer: 0,
    channelFlowSpeed: 1,
  };

  function updateMonsoonRunoff(dt) {
    if (dt <= 0 || levelState.completed || levelState.failed) {
      return;
    }

    // Open sluice gates help drain/regulate runoff; closed gates cause faster buildup
    const avgOpen =
      sluiceGates.reduce((sum, gate) => sum + gate.openRatio, 0) / Math.max(1, sluiceGates.length);
    const netRate = monsoonState.baseRunoffRate * (1.25 - avgOpen * 0.85);

    monsoonState.waterLevel = clamp(monsoonState.waterLevel + netRate * dt, 0, MAX_WATER_LEVEL);
    monsoonState.overflowing = monsoonState.waterLevel >= OVERFLOW_THRESHOLD;
    monsoonState.channelFlowSpeed = 1 + monsoonState.waterLevel * 2.2 + (monsoonState.overflowing ? 1.2 : 0);

    if (monsoonState.overflowing) {
      monsoonState.overflowTimer += dt;
      const overflowDuration = levelState.introMode ? MAX_OVERFLOW_DURATION : 8;
      if (monsoonState.overflowTimer >= overflowDuration) {
        levelState.failed = true;
      }
    } else {
      monsoonState.overflowTimer = Math.max(0, monsoonState.overflowTimer - dt * 0.5);
    }
  }

  const GRAVITY_DIRECTIONS = [
    { label: "Down", x: 0, y: 1 },
    { label: "Left", x: -1, y: 0 },
    { label: "Up", x: 0, y: -1 },
    { label: "Right", x: 1, y: 0 },
  ];
  const GRAVITY_ROTATE_INTERVAL = 5;
  const GRAVITY_ACCEL = 180; // logical px/s^2
  const GRAVITY_DAMPING = 0.92;
  const BOUNCE_RESTITUTION = 0.25;

  const gravityState = {
    directionIndex: 0,
    x: GRAVITY_DIRECTIONS[0].x,
    y: GRAVITY_DIRECTIONS[0].y,
    label: GRAVITY_DIRECTIONS[0].label,
    actionCount: 0,
    lastFrameTime: 0,
  };

  function rotateGravityClockwise() {
    gravityState.directionIndex = (gravityState.directionIndex + 1) % GRAVITY_DIRECTIONS.length;
    const nextDir = GRAVITY_DIRECTIONS[gravityState.directionIndex];
    gravityState.x = nextDir.x;
    gravityState.y = nextDir.y;
    gravityState.label = nextDir.label;
  }

  function recordValidPlayerAction() {
    gravityState.actionCount += 1;
    if (!levelState.introMode && gravityState.actionCount % GRAVITY_ROTATE_INTERVAL === 0) {
      rotateGravityClockwise();
    }
  }

  function resolveObjectCollisions(sp) {
    const halfW = sp.width / 2;
    const halfH = sp.height / 2;

    for (const other of interactiveObjects) {
      if (other.id === sp.id) {
        continue;
      }

      const overlapX = halfW + other.width / 2 - Math.abs(sp.x - other.x);
      const overlapY = halfH + other.height / 2 - Math.abs(sp.y - other.y);

      if (overlapX > 0 && overlapY > 0) {
        if (overlapX < overlapY) {
          const signX = sp.x < other.x ? -1 : 1;
          sp.x += signX * overlapX;
          sp.vx = -sp.vx * BOUNCE_RESTITUTION;
        } else {
          const signY = sp.y < other.y ? -1 : 1;
          sp.y += signY * overlapY;
          sp.vy = -sp.vy * BOUNCE_RESTITUTION;
        }
      }
    }
  }

  function resolveChannelBoundaryCollisions(sp) {
    const radius = Math.max(sp.width, sp.height) * 0.5;

    for (const channel of CHANNEL_BOUNDARIES) {
      const dx = channel.x2 - channel.x1;
      const dy = channel.y2 - channel.y1;
      const lengthSquared = dx * dx + dy * dy;
      if (lengthSquared === 0) {
        continue;
      }

      const t = clamp(((sp.x - channel.x1) * dx + (sp.y - channel.y1) * dy) / lengthSquared, 0, 1);
      const closestX = channel.x1 + dx * t;
      const closestY = channel.y1 + dy * t;
      let normalX = sp.x - closestX;
      let normalY = sp.y - closestY;
      let distance = Math.hypot(normalX, normalY);
      const wallDistance = channel.w / 2 + radius;

      if (distance < wallDistance) {
        if (distance < 0.001) {
          normalX = -dy / Math.sqrt(lengthSquared);
          normalY = dx / Math.sqrt(lengthSquared);
          distance = 0;
        } else {
          normalX /= distance;
          normalY /= distance;
        }

        const overlap = wallDistance - distance;
        sp.x += normalX * overlap;
        sp.y += normalY * overlap;

        const velocityAlongNormal = sp.vx * normalX + sp.vy * normalY;
        if (velocityAlongNormal < 0) {
          sp.vx -= (1 + BOUNCE_RESTITUTION) * velocityAlongNormal * normalX;
          sp.vy -= (1 + BOUNCE_RESTITUTION) * velocityAlongNormal * normalY;
        }
      }
    }
  }

  function applyGravityToMovableObjects(dt) {
    if (dt <= 0) {
      return;
    }

    const damping = Math.pow(GRAVITY_DAMPING, dt * 60);

    for (const sp of waveSplitters) {
      if (playerState.draggingId === sp.id) {
        sp.vx = 0;
        sp.vy = 0;
        continue;
      }

      // Accelerate according to current gravity direction (gentle in Level 1 intro)
      const accel = levelState.introMode ? GRAVITY_ACCEL * 0.25 : GRAVITY_ACCEL;
      sp.vx = (sp.vx + gravityState.x * accel * dt) * damping;
      sp.vy = (sp.vy + gravityState.y * accel * dt) * damping;

      const halfW = sp.width / 2;
      const halfH = sp.height / 2;
      const minX = PLAYABLE_BOUNDS.minX + halfW;
      const maxX = PLAYABLE_BOUNDS.maxX - halfW;
      const minY = PLAYABLE_BOUNDS.minY + halfH;
      const maxY = PLAYABLE_BOUNDS.maxY - halfH;

      let nextX = sp.x + sp.vx * dt;
      let nextY = sp.y + sp.vy * dt;

      // Boundary collisions
      if (nextX < minX) {
        nextX = minX;
        sp.vx = -sp.vx * BOUNCE_RESTITUTION;
      } else if (nextX > maxX) {
        nextX = maxX;
        sp.vx = -sp.vx * BOUNCE_RESTITUTION;
      }

      if (nextY < minY) {
        nextY = minY;
        sp.vy = -sp.vy * BOUNCE_RESTITUTION;
      } else if (nextY > maxY) {
        nextY = maxY;
        sp.vy = -sp.vy * BOUNCE_RESTITUTION;
      }

      sp.x = nextX;
      sp.y = nextY;

      // Object-to-object collisions and final boundary clamp
      resolveObjectCollisions(sp);
      resolveChannelBoundaryCollisions(sp);
      sp.x = clamp(sp.x, minX, maxX);
      sp.y = clamp(sp.y, minY, maxY);
    }
  }

  const playerState = {
    pointerX: -1,
    pointerY: -1,
    hoveredId: null,
    selectedId: null,
    draggingId: null,
    dragOffsetX: 0,
    dragOffsetY: 0,
    dragStartX: 0,
    dragStartY: 0,
    hasDragged: false,
  };

  // Interactive game objects with explicit positions and dimensions (960x540 logical space)
  const sluiceGates = [
    { id: "sluice-1", type: "sluice", x: 250, y: 204, width: 28, height: 34, openRatio: 0.35, terrace: 0 },
    { id: "sluice-2", type: "sluice", x: 448, y: 266, width: 30, height: 34, openRatio: 0.55, terrace: 1 },
    { id: "sluice-3", type: "sluice", x: 640, y: 330, width: 32, height: 34, openRatio: 0.25, terrace: 2 },
    { id: "sluice-4", type: "sluice", x: 348, y: 402, width: 32, height: 34, openRatio: 0.5, terrace: 3 },
  ];

  const waveSplitters = [
    { id: "splitter-1", type: "splitter", x: 350, y: 284, width: 34, height: 34, angle: 0, splitRatio: 0.5, vx: 0, vy: 0 },
    { id: "splitter-2", type: "splitter", x: 540, y: 352, width: 34, height: 34, angle: Math.PI / 4, splitRatio: 0.7, vx: 0, vy: 0 },
    { id: "splitter-3", type: "splitter", x: 490, y: 428, width: 34, height: 34, angle: -Math.PI / 6, splitRatio: 0.5, vx: 0, vy: 0 },
  ];

  const interferometers = [
    { id: "interf-1", type: "interferometer", x: 220, y: 352, width: 52, height: 38, phase: 0.25, coherence: 0.85 },
    { id: "interf-2", type: "interferometer", x: 740, y: 428, width: 52, height: 38, phase: 0.6, coherence: 0.72 },
  ];

  const interactiveObjects = [...sluiceGates, ...waveSplitters, ...interferometers];
  const levelStates = {};

  function getLogicalPointerPos(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * GAME_WIDTH,
      y: ((event.clientY - rect.top) / rect.height) * GAME_HEIGHT,
    };
  }

  function getObjectAt(px, py) {
    for (let i = interactiveObjects.length - 1; i >= 0; i--) {
      const obj = interactiveObjects[i];
      const halfW = obj.width / 2;
      const halfH = obj.height / 2;
      if (px >= obj.x - halfW && px <= obj.x + halfW && py >= obj.y - halfH && py <= obj.y + halfH) {
        return obj;
      }
    }
    return null;
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function moveWaveSplitter(splitter, targetX, targetY) {
    if (!splitter || splitter.type !== "splitter") {
      return false;
    }

    const halfW = splitter.width / 2;
    const halfH = splitter.height / 2;
    const clampedX = clamp(targetX, PLAYABLE_BOUNDS.minX + halfW, PLAYABLE_BOUNDS.maxX - halfW);
    const clampedY = clamp(targetY, PLAYABLE_BOUNDS.minY + halfH, PLAYABLE_BOUNDS.maxY - halfH);

    if (clampedX === splitter.x && clampedY === splitter.y) {
      return false;
    }

    splitter.x = clampedX;
    splitter.y = clampedY;
    resolveObjectCollisions(splitter);
    resolveChannelBoundaryCollisions(splitter);
    splitter.x = clamp(splitter.x, PLAYABLE_BOUNDS.minX + halfW, PLAYABLE_BOUNDS.maxX - halfW);
    splitter.y = clamp(splitter.y, PLAYABLE_BOUNDS.minY + halfH, PLAYABLE_BOUNDS.maxY - halfH);
    return true;
  }

  function triggerObjectAction(obj) {
    if (!obj || levelState.failed || levelState.completed) {
      return;
    }

    if (obj.type === "sluice") {
      // Cycle sluice gate opening: 0.25 -> 0.5 -> 0.75 -> 1.0 -> 0.25
      obj.openRatio = obj.openRatio >= 0.95 ? 0.25 : Math.round((obj.openRatio + 0.25) * 100) / 100;
      recordValidPlayerAction();
    } else if (obj.type === "splitter") {
      // Rotate wave-splitter vane by 45 degrees and toggle split ratio
      obj.angle = (obj.angle + Math.PI / 4) % (Math.PI * 2);
      obj.splitRatio = obj.splitRatio === 0.5 ? 0.7 : 0.5;
      recordValidPlayerAction();
    } else if (obj.type === "interferometer") {
      // Step phase alignment on the interferometer
      obj.phase = Math.round(((obj.phase + 0.25) % 1) * 100) / 100;
      recordValidPlayerAction();
    }
    saveLevelState(levelState.level);
  }

  canvas.addEventListener("pointerdown", (event) => {
    if (levelState.failed || levelState.completed || playerState.draggingId) {
      return;
    }
    const pos = getLogicalPointerPos(event);
    const hit = getObjectAt(pos.x, pos.y);
    if (hit && hit.type === "splitter") {
      playerState.selectedId = hit.id;
      playerState.draggingId = hit.id;
      playerState.dragOffsetX = pos.x - hit.x;
      playerState.dragOffsetY = pos.y - hit.y;
      playerState.dragStartX = pos.x;
      playerState.dragStartY = pos.y;
      playerState.hasDragged = false;
      canvas.style.cursor = "grabbing";
    }
  });

  canvas.addEventListener("pointermove", (event) => {
    const pos = getLogicalPointerPos(event);
    playerState.pointerX = pos.x;
    playerState.pointerY = pos.y;

    if (playerState.draggingId) {
      const dragged = waveSplitters.find((sp) => sp.id === playerState.draggingId);
      if (dragged) {
        const dist = Math.hypot(pos.x - playerState.dragStartX, pos.y - playerState.dragStartY);
        if (dist > 3) {
          playerState.hasDragged = true;
        }
        moveWaveSplitter(dragged, pos.x - playerState.dragOffsetX, pos.y - playerState.dragOffsetY);
        canvas.style.cursor = "grabbing";
        return;
      }
    }

    const hit = getObjectAt(pos.x, pos.y);
    playerState.hoveredId = hit ? hit.id : null;
    canvas.style.cursor = hit ? (hit.type === "splitter" ? "grab" : "pointer") : "default";
  });

  function endSplitterDrag() {
    if (playerState.draggingId) {
      if (playerState.hasDragged) {
        recordValidPlayerAction();
        saveLevelState(levelState.level);
      }
      playerState.draggingId = null;
      const hit = getObjectAt(playerState.pointerX, playerState.pointerY);
      canvas.style.cursor = hit ? (hit.type === "splitter" ? "grab" : "pointer") : "default";
    }
  }

  canvas.addEventListener("pointerup", endSplitterDrag);
  canvas.addEventListener("pointercancel", endSplitterDrag);

  canvas.addEventListener("pointerleave", () => {
    playerState.hoveredId = null;
    endSplitterDrag();
    canvas.style.cursor = "default";
  });

  window.addEventListener("keydown", (event) => {
    if (event.key === "r" || event.key === "R") {
      event.preventDefault();
      saveLevelState(levelState.level);
      loadLevel(levelState.level, true);
      return;
    }

    if (levelState.completed && levelState.level === 2 && event.key === "1") {
      event.preventDefault();
      saveLevelState(2);
      loadLevel(1);
      return;
    }

    if (levelState.completed && levelState.level === 1 && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      saveLevelState(1);
      loadLevel(2);
      return;
    }

    if (event.key === "Tab") {
      event.preventDefault();
      if (interactiveObjects.length === 0) {
        return;
      }
      const currentIdx = interactiveObjects.findIndex((obj) => obj.id === playerState.selectedId);
      const nextIdx = (currentIdx + 1) % interactiveObjects.length;
      playerState.selectedId = interactiveObjects[nextIdx].id;
      return;
    }

    if (!playerState.selectedId) {
      return;
    }

    if (event.key === "Enter" || event.key === " ") {
      const selectedObj = interactiveObjects.find((obj) => obj.id === playerState.selectedId);
      if (selectedObj) {
        event.preventDefault();
        triggerObjectAction(selectedObj);
      }
      return;
    }

    const selected = waveSplitters.find((sp) => sp.id === playerState.selectedId);
    if (!selected) {
      return;
    }

    const step = event.shiftKey ? SPLITTER_MOVE_STEP * 2 : SPLITTER_MOVE_STEP;
    let dx = 0;
    let dy = 0;

    if (event.key === "ArrowLeft" || event.key === "a" || event.key === "A") {
      dx = -step;
    } else if (event.key === "ArrowRight" || event.key === "d" || event.key === "D") {
      dx = step;
    } else if (event.key === "ArrowUp" || event.key === "w" || event.key === "W") {
      dy = -step;
    } else if (event.key === "ArrowDown" || event.key === "s" || event.key === "S") {
      dy = step;
    } else {
      return;
    }

    event.preventDefault();
    if (moveWaveSplitter(selected, selected.x + dx, selected.y + dy)) {
      recordValidPlayerAction();
      saveLevelState(levelState.level);
    }
  });

  canvas.addEventListener("click", (event) => {
    if (playerState.hasDragged) {
      playerState.hasDragged = false;
      return;
    }

    const pos = getLogicalPointerPos(event);
    const hit = getObjectAt(pos.x, pos.y);
    if (!hit) {
      playerState.selectedId = null;
      return;
    }

    playerState.selectedId = hit.id;
    triggerObjectAction(hit);
  });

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
    CHANNEL_BOUNDARIES.forEach((ch, idx) => {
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

  function drawSluiceGate(gate) {
    const { x, y, width, openRatio, id } = gate;
    const innerW = width - 8;
    const pierW = 7;
    const gateH = 26;
    const isHovered = playerState.hoveredId === id;
    const isSelected = playerState.selectedId === id;

    // Stone piers
    ctx.fillStyle = "#5c665f";
    ctx.fillRect(x - innerW / 2 - pierW, y - gateH, pierW, gateH + 8);
    ctx.fillRect(x + innerW / 2, y - gateH, pierW, gateH + 8);

    // Top timber crossbar
    ctx.fillStyle = "#5e432c";
    ctx.fillRect(x - innerW / 2 - pierW - 2, y - gateH - 4, innerW + pierW * 2 + 4, 6);

    // Movable wooden sluice board
    const lift = openRatio * 14;
    ctx.fillStyle = "#7a583b";
    ctx.fillRect(x - innerW / 2, y - gateH + 4 - lift, innerW, gateH - 6);

    // Iron reinforcement & handle
    ctx.fillStyle = "#2b3336";
    ctx.fillRect(x - innerW / 2, y - gateH + 10 - lift, innerW, 2);
    ctx.fillRect(x - 2, y - gateH - 12 - lift, 4, 12);
    ctx.beginPath();
    ctx.arc(x, y - gateH - 13 - lift, 4, 0, Math.PI * 2);
    ctx.strokeStyle = isHovered || isSelected ? "#76d6c1" : "#95a5a6";
    ctx.lineWidth = isHovered || isSelected ? 2 : 1.5;
    ctx.stroke();

    if (isHovered || isSelected) {
      ctx.strokeStyle = isSelected ? "#76d6c1" : "rgba(118, 214, 193, 0.65)";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x - width / 2 - 4, y - gateH - 6, width + 8, gateH + 16);
    }
  }

  function drawWaveSplitters(time) {
    waveSplitters.forEach((sp) => {
      const isHovered = playerState.hoveredId === sp.id;
      const isSelected = playerState.selectedId === sp.id;

      ctx.save();
      ctx.translate(sp.x, sp.y);

      // Stone/iron base ring
      ctx.fillStyle = "#3c4846";
      ctx.beginPath();
      ctx.arc(0, 0, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = isHovered || isSelected ? "#76d6c1" : "#7e918d";
      ctx.lineWidth = isHovered || isSelected ? 2 : 1.5;
      ctx.stroke();

      // Rotating brass prism / wave-splitter vane
      ctx.rotate(sp.angle);
      ctx.fillStyle = "#c89b4b";
      ctx.fillRect(-11, -3, 22, 6);
      ctx.fillStyle = "#76d6c1";
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(7, 0);
      ctx.lineTo(0, 10);
      ctx.lineTo(-7, 0);
      ctx.closePath();
      ctx.fill();

      // Split wave-path indicators
      const pulse = 0.55 + Math.sin(time * 0.006) * 0.25;
      ctx.strokeStyle = `rgba(118, 214, 193, ${pulse})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(10, -4);
      ctx.lineTo(22, -12);
      ctx.moveTo(10, 4);
      ctx.lineTo(22, 12);
      ctx.stroke();

      ctx.restore();
    });
  }

  function drawInterferometers(time) {
    interferometers.forEach((inf) => {
      const isHovered = playerState.hoveredId === inf.id;
      const isSelected = playerState.selectedId === inf.id;

      ctx.save();
      ctx.translate(inf.x, inf.y);

      // Floating interferometer platform
      ctx.fillStyle = "#223036";
      ctx.strokeStyle = isHovered || isSelected ? "#76d6c1" : "#5e757a";
      ctx.lineWidth = isHovered || isSelected ? 2 : 1.5;
      ctx.beginPath();
      ctx.roundRect(-inf.width / 2, -inf.height / 2, inf.width, inf.height, 6);
      ctx.fill();
      ctx.stroke();

      // Dual-arm optical/wave guides
      ctx.strokeStyle = "#c89b4b";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-18, 0);
      ctx.lineTo(18, 0);
      ctx.moveTo(0, -12);
      ctx.lineTo(0, 12);
      ctx.stroke();

      // Phase-aligned interference fringe ring
      const fringe = Math.sin(time * 0.005 + inf.phase * Math.PI * 2) * 0.5 + 0.5;
      ctx.fillStyle = `rgba(118, 214, 193, ${0.35 + fringe * 0.55})`;
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fill();

      // Coherence bar
      ctx.fillStyle = "#121c21";
      ctx.fillRect(-16, 11, 32, 4);
      ctx.fillStyle = "#76d6c1";
      ctx.fillRect(-16, 11, 32 * inf.coherence, 4);

      ctx.restore();
    });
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
    sluiceGates.forEach(drawSluiceGate);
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

  function updateInterferometerPhysics(time) {
    // 1. Terrace-sluice mechanism: each sluice gate feeds wave energy into the system
    const sluiceWaves = sluiceGates.map((gate) => ({
      x: gate.x,
      y: gate.y,
      amplitude: 0.35 + gate.openRatio * 0.65,
      phase: gate.terrace * 0.6 + gate.openRatio * Math.PI,
    }));

    // 2. Connect wave-splitter positions with ripple behaviour
    const splitterWaves = waveSplitters.map((sp) => {
      let incomingRe = 0;
      let incomingIm = 0;
      for (const sw of sluiceWaves) {
        const dist = Math.hypot(sp.x - sw.x, sp.y - sw.y);
        const atten = 1 / (1 + dist * WAVE_ATTENUATION);
        const phi = sw.phase - dist * WAVE_NUMBER;
        incomingRe += sw.amplitude * atten * Math.cos(phi);
        incomingIm += sw.amplitude * atten * Math.sin(phi);
      }
      const inAmp = Math.hypot(incomingRe, incomingIm);
      const inPhase = Math.atan2(incomingIm, incomingRe);

      return {
        splitter: sp,
        ampA: inAmp * sp.splitRatio,
        phaseA: inPhase + sp.angle,
        ampB: inAmp * (1 - sp.splitRatio),
        phaseB: inPhase - sp.angle,
      };
    });

    // 3. Calculate wave interactions & cancel destructive ripples at each interferometer
    let totalCoherence = 0;
    let allDestructiveCancelled = true;

    for (const inf of interferometers) {
      let re = 0;
      let im = 0;
      let scalarSum = 0;

      for (const sw of splitterWaves) {
        const dx = inf.x - sw.splitter.x;
        const dy = inf.y - sw.splitter.y;
        const dist = Math.hypot(dx, dy);
        const atten = 1 / (1 + dist * WAVE_ATTENUATION);
        const travelPhase = dist * WAVE_NUMBER;
        const infShift = inf.phase * Math.PI * 2;

        const phiA = sw.phaseA - travelPhase + infShift;
        const phiB = sw.phaseB - travelPhase + infShift;

        const aA = sw.ampA * atten;
        const aB = sw.ampB * atten;

        re += aA * Math.cos(phiA) + aB * Math.cos(phiB);
        im += aA * Math.sin(phiA) + aB * Math.sin(phiB);
        scalarSum += aA + aB;
      }

      const resultant = Math.hypot(re, im);
      const rawCoherence = scalarSum > 0.001 ? clamp(resultant / scalarSum, 0, 1) : 0;
      const destructiveLevel = 1 - rawCoherence;

      const targetThreshold = levelState.introMode ? 0.72 : ALIGNMENT_THRESHOLD;
      // Cancel destructive ripples when coherence is high enough
      const cancelled = destructiveLevel <= 1 - targetThreshold;
      if (!cancelled) {
        allDestructiveCancelled = false;
      }

      inf.coherence = Math.round(rawCoherence * 100) / 100;
      inf.destructiveLevel = destructiveLevel;
      inf.aligned = rawCoherence >= targetThreshold;
      totalCoherence += rawCoherence;
    }

    physicsState.overallCoherence = interferometers.length > 0 ? totalCoherence / interferometers.length : 0;
    physicsState.destructiveCancelled = allDestructiveCancelled;
    physicsState.aligned = interferometers.length > 0 && interferometers.every((inf) => inf.aligned);

    if (status) {
      const pct = Math.round(physicsState.overallCoherence * 100);
      status.textContent = physicsState.aligned
        ? `Wave alignment achieved (${pct}% coherence) — destructive ripples cancelled.`
        : `Calibrating interferometer (${pct}% coherence) — shift splitters or adjust sluices.`;
    }
  }

  function drawWaveInteractions(time) {
    // Draw propagating ripples from each wave-splitter
    for (const sp of waveSplitters) {
      const ringPhase = (time * 0.0018) % 1;
      const radius = 16 + ringPhase * 46;
      const alpha = (1 - ringPhase) * 0.32;

      ctx.save();
      ctx.strokeStyle = `rgba(118, 214, 193, ${alpha})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, radius, sp.angle - 0.85, sp.angle + 0.85);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(sp.x, sp.y, radius * 0.78, sp.angle + Math.PI - 0.75, sp.angle + Math.PI + 0.75);
      ctx.stroke();
      ctx.restore();
    }

    // Draw destructive ripple indicators or cancellation rings at interferometers
    for (const inf of interferometers) {
      if (inf.aligned) {
        ctx.save();
        ctx.strokeStyle = "rgba(118, 214, 193, 0.55)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(inf.x, inf.y, 26 + Math.sin(time * 0.005) * 3, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else if (inf.destructiveLevel > 0.25) {
        ctx.save();
        ctx.strokeStyle = `rgba(235, 130, 82, ${Math.min(0.65, inf.destructiveLevel * 0.7)})`;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(inf.x, inf.y, 24 + ((time * 0.02) % 12), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  function drawMonsoonRunoffEffects(time) {
    const flowOffset = (time * 0.06 * monsoonState.channelFlowSpeed) % 48;

    // Animated water movement streaks along the narrow terrace channels
    ctx.save();
    ctx.strokeStyle = monsoonState.overflowing
      ? "rgba(235, 130, 82, 0.55)"
      : `rgba(118, 214, 193, ${0.22 + monsoonState.waterLevel * 0.35})`;
    ctx.lineWidth = monsoonState.overflowing ? 2.5 : 1.5;

    for (const gate of sluiceGates) {
      const y = gate.y + 8;
      for (let i = -2; i <= 2; i++) {
        const x = gate.x + i * 48 + flowOffset;
        ctx.beginPath();
        ctx.moveTo(x - 10, y);
        ctx.lineTo(x + 10, y + 2);
        ctx.stroke();
      }
    }

    // Overflow surge indicator when water level exceeds threshold
    if (monsoonState.overflowing) {
      const pulse = 0.2 + Math.sin(time * 0.008) * 0.12;
      ctx.fillStyle = `rgba(235, 130, 82, ${pulse})`;
      ctx.fillRect(0, 0, GAME_WIDTH, 6);
      ctx.fillRect(0, GAME_HEIGHT - 6, GAME_WIDTH, 6);
    }
    ctx.restore();
  }

  function drawLevelHud() {
    const alignPct = Math.round(physicsState.overallCoherence * 100);
    const waterPct = Math.round(monsoonState.waterLevel * 100);
    const actionsLeft = GRAVITY_ROTATE_INTERVAL - (gravityState.actionCount % GRAVITY_ROTATE_INTERVAL);

    ctx.save();
    ctx.fillStyle = "rgba(14, 26, 34, 0.82)";
    ctx.strokeStyle = levelState.failed
      ? "#eb8252"
      : levelState.completed
        ? "#76d6c1"
        : "rgba(118, 214, 193, 0.35)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(14, 14, 430, 96, 8);
    ctx.fill();
    ctx.stroke();

    // Level title
    ctx.fillStyle = "#e6f2f0";
    ctx.font = "600 13px sans-serif";
    ctx.fillText(levelState.title, 26, 34);

    // Metrics row: Actions, Gravity, Water, Ripple Alignment
    ctx.font = "12px sans-serif";
    ctx.fillStyle = "#b8d0cc";
    const gravityText = levelState.introMode
      ? `Gravity: ${gravityState.label}`
      : `Gravity: ${gravityState.label} (${actionsLeft}/5)`;
    ctx.fillText(
      `Actions: ${gravityState.actionCount}  |  ${gravityText}  |  Align: ${alignPct}%`,
      26,
      54
    );

    // Water level bar + percentage
    ctx.fillStyle = monsoonState.overflowing ? "#eb8252" : "#b8d0cc";
    ctx.fillText(`Water: ${waterPct}%`, 26, 73);
    ctx.fillStyle = "#121c21";
    ctx.fillRect(102, 64, 110, 8);
    ctx.fillStyle = monsoonState.overflowing ? "#eb8252" : "#76d6c1";
    ctx.fillRect(102, 64, 110 * clamp(monsoonState.waterLevel, 0, 1), 8);

    // Success / Warning / Guidance message
    if (levelState.failed) {
      ctx.fillStyle = "#eb8252";
      ctx.fillText("Overflow breach! Press R to retry.", 26, 95);
    } else if (levelState.completed) {
      ctx.fillStyle = "#76d6c1";
      ctx.fillText(
        levelState.level === 1
          ? "Complete! Press Space or Enter for Level 2."
          : "Level 2 Complete! All ripples cancelled.",
        26,
        95
      );
    } else if (monsoonState.overflowing) {
      ctx.fillStyle = "#eb8252";
      ctx.fillText("Warning: Channel overflow! Click sluices to drain.", 26, 95);
    } else {
      ctx.fillStyle = "#9ab8b3";
      ctx.fillText("Drag/Arrow-move splitters; Click/Space to align.", 26, 95);
    }
    ctx.restore();
  }

  function drawOutcomeOverlay() {
    if (!levelState.completed && !levelState.failed) {
      return;
    }

    ctx.save();
    ctx.fillStyle = "rgba(10, 18, 24, 0.62)";
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    const cardW = 460;
    const cardH = 150;
    const cardX = (GAME_WIDTH - cardW) / 2;
    const cardY = (GAME_HEIGHT - cardH) / 2;

    ctx.fillStyle = "rgba(18, 30, 38, 0.95)";
    ctx.strokeStyle = levelState.failed ? "#eb8252" : "#76d6c1";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(cardX, cardY, cardW, cardH, 12);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.fillStyle = levelState.failed ? "#eb8252" : "#76d6c1";
    ctx.font = "700 22px sans-serif";
    const heading = levelState.failed
      ? "Monsoon Overflow!"
      : levelState.level === 1
        ? "Level 1 Complete!"
        : "Level 2 Complete!";
    ctx.fillText(heading, GAME_WIDTH / 2, cardY + 46);

    ctx.fillStyle = "#e6f2f0";
    ctx.font = "14px sans-serif";
    const subtext = levelState.failed
      ? "Sustained channel overflow breached the hillside terraces."
      : "Destructive ripples cancelled and paddy flow stabilized.";
    ctx.fillText(subtext, GAME_WIDTH / 2, cardY + 80);

    ctx.fillStyle = "#b8d0cc";
    ctx.font = "13px sans-serif";
    const prompt = levelState.failed
      ? "Press R to Restart Level"
      : levelState.level === 1
        ? "Press Space / Enter for Level 2   |   Press R to Replay"
        : "Press R to Replay Level 2   |   Press 1 for Level 1";
    ctx.fillText(prompt, GAME_WIDTH / 2, cardY + 116);
    ctx.restore();
  }

  function render(time) {
    const dt = gravityState.lastFrameTime ? Math.min(0.1, (time - gravityState.lastFrameTime) / 1000) : 0;
    gravityState.lastFrameTime = time;

    updateMonsoonRunoff(dt);
    applyGravityToMovableObjects(dt);
    updateInterferometerPhysics(time);
    updateLevelState();
    ctx.clearRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    drawSkyAndHills();
    drawTerraces(time);
    drawWaterChannels(time);
    drawMonsoonRunoffEffects(time);
    drawWaveInteractions(time);
    drawLandscapeDetails();
    drawWaveSplitters(time);
    drawInterferometers(time);
    drawMonsoonRain(time);
    drawLevelHud();
    drawOutcomeOverlay();
  }

  function gameLoop(timestamp) {
    render(timestamp);
    window.requestAnimationFrame(gameLoop);
  }

  window.addEventListener("resize", configureCanvas);
  configureCanvas();
  window.requestAnimationFrame(gameLoop);
}
