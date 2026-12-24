# Monsoon Interferometer

A 2D canvas puzzle-physics game set on terraced monsoon hillsides. Players reposition and orient wave-splitters, regulate sluice gates, and align interferometers to cancel destructive ripples while managing rising monsoon runoff and rotating gravity.

## Features

- **Wave-Splitter Movement**: Drag wave-splitters with the mouse or select and move them with `Arrow` / `WASD` keys (`Shift` for larger steps), clamped to the playable area with collision resolution.
- **Interferometer Physics & Ripple Cancellation**: Sluice gates feed wave energy into terraces; wave-splitters split and direct ripples toward interferometer nodes. Aligning wave phases cancels destructive ripples and stabilizes coherence.
- **Gravity Rotation System**: In Level 2, gravity rotates 90° clockwise (`Down` → `Left` → `Up` → `Right`) after every 5th valid player action, accelerating movable wave-splitters in the new direction.
- **Monsoon Runoff & Overflow**: Monsoon rain steadily raises water levels. Opening sluice gates drains runoff; sustained overflow triggers a level failure.
- **Two Playable Levels**:
  - **Level 1 (`Calm Hillside Paddy Sluice`)**: Guided starter stage with gentle downward gravity and 2 interferometer nodes.
  - **Level 2 (`Multi-Node Monsoon Cascade`)**: 3 interferometer nodes, 4 wave-splitters, 5 sluice gates, stronger runoff, and active 90° clockwise gravity rotation.
- **HUD & Outcome Overlays**: Live display of level, action count, gravity direction, water level bar, alignment percentage, and win/lose/restart overlays.

## Controls

| Input | Action |
| --- | --- |
| **Mouse Click** | Select object and trigger action (cycle sluice opening, rotate splitter, or step interferometer phase) |
| **Mouse Drag** | Reposition a wave-splitter |
| **Tab** | Cycle selection across interactive objects |
| **Arrow Keys / WASD** | Move selected wave-splitter (`Shift` for 2× step) |
| **Enter / Space** | Trigger action on selected object (or advance to Level 2 after Level 1 win) |
| **R** | Restart / replay the current level |
| **1** | Return to Level 1 after completing Level 2 |

## Running the Game

Open `index.html` in any modern web browser. No build step or external dependencies are required.
