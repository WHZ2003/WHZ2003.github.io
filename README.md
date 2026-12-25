# Wenhao Zhang's 3D studio

My personal website: a small 3D room you can walk around, built with Three.js.

- `profile.js` holds every word and picture on the site
- `room.js` builds the room, `studio.js` handles the camera and the robot, `ui.js` draws the panels
- `lab/` holds the FPGA bench: `fight.js` is the ECE 385 fighting game, `slc3.js` the 16-bit CPU, `rv64.js` a RISC-V emulator that boots the ECE 391 kernel in `os.js`, and `bench.js` connects them to the screen and the panel. `courses.js` draws the course folders inside the computer and `games.js` is the arcade next to them, with its console in `console.js`. `sky.js` is the void around the room, where the sky keeps rebuilding itself
- No build step. To run it locally: `python -m http.server`, then open http://localhost:8000
