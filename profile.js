/* ------------------------------------------------------------------
   Every word and picture on the site lives in this file.
   Edit it, save, and reload the page.

   - Put pictures in the photos folder and write photo: "photos/name.jpg"
   - links holds [label, address] pairs
------------------------------------------------------------------- */
window.PROFILE = {
  name: "Wenhao Zhang",
  sign: "Wenhao's Studio",
  portrait: "photos/wenhao-zhang.jpg",      // in the About panel
  deskPhoto: "photos/street-dance.jpg",     // in the frame on the desk
  tagline: "Learning to perceive the world in 3D.",
  /* First screen: one line and a few facts, for someone who has ten seconds.
     index.html holds a copy of these for the first moment and for search engines: change both.
     seeking: for example "Looking for a summer 2027 internship in 3D vision". Shown when it isn't empty */
  role: "I work on computer vision and machine learning for 3D reconstruction.",
  seeking: "",
  facts: [
    ["Harvard", "M.S. in Computational Science and Engineering, expected May 2028"],
    ["UIUC", "B.S. in Computer Engineering, May\u00a02026. GPA\u00a03.98\u00a0/\u00a04.00"],
    ["Research", "Continual learning for VLMs, 3D\u00a0from electric fields and photos, LiDAR\u00a0mapping"],
    ["Paper", "Co-author, MRI study in Neurobiology of Aging, Dec\u00a02026"],
    ["Skills", "Python, C/C++, PyTorch, OpenCV, ROS"]
  ],
  resume: "resume.html",                    // its own page, and the source of the PDF
  about: "I'm a master's student in Computational Science and Engineering at Harvard SEAS. My research is in AI perception, 3D reconstruction and geometric learning from images, sensor streams and electromagnetic signals. I now study how frozen vision-language models can keep learning.",
  contact: [
    { label: "Email", value: "wenhaozhang@fas.harvard.edu", href: "mailto:wenhaozhang@fas.harvard.edu" },
    { label: "GitHub", value: "WHZ2003", href: "https://github.com/WHZ2003" }
  ],

  /* Computer: the chapters inside the screen. Each has course folders (lab/courses.js draws one sheet per course, by code).
     sub and degree: the small line and the two bold lines on the sign. made: spines of the projects that came out of the course */
  journey: [
    {
      title: "University of Illinois Urbana-Champaign", short: "UIUC", color: "#e8602c",
      sub: "University of Illinois Urbana-Champaign", degree: ["B.S. in Computer Engineering", "GPA 3.98 / 4.00"],
      when: "Aug 2022 – May 2026",
      text: "B.S. in Computer Engineering, GPA 3.98 / 4.00.",
      points: [
        "Researched 3D reconstruction with Prof. Zhen Peng and decision modeling with Prof. Ivan Thomas Abraham",
        "Course assistant for CS 374 and ECE 220"
      ],
      folders: [
        { title: "Vision and learning", color: "#ff8a5c", pen: "#e8602c", ink: "#1b2550", items: [
          { code: "ECE 494", also: "CS 444", when: "Spring 2026", title: "Deep Learning for Computer Vision", made: ["DiT + DDPM", "Fourier"],
            text: "How neural networks learn to see, from linear classifiers to object detectors, image generators and vision-language models.",
            points: ["Convolutional networks, backpropagation and training in PyTorch", "Object detection and dense labeling", "Diffusion models, transformers and vision-language models"] },
          { code: "CS 441", when: "Spring 2025", title: "Applied Machine Learning",
            text: "Choosing, training and testing machine learning methods on real data such as images, text, audio and sensor readings.",
            points: ["Regression, classification and clustering", "Decision forests, boosting, support vector machines and neural networks", "Cross-validation and model selection"] },
          { code: "ECE 364", when: "Fall 2025", title: "Programming Methods for Machine Learning",
            text: "Writing machine learning in code with automatic differentiation, using tools like PyTorch.",
            points: ["Linear and logistic regression, k-means and deep networks", "How automatic differentiation computes gradients", "Custom extensions for cases the standard tools don't cover"] }
        ] },
        { title: "Signals and math", color: "#f2be2c", pen: "#c98a00", ink: "#1b2550", items: [
          { code: "ECE 310", when: "Fall 2024", title: "Digital Signal Processing",
            text: "What happens to a signal once it is sampled, and how to analyze and filter it on a computer.",
            points: ["Discrete-time systems, convolution and the z-transform", "The discrete Fourier transform, the FFT and spectral analysis", "Digital filter design, and conversion between analog and digital"] },
          { code: "ECE 313", when: "Spring 2024", title: "Probability with Engineering Applications",
            text: "Reasoning under uncertainty: how reliable a system is, and what to decide from noisy data.",
            points: ["Random variables, joint distributions and limit theorems", "Bayes' rule, hypothesis testing and parameter estimation", "Reliability of circuits and systems"] },
          { code: "MATH 257", when: "Fall 2023", title: "Linear Algebra with Computational Applications",
            text: "Linear algebra learned together with code, on problems from science, engineering and data.",
            points: ["Vector spaces, linear transformations and orthogonality", "Eigenvalues and linear dynamical systems", "Linear regression and the singular value decomposition"] },
          { code: "CS 357", when: "Fall 2025", title: "Numerical Methods I",
            text: "How computers solve math problems approximately, and how far off the answer can be.",
            points: ["Floating-point arithmetic", "Systems of linear equations and nonlinear equations", "Approximating functions, integrals and differential equations"] }
        ] },
        { title: "Systems and software", color: "#2f74c4", items: [
          { code: "ECE 385", when: "Spring 2024", title: "Digital Systems Laboratory", made: ["FPGA Game"],
            text: "Designing digital hardware, from logic gates up to a processor on an FPGA.",
            points: ["Combinational and sequential logic in SystemVerilog", "State machines, timing analysis and clock domains", "Microprocessor and system-on-chip design"] },
          { code: "ECE 391", when: "Fall 2024", title: "Computer Systems Engineering", made: ["RISC-V OS"],
            text: "What the system software does between programs and hardware.",
            points: ["Interrupts, device drivers and synchronization", "Multitasking and virtual memory", "A term project: building an operating system"] },
          { code: "ECE 374", also: "CS 374", when: "Spring 2025", title: "Algorithms and Models of Computation",
            text: "How to design algorithms, and how to tell when a problem has no good one, or none at all.",
            points: ["Recursion, dynamic programming, greedy and graph algorithms", "Automata and formal languages", "Undecidability and NP-completeness", "I later helped teach this course"] },
          { code: "CS 225", when: "Spring 2024", title: "Data Structures",
            text: "The structures programs use to store and search data, and what each one costs.",
            points: ["Lists, stacks, queues and trees", "Searching graphs and trees", "Analyzing how running time grows"] },
          { code: "CS 411", when: "Fall 2025", title: "Database Systems", made: ["EduConnect"],
            text: "How databases are modeled, queried and kept consistent.",
            points: ["Entity-relationship and relational models, and normal forms", "Query languages and how queries are optimized", "Concurrency control, security and integrity"] },
          { code: "CS 415", when: "Spring 2025", title: "Game Development",
            text: "Making a game in a team, and learning what goes on inside the engine.",
            points: ["Geometric modeling, shaders and real-time rendering", "Game physics and AI", "Working in a modern game engine"] }
        ] }
      ]
    },
    {
      title: "Harvard University", short: "Harvard", color: "#c23a4b",
      sub: "School of Engineering and Applied Sciences", degree: ["M.S. in Computational Science", "and Engineering"],
      when: "Aug 2026 – expected May 2028",
      text: "M.S. student in Computational Science and Engineering, Harvard SEAS.",
      points: ["Focused on AI perception, 3D reconstruction and geometric learning", "Working on continual learning for vision-language models with Prof. Qianqian Wang"],
      folders: [
        { title: "Harvard, Fall\u00a02026", color: "#c23a4b", items: [
          { code: "APMTH 207", when: "Fall 2026", title: "Stochastic Methods in Artificial Intelligence",
            text: "Modeling and inference under uncertainty: simulate, optimize, and work out how sure the answer is.",
            points: ["Monte Carlo sampling, from Metropolis-Hastings to Hamiltonian Monte Carlo", "Bayesian inference, variational methods and diffusion models", "Evolution strategies, stochastic gradient descent and reinforcement learning"] },
          { code: "COMPSCI 1750", when: "Fall 2026", title: "Computer Graphics",
            text: "The math and shader code that turn a 3D scene into a picture, in OpenGL.",
            points: ["Coordinate systems, quaternions and camera projection", "Rasterization, materials and texture mapping", "Keyframe animation, splines and color theory"] },
          { code: "APCOMP 215", when: "Fall 2026", title: "Advanced Practical Data Science",
            text: "Taking an AI model out of the notebook and running it as a service people can use.",
            points: ["Containers, cloud deployment and Kubernetes", "Data pipelines, training workflows and monitoring", "Retrieval-augmented generation, agents and fine-tuning"] },
          { code: "COMPSCI 1066", when: "Fall 2026", title: "Build at the Speed of Thought",
            text: "Building software together with AI, and still understanding and testing what it wrote.",
            points: ["Directing an AI and checking its work", "Testing and version control", "Comparing AI models"] }
        ] }
      ]
    }
  ],

  /* Research, newest first. model picks the exhibit in the cabinet (chair / lidar / bike / mouse, four at most).
     "arm" is the little robot arm by the sofa. Without a model the camera shows the whole cabinet */
  research: [
    {
      model: "arm", tag: "Continual learning",
      title: "Continual learning with frozen vision-language models", as: "Graduate researcher with Prof. Qianqian Wang, Harvard", when: "Oct 2026 – present",
      text: "How can a vision-language model keep learning from experience when its weights never change?",
      points: [
        "The weights stay fixed. An agent harness around the model writes, retrieves and updates an external memory",
        "Early stage: designing experiments on what to store, consolidate and revise"
      ]
    },
    {
      model: "chair", tag: "EM2Mesh",
      title: "3D mesh reconstruction from electric fields", as: "Research assistant with Prof. Zhen Peng, UIUC", when: "Feb 2026 – Aug 2026",
      text: "EM2Mesh recovers a 3D mesh from a single noisy 2D electric-field map, despite severe depth ambiguity and clutter.",
      points: [
        "Two stages: an autoencoder learns a triplane shape prior with an SDF decoder, then a CNN maps the field into it",
        "Also evaluated occupancy representations and coordinate-based decoders",
        "Trained and validated on simulated fields, with different objects for each"
      ],
      photo: "photos/em-field-to-shape.jpg", caption: "Simulated electric field in, 3D shape out, with the true shape beside it. Selected validation examples."
    },
    {
      model: "lidar", tag: "FAST-LIVO2",
      title: "World-aligned 3D mapping with FAST-LIVO2", as: "Research assistant", when: "May 2026 – Jul 2026",
      text: "Deployed FAST-LIVO2, LiDAR-inertial-visual odometry for SLAM, on a custom sensor platform and aligned its trajectories to world coordinates.",
      points: [
        "Sensors: Hikrobot CS016 camera, Livox MID-360 LiDAR and an IMU",
        "Integrated synchronized streams in ROS; calibrated intrinsics and LiDAR-camera extrinsics",
        "Resolved synchronization, distortion, projection and point-cloud artifacts; points on flat surfaces scatter by about 2 cm (RMS)",
        "Added an external positioning antenna as the reference and calibrated it to the LiDAR"
      ],
      photo: "photos/lidar-map.jpg", caption: "Outdoor campus reconstruction"
    },
    {
      model: "bike", tag: "CAST",
      title: "Single-image 3D scene reconstruction with CAST", as: "Research assistant with Prof. Zhen Peng, UIUC", when: "Oct 2025 – Jan 2026",
      text: "Adapted Junjie Wang's unofficial implementation of the CAST paper for post-disaster analysis, replacing remote APIs with local models.",
      points: [
        "Local models including Qwen3-VL-8B; end-to-end inference in roughly 10 to 20 GB of GPU memory",
        "Added an OpenCV renderer in place of Blender, and one coordinate frame for depth, pose and rendering",
        "Evaluated about 20 scenes across segmentation, occlusion completion, TripoSR meshes, depth and pose",
        "Fed the reconstructed geometry into a Monte Carlo simulation of EM-wave propagation"
      ],
      photo: "photos/city-pipeline.jpg", caption: "One photo, five objects, one 3D scene. A test on an ordinary city photo: the Tripo3D service made these meshes, the local version uses TripoSR.",
      links: [["GitHub", "https://github.com/WHZ2003/CAST"]]
    },
    {
      model: "mouse", tag: "Mice",
      title: "Computational modeling of decision making in mice", as: "Research assistant with Prof. Ivan Thomas Abraham, UIUC", when: "Jan 2025 – Apr 2026",
      text: "A differentiable model in Julia that emulates a mouse's choices trial by trial.",
      points: [
        "Extends discrete-state GLM-HMMs with continuous attention and feedback-dependent transitions",
        "On held-out sessions, its left-or-right choice matches the mouse's on about 75% of trials"
      ]
    },
    {
      tag: "Novasky",
      title: "Novasky Technology: airport runway debris detection", as: "Digital image processing intern, Changsha, China", when: "Jun 2023 – Aug 2023",
      text: "An internship. I developed a real-time pipeline that detects foreign objects on airport runways.",
      points: [
        "Compared ViBe++, ViBe, Gaussian mixture models, KNN, optical flow and temporal difference in changing weather and light",
        "Reduced false alarms from moving backgrounds with region-of-interest filtering and morphological processing",
        "Ran frame capture, image analysis and result transmission in parallel threads"
      ]
    }
  ],

  /* Little robot arm: what I want to work on next */
  future: [
    {
      title: "Learning without retraining", when: "Continual learning",
      text: "I want a frozen vision-language model to keep learning from experience, through memory and the harness around it.",
      points: [
        "The model's weights never change. What it learns is kept in a memory outside the model",
        "The harness is the code around the model. It reads from that memory and writes to it",
        "Open questions: what to store, when single experiences become general knowledge, and what to do when new evidence contradicts an old memory",
        "This is my current work with Prof. Qianqian Wang at Harvard, at an early stage"
      ]
    },
    {
      title: "Shape from imperfect signals", when: "3D reconstruction",
      text: "I want to keep working on 3D reconstruction and geometric learning: building representations of the physical world from images, sensor streams and electromagnetic signals. It continues my work on EM2Mesh, single-image scenes and LiDAR mapping."
    }
  ],

  /* Posters above the sofa. poster picks the drawing (endfield / zenless / rail), line is the game's own slogan; "/" is where the poster breaks it */
  games: [
    { poster: "endfield", title: "Arknights: Endfield", line: "Over the frontier, / into the front", text: "Exploration, squad combat and building automated factories. By Hypergryph." },
    { poster: "zenless", title: "Zenless Zone Zero", line: "Welcome to / New Eridu", text: "Stylish action combat in the city of New Eridu. By HoYoverse." },
    { poster: "rail", title: "Honkai: Star Rail", line: "May this journey / lead us starward", text: "A turn-based space adventure aboard the Astral Express. By HoYoverse." }
  ],

  /* The arcade inside the computer (lab/games.js). from: where the idea comes from, [zone, index] */
  arcade: [
    {
      id: "field", title: "Hidden Charges", from: ["lab", 1],
      text: "The left side maps the electric potential around charges you can't see. Drag the charges on the right until your map looks the same.",
      points: ["Red is a positive charge, blue is a negative one", "In my research the question is which 3D shape made the field. Here it is only which charges"]
    },
    {
      id: "scan", title: "Dark Scan", from: ["lab", 2],
      text: "You are a robot in a dark maze, and a LiDAR is all you can see with. Find the yellow exit.",
      points: ["Every scan leaves a point cloud behind. Near points are red, far ones are blue", "The fewer scans, the better"]
    },
    {
      id: "ports", title: "Left or Right", from: ["lab", 4],
      text: "You are the mouse. One side gives water more often, and now and then the better side switches without warning.",
      points: ["40 turns. At the end you see where the better side was", "You are compared with a simple learning rule written for this game. It is not the model from my research"]
    },
    {
      id: "view", title: "Find the View",
      text: "From almost every direction these points look like noise. Turn them until a picture appears.",
      points: ["Blue means far off, red means you are close", "Five pictures"]
    },
    {
      id: "snake", title: "Snake",
      text: "The classic. Eat, grow, and don't bite yourself.",
      points: ["It speeds up as you grow"]
    }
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
     brief: the line under the title in the list. microscope: true links the microscope on the rack to that box */
  projects: [
    {
      spine: "DiT + DDPM", color: "#2f6fb0",
      title: "Diffusion Transformers and DDPM", when: "Spring 2026",
      brief: "Image generation in PyTorch, trained on MNIST",
      text: "A Diffusion Transformer and a complete DDPM training and sampling pipeline in PyTorch, trained on MNIST.",
      points: [
        "Patch embeddings, multi-head attention and DDPM sampling, then the same network trained with flow matching",
        "FID on 1,000 samples, lower is better: 82 with DDPM, where the course asked for 120 to 150, and 49 with flow matching",
        "Coursework for UIUC CS 444, Deep Learning for Computer Vision, with Yuhui Liu"
      ],
      photo: "photos/cv-dit-samples.png", caption: "MNIST samples after 100 training epochs",
      links: [["GitHub", "https://github.com/WHZ2003/Deep-Learning-in-Computer-Vision"]]
    },
    {
      spine: "Fourier", color: "#e0a53c",
      title: "Fourier-feature networks for images and 3D shapes", when: "Spring 2026",
      brief: "Learns an image, then a 3D shape, from coordinates",
      text: "A network learns an image from pixel coordinates. The 3D version learns signed distance and color, one network per shape.",
      points: [
        "2D in NumPy with hand-written backpropagation; 3D in PyTorch, with Marching Cubes for the mesh",
        "On a 32\u00a0×\u00a032 test pattern, Fourier features raise held-out PSNR from 23 to 37 dB",
        "Coursework for UIUC CS 444, with Yuhui Liu; the 3D version was extra credit"
      ],
      photo: "photos/fourier-image.webp", caption: "The 2D step: a small NumPy network learns a 128\u00a0×\u00a0128 image from pixel coordinates. Left is its output, right is the original. Below: epochs 0, 62, 248 and 434.",
      links: [["GitHub", "https://github.com/WHZ2003/Deep-Learning-in-Computer-Vision/tree/main/assignments/mp2-neural-networks"]]
    },
    {
      spine: "Foresight", color: "#d9583b",
      title: "What can robot foresight tell us in words?", when: "Sep 2026",
      brief: "An adapter between frozen InternVLA and Qwen",
      text: "A small adapter connects the internal foresight states of a frozen InternVLA to a frozen Qwen, so it can describe what the robot is doing.",
      points: [
        "11 of 16 test sentences were fully supported by the clip, against 1 of 16 with an averaged input and 2 of 16 with another clip's states",
        "Exploratory: an AI assistant judged the sentences and the 16 clips were reused during development; object relations and directions can still be wrong"
      ],
      photo: "photos/thumb-foresight.webp", caption: "A test clip from the LIBERO simulator, first and last frame, 0.4 s apart. The sentence it produced, one of the 11 supported: “The gripper lowers the held patterned bowl toward the striped plate while keeping its fingers closed around the rim.”",
      links: [["GitHub", "https://github.com/WHZ2003/InternVLA-A1.5-Intrepretation"]]
    },
    {
      spine: "Z Agent", color: "#5b6ee0", microscope: true,
      title: "Z Agent", when: "Since Sep 2026",
      brief: "An AI research agent for microscopy images",
      text: "An AI research agent for microscopy image analysis. Team project.",
      photo: "photos/thumb-zagent.webp", caption: "A result: one frame of a time-lapse of growing bacteria. Left is the raw image, right shows the cells Z\u00a0Agent marked. Images: TOIAM dataset, Seiffarth et al., CC\u00a0BY\u00a04.0."
    },
    {
      spine: "RISC-V OS", color: "#4d8c57",
      title: "A Unix-like OS on RISC-V", when: "Fall 2024",
      brief: "Virtual memory, processes, file system, drivers",
      text: "A small operating system in C and RISC-V assembly that loads and runs user programs in QEMU. Team project for UIUC ECE 391.",
      points: [
        "Virtual memory, processes with fork and exec, and system calls",
        "A file system, plus serial port and disk drivers",
        "Runs a text Star Trek game and a Rule 30 animation at the same time"
      ],
      photo: "photos/os-games.png", caption: "Super Star Trek and Rule 30, each running as a user program on our kernel. Captured in this site's RISC-V emulator."
    },
    {
      spine: "FPGA Game", color: "#c23a6b",
      title: "Two-player fighting game on an FPGA", when: "Spring 2024",
      brief: "Graphics and music as SystemVerilog hardware",
      text: "The fighters, graphics and music are all hardware, written in SystemVerilog. It plays over HDMI with a USB keyboard. Final project for UIUC ECE 385.",
      points: [
        "One state machine per fighter, with sprites stored in on-chip memory",
        "Earlier labs: a 16-bit CPU and an HDMI text controller on AXI4-Lite"
      ],
      photo: "photos/fpga-fight.png", caption: "A frame drawn from the game's sprite memories"
    },
    {
      spine: "Battlebot", color: "#d9702b",
      title: "Antweight battlebot", when: "Spring 2026",
      brief: "A 2 lb combat robot, built in a team of three",
      text: "A 2 lb combat robot with a front lifter, driven from a web page over Wi-Fi. Senior design project for UIUC ECE 445, in a team of three. I worked on the 3D-printed parts and the mechanical assembly.",
      points: [
        "An ESP32-S3 runs two gear motors and a servo lifter",
        "Commands take 78 ms on average, and the robot stops within 250 ms if the link drops",
        "Early versions reset when the lifter moved: a 1.44 V dip. Giving the servo its own supply fixed it"
      ],
      photo: "photos/battlebot.jpg", caption: "The robot with its lid off, showing the controller board and the two gear motors"
    },
    {
      spine: "Trellis", color: "#8a5fb5",
      title: "Trellis", when: "Dec 2026",
      brief: "A workspace where coding agents share long tasks",
      text: "A local graph workspace where coding agents from different vendors split up long tasks, check each other's work, and wake their parent when done.",
      points: ["Written in TypeScript"],
      links: [["GitHub", "https://github.com/WHZ2003/Trellis"]]
    },
    {
      spine: "EduConnect", color: "#3f9f86",
      title: "EduConnect", when: "Fall 2025",
      brief: "Compare university programs, tuition and earnings",
      text: "Helps students explore university programs, compare tuition and graduate earnings, and save a shortlist. Team project for UIUC CS 411.",
      points: [
        "Covers 2,378 institutions and 66,342 bachelor's program records",
        "Flask with SQLite or MySQL, session login and ownership checks",
        "With Yuhui Liu, Tianxiang Wu and Zixuan Huang"
      ],
      links: [["GitHub", "https://github.com/WHZ2003/EduConnect"]]
    },
    {
      spine: "Little Blue", color: "#3a86c8",
      title: "Little Blue", when: "Oct 2026",
      brief: "A desktop companion that chats and picks its own games",
      text: "A desktop companion that chats, remembers things and picks its own games to play.",
      points: [
        "Transparent PySide6 window with sprite animation; the life simulation runs fully offline",
        "Hybrid memory search with keywords and local Chinese embeddings"
      ],
      links: [["GitHub", "https://github.com/WHZ2003/Little-Blue"]]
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
    { title: "From electric field to shape", text: "A laptop and a whale rebuilt from their simulated electric fields, with the true shapes on the right. These are selected validation examples; fine details such as the keyboard are still lost.", photo: "photos/em-field-to-shape.jpg" },
    { title: "More shapes from fields", text: "A shark, a fox and a hammer. Reconstructions are above, true shapes below. These are selected validation examples; thin parts remain hard.", photo: "photos/em-gallery.jpg" },
    { title: "Campus point-cloud map", text: "Buildings and a tree-lined road mapped with FAST-LIVO2 on real sensors.", photo: "photos/lidar-map.jpg" },
    { title: "From one photo to a 3D scene", text: "The photo is split into objects, given depth, and rebuilt in 3D. In this test the Tripo3D service made the object meshes.", photo: "photos/city-pipeline.jpg" },
    { title: "The city from another angle", text: "Three towers, a boat and a palm tree, each rebuilt as its own 3D object. Object meshes were generated with Tripo3D.", photo: "photos/city-scene.jpg" },
    { title: "Object detection", text: "DETR predictions on VOC image 004426. Overlapping and extra boxes are kept as produced.", photo: "photos/cv-detr-prediction.webp" }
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
