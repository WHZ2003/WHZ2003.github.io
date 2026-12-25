/* ------------------------------------------------------------------
   Every word and picture on the site lives in this file.
   Edit it, save, and reload the page.

   - Put pictures in the photos folder and write photo: "photos/name.jpg"
   - links holds [label, address] pairs
------------------------------------------------------------------- */
window.PROFILE = {
  name: "Wenhao Zhang",
  sign: "Wenhao's Studio",
  portrait: "photos/wenhao-zhang.jpg",
  tagline: "Learning to perceive the world in 3D.",
  about: "I'm a master's student in Computational Science and Engineering at Harvard SEAS. I work on AI perception, 3D reconstruction and geometric learning: recovering the shape of the physical world from images, sensor streams and electromagnetic measurements.",
  contact: [
    { label: "Email", value: "wenhaozhang@fas.harvard.edu", href: "mailto:wenhaozhang@fas.harvard.edu" },
    { label: "GitHub", value: "WHZ2003", href: "https://github.com/WHZ2003" }
  ],

  /* Computer: the chapters inside the screen. courses: [group name, [[course, code], ...]] */
  journey: [
    {
      title: "University of Illinois Urbana-Champaign", short: "UIUC", color: "#e8602c",
      when: "Aug 2022 – May 2026",
      text: "B.S. in Electrical and Computer Engineering, GPA 3.98 / 4.00.",
      points: [
        "Researched 3D reconstruction with Prof. Zhen Peng and decision modeling with Prof. Ivan Thomas Abraham",
        "Course assistant for CS 374 and ECE 220"
      ],
      coursesTitle: "Selected courses",
      courses: [
        ["Vision and learning", [["Deep Learning for Computer Vision", "ECE 494"], ["Applied Machine Learning", "CS 441"], ["Programming Methods for Machine Learning", "ECE 364"]]],
        ["Signals and math", [["Digital Signal Processing", "ECE 310"], ["Probability with Engineering Applications", "ECE 313"], ["Linear Algebra with Computational Applications", "MATH 257"], ["Numerical Methods I", "CS 357"]]],
        ["Systems and software", [["Digital Systems Laboratory", "ECE 385"], ["Computer Systems Engineering", "ECE 391"], ["Algorithms and Models of Computation", "ECE 374"], ["Data Structures", "CS 225"], ["Database Systems", "CS 411"], ["Game Development", "CS 415"]]]
      ]
    },
    {
      title: "Harvard University", short: "Harvard", color: "#c23a4b",
      when: "Aug 2026 – expected May 2028",
      text: "M.S. student in Computational Science and Engineering, Harvard SEAS.",
      points: ["Focused on AI perception, 3D reconstruction and geometric learning"],
      coursesTitle: "Courses so far",
      courses: [["", [["Stochastic Methods in Artificial Intelligence", "APMTH 207"], ["Computer Graphics", "COMPSCI 1750"], ["Advanced Practical Data Science", "APCOMP 215"], ["Build at the Speed of Thought", "COMPSCI 1066"]]]]
    }
  ],

  /* Research cabinet: model picks the exhibit (chair / lidar / bike / mouse) */
  research: [
    {
      model: "chair", tag: "EM2Mesh",
      title: "3D shape from electric fields", when: "Feb 2026 – Aug 2026",
      text: "Recover a 3D mesh from a single noisy 2D electric-field measurement, with severe depth ambiguity and clutter.",
      points: [
        "Two stages: learn a compact mesh prior, then condition it on the measured field",
        "Evaluated CNN encoders, triplanes, latent SDFs, occupancy representations and coordinate-based decoders",
        "With Prof. Zhen Peng, UIUC"
      ],
      photo: "photos/em-field-to-shape.jpg", caption: "Electric field in, 3D shape out, with the true shape beside it. Selected validation examples."
    },
    {
      model: "lidar", tag: "FAST-LIVO2",
      title: "3D mapping on real hardware", when: "May 2026 – Jul 2026",
      text: "Deployed FAST-LIVO2 on a custom camera, LiDAR and IMU platform and aligned trajectories to world coordinates.",
      points: [
        "Sensors: Hikrobot CS016 camera and Livox MID-360 LiDAR",
        "Integrated synchronized streams in ROS; calibrated intrinsics and LiDAR-camera extrinsics",
        "Resolved synchronization, distortion, projection and point-cloud artifacts"
      ],
      photo: "photos/lidar-map.jpg", caption: "Outdoor campus reconstruction"
    },
    {
      model: "bike", tag: "CAST",
      title: "A 3D scene from a single image", when: "Oct 2025 – Jan 2026",
      text: "Reproduced a modular single-image scene reconstruction pipeline for post-disaster scenes, replacing remote APIs with local models.",
      points: [
        "Local models including Qwen-8B; end-to-end inference in roughly 10 to 20 GB of GPU memory",
        "Evaluated about 20 scenes across segmentation, occlusion completion, TripoSR meshes, depth and pose",
        "Fed the reconstructed geometry into Monte Carlo EM-wave propagation",
        "With Prof. Zhen Peng, UIUC; builds on Junjie Wang's unofficial implementation"
      ],
      photo: "photos/city-pipeline.jpg", caption: "One photo, five objects, one 3D scene. This run used Tripo3D for the object meshes.",
      links: [["GitHub", "https://github.com/WHZ2003/CAST"]]
    },
    {
      model: "mouse", tag: "Mice",
      title: "How mice make decisions", when: "Jan 2025 – Apr 2026",
      text: "A differentiable continuous attention-dynamics model in Julia that emulates mouse choices trial by trial.",
      points: [
        "Validated across time and multiple mice, with about 75% trial-level choice-emulation accuracy",
        "With Prof. Ivan Thomas Abraham, UIUC"
      ]
    }
  ],

  /* Little robot arm: what I want to work on next */
  future: [
    {
      title: "Teaching robots where to look", when: "Active perception",
      text: "I want robots to choose their own viewpoint instead of accepting whatever a fixed camera shows them.",
      points: [
        "Many precise tasks, like threading a needle or lining up a plug with its socket, depend on where you look from",
        "How much does the viewpoint change what an AI agent can do with a robot?",
        "Can the agent discover good views by exploring in simulation?"
      ]
    },
    {
      title: "Shape from imperfect signals", when: "3D reconstruction",
      text: "I want to keep working on 3D reconstruction and geometric learning: building representations of the physical world from images, sensor streams and electromagnetic measurements.",
      points: [
        "Continues my work on EM2Mesh, single-image scenes and LiDAR mapping",
        "The two directions meet: choosing a better view is also a way to get better geometry"
      ]
    }
  ],

  /* Posters above the sofa. poster picks the drawing (endfield / zenless / rail), line is the game's own slogan; "/" is where the poster breaks it */
  games: [
    { poster: "endfield", title: "Arknights: Endfield", line: "Over the frontier, / into the front", text: "Exploration, squad combat and building automated factories. By Hypergryph." },
    { poster: "zenless", title: "Zenless Zone Zero", line: "Welcome to / New Eridu", text: "Stylish action combat in the city of New Eridu. By HoYoverse." },
    { poster: "rail", title: "Honkai: Star Rail", line: "May this journey / lead us starward", text: "A turn-based space adventure aboard the Astral Express. By HoYoverse." }
  ],

  /* Coffee table: published papers. The first one is printed on the cover */
  papers: [
    {
      title: "Multi-site MRI analysis of regional differences in brain morphometry associated with age, hearing loss, and tinnitus across the adult lifespan",
      when: "Neurobiology of Aging, vol. 171, pp. 71–82, March 2027. Online December 2026",
      cover: "Neurobiology of Aging",
      authors: ["Ivan Abraham", "Shagun Ajmera", "Wenhao Zhang", "Amber M. Leaver", "Bradley P. Sutton", "Jonathan E. Peelle", "Fatima T. Husain"],
      text: "How the brain's structure changes with age, and how hearing loss and tinnitus add to that, using MRI scans pooled from several sites.",
      points: [
        "265 adults aged 18 to 81, with hearing tests and tinnitus status",
        "High-frequency hearing loss interacts with age in several regions, and relates to hippocampal volume independently of age",
        "Tinnitus shows its own regional pattern",
        "Open access"
      ],
      links: [["ScienceDirect", "https://doi.org/10.1016/j.neurobiolaging.2026.12.006"]]
    }
  ],

  /* Project rack: one box per project, spine is printed on it (its drawing is in room.js, MARK).
     microscope: true links the microscope on the rack to that box */
  projects: [
    {
      spine: "Z Agent", color: "#5b6ee0", microscope: true,
      title: "Z Agent", when: "Since Sep 2026",
      text: "An AI research agent for microscopy image analysis. Team project."
    },
    {
      spine: "Foresight", color: "#d9583b",
      title: "What can robot foresight tell us in words?",
      text: "A small adapter connects the internal foresight states of a frozen InternVLA to a frozen Qwen, so it can describe what the robot is doing.",
      points: [
        "Controls with mean, shuffled and swapped inputs",
        "Exploratory: 16 test clips reused during development; object relations and directions can still be wrong"
      ],
      links: [["GitHub", "https://github.com/WHZ2003/InternVLA-A1.5-Intrepretation"]]
    },
    {
      spine: "DiT + DDPM", color: "#2f6fb0",
      title: "Diffusion Transformers and DDPM", when: "Spring 2026",
      text: "A Diffusion Transformer and a complete DDPM training and sampling pipeline in PyTorch.",
      points: [
        "Patch embeddings, multi-head attention, adaLN-Zero conditioning and FID evaluation",
        "Part of a computer vision coursework repository with Yuhui Liu"
      ],
      photo: "photos/cv-dit-samples.png", caption: "MNIST samples after 100 training epochs",
      links: [["GitHub", "https://github.com/WHZ2003/Deep-Learning-in-Computer-Vision"]]
    },
    {
      spine: "Fourier", color: "#e0a53c",
      title: "Fourier-feature 3D occupancy network", when: "Spring 2026",
      text: "Extended coordinate-based neural representations from 2D regression to continuous 3D occupancy prediction.",
      points: ["Gaussian Fourier features reduce spectral bias and recover higher-frequency boundaries"]
    },
    {
      spine: "EduConnect", color: "#3f9f86",
      title: "EduConnect",
      text: "Helps students explore university programs, compare tuition and graduate earnings, and save a shortlist. Team project for UIUC CS 411.",
      points: [
        "Covers 2,378 institutions and 66,342 bachelor's program records",
        "Flask with SQLite or MySQL, session login and ownership checks",
        "With Yuhui Liu, Tianxiang Wu and Zixuan Huang"
      ],
      links: [["GitHub", "https://github.com/WHZ2003/EduConnect"]]
    },
    {
      spine: "Trellis", color: "#8a5fb5",
      title: "Trellis",
      text: "A local graph workspace where coding agents from different vendors split up long tasks, check each other's work, and wake their parent when done.",
      points: ["Written in TypeScript"],
      links: [["GitHub", "https://github.com/WHZ2003/Trellis"]]
    },
    {
      spine: "Little Blue", color: "#3a86c8",
      title: "Little Blue",
      text: "A desktop companion that chats, remembers things and picks its own games to play.",
      points: [
        "Transparent PySide6 window with sprite animation; the life simulation runs fully offline",
        "Hybrid memory search with keywords and local Chinese embeddings"
      ],
      links: [["GitHub", "https://github.com/WHZ2003/Little-Blue"]]
    },
    {
      spine: "FPGA Game", color: "#c23a6b",
      title: "Two-player fighting game on an FPGA", when: "Spring 2024",
      text: "The fighters, graphics and music are all hardware, written in SystemVerilog. It plays over HDMI with a USB keyboard. Final project for UIUC ECE 385.",
      points: [
        "One state machine per fighter, with sprites stored in on-chip memory",
        "Earlier labs: a 16-bit CPU and an HDMI text controller on AXI4-Lite"
      ],
      photo: "photos/fpga-fight.png", caption: "A frame drawn from the game's sprite memories"
    },
    {
      spine: "RISC-V OS", color: "#4d8c57",
      title: "A Unix-like OS on RISC-V", when: "Fall 2024",
      text: "A small operating system in C and RISC-V assembly that loads and runs user programs in QEMU. Team project for UIUC ECE 391.",
      points: [
        "Virtual memory, processes with fork and exec, and system calls",
        "A file system, plus serial port and disk drivers",
        "Runs a text Star Trek game and a Rule 30 animation at the same time"
      ]
    },
    {
      spine: "Battlebot", color: "#d9702b",
      title: "Antweight battlebot", when: "Spring 2026",
      text: "A 2 lb combat robot with a front lifter, driven from a web page over Wi-Fi. Senior design project for UIUC ECE 445, in a team of three. I worked on the 3D-printed parts and the mechanical assembly.",
      points: [
        "An ESP32-S3 runs two gear motors and a servo lifter",
        "Commands take 78 ms on average, and the robot stops within 250 ms if the link drops",
        "Early versions reset when the lifter moved: a 1.44 V dip. Giving the servo its own supply fixed it"
      ],
      photo: "photos/battlebot.jpg", caption: "The robot with its lid off, showing the controller board and the two gear motors"
    }
  ],

  /* Battlebot arena on the floor (lab/arena.js) */
  arena: [
    {
      title: "Battlebot arena", when: "Spring 2026",
      text: "Two copies of my ECE 445 robot, built from the team's own CAD files. Get the blue lifter under the other robot's side, lift, and tip it over.",
      points: ["A robot that stays on its side or back for a second loses the round", "The original was driven from a web page too, with the same drive keys", "This is a simulation made for the site. The lifter here is much stronger than the real one"]
    }
  ],

  /* FPGA bench: three programs that run on the screen, in this order (lab/bench.js) */
  bench: [
    {
      title: "Fighting game", when: "Spring 2024",
      text: "The ECE 385 final project, playable here. On the FPGA the fighters, graphics and music are all hardware. This version follows the original SystemVerilog frame by frame.",
      points: ["Ten hits win. You only land one when you face the other fighter", "The computer opponent is new: the original always needs two people"]
    },
    {
      title: "16-bit CPU", when: "Spring 2024",
      text: "The SLC-3 processor from ECE 385, one clock at a time. Orange marks what drives the bus, teal marks what loads, and yellow marks the registers being read.",
      points: ["Multiply reads the switches: change A or B, here or on the board", "The lights on the board show the instruction, the right-hand digits show the output"]
    },
    {
      title: "RISC-V OS", when: "Fall 2024",
      text: "The ECE 391 team's kernel, booting in a RISC-V emulator inside your browser. It loads the classic Super Star Trek from disk and runs it as a user program.",
      points: ["The buttons follow the question on screen, or just type", "In the course it ran in QEMU, not on the FPGA board", "This is a checkpoint build that runs one program. The final version also has fork"]
    }
  ],

  /* Results wall: up to six pictures */
  results: [
    { title: "From electric field to shape", text: "A laptop and a whale rebuilt from their electric fields, with the true shapes on the right. These are selected validation examples; fine details such as the keyboard are still lost.", photo: "photos/em-field-to-shape.jpg" },
    { title: "More shapes from fields", text: "A shark, a fox and a hammer. Reconstructions are above, true shapes below. These are selected validation examples; thin parts remain hard.", photo: "photos/em-gallery.jpg" },
    { title: "Campus point-cloud map", text: "Buildings and a tree-lined road mapped with FAST-LIVO2 on real sensors.", photo: "photos/lidar-map.jpg" },
    { title: "From one photo to a 3D scene", text: "The photo is split into objects, given depth, and rebuilt in 3D. This run used Tripo3D for the object meshes.", photo: "photos/city-pipeline.jpg" },
    { title: "The city from another angle", text: "Three towers, a boat and a palm tree, each rebuilt as its own 3D object. Object meshes were generated with Tripo3D.", photo: "photos/city-scene.jpg" },
    { title: "Object detection", text: "DETR predictions on VOC image 004426. Overlapping and extra boxes are kept as produced.", photo: "photos/cv-detr-prediction.png" }
  ],

  /* Tool chest: the first four groups sit in the drawer */
  skills: [
    { title: "Programming", text: "Python, C/C++, Julia, SystemVerilog, RISC-V assembly" },
    { title: "Deep learning", text: "PyTorch, diffusion models, Diffusion Transformers, vision-language models" },
    { title: "3D vision and graphics", text: "3D reconstruction, SDFs, occupancy networks, triplanes, point clouds, Marching Cubes" },
    { title: "Systems and tools", text: "CUDA, OpenCV, ROS, Linux, Git, LaTeX" }
  ],

  /* Whiteboard: teaching */
  teaching: [
    {
      title: "CS 374: Algorithms and Models of Computation", when: "Sep 2025 – May 2026",
      text: "Course assistant at the University of Illinois Urbana-Champaign.",
      points: [
        "Led office hours on algorithm design, graph algorithms, dynamic programming, automata and complexity",
        "Wrote a structured learning guide for dynamic programming"
      ]
    },
    {
      title: "ECE 220: Computer Systems & Programming", when: "Jan 2024 – May 2026",
      text: "Course assistant and grader at the University of Illinois Urbana-Champaign.",
      points: [
        "Held office hours and helped students debug C and low-level programs",
        "Graded assignments and helped manage coursework"
      ]
    }
  ]
};
