# Expected output for cyberpunk/neon-portfolio

Claude should create a `neon-portfolio/` directory containing:
- package.json with three + gsap dependencies
- src/scene/SceneManager.ts with WebGLRenderer setup
- src/scene/ParticleSystem.ts with GPU-instanced particles
- src/scene/shaders/particle.vert + particle.frag
- src/sections/Hero.ts, About.ts, Work.ts, Contact.ts
- src/transitions/ShaderTransition.ts
- src/main.ts wiring everything together
- Cyberpunk theme CSS with #00ff9f accent and neon glows
