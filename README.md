# Wenhao Zhang's 3D studio

My personal website: a small 3D room you can walk around, built with Three.js.

- `profile.js` holds every word and picture in the studio. The first lines (role and facts) also sit in `index.html`, so they show before the scripts arrive: change both
- `resume.html` is the résumé on one page, and printing it gives the PDF. After a change, make `Wenhao-Zhang-Resume.pdf` again: open the page in Chrome, print, "Save as PDF", paper size Letter, headers and footers off. It should stay one page
- `photos/thumb-*.webp` are the pictures of the project cards in `resume.html`. The robot frames come from the LIBERO simulation dataset (`nvidia/LIBERO_LeRobot_v3`), the bacteria come from the [TOIAM dataset](https://doi.org/10.5281/zenodo.7260137) (Seiffarth et al., [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); one frame, cropped, with the right half colored from Z Agent's output), and the others show what the projects produced
- Every place in the studio has an address, for example `/#research/em2mesh`, `/#projects/fourier` or `/#fpga/risc-v-os`
- `room.js` builds the room, `studio.js` handles the camera and the robot, `ui.js` draws the panels
- `lab/` holds the FPGA bench: `fight.js` is the ECE 385 fighting game, `slc3.js` the 16-bit CPU, `rv64.js` a RISC-V emulator that boots the ECE 391 kernel in `os.js`, and `bench.js` connects them to the screen and the panel. `courses.js` draws the course folders inside the computer and `games.js` is the arcade next to them, with its console in `console.js`. `sky.js` is the void around the room, where the sky keeps rebuilding itself
- No build step. To run it locally: `python -m http.server`, then open http://localhost:8000
