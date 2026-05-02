## Rules Claude MUST follow when executing this package

- Create ALL files listed in the prompt — do not skip any
- Use TypeScript (.ts) for all source files, not JavaScript
- Do not use Three.js deprecated APIs (no Geometry, use BufferGeometry)
- GPU instancing is required for the particle system — no per-particle CPU loops
- GSAP ScrollTrigger must drive section transitions, not JS scroll events
- All shader files must be valid GLSL — no pseudocode
- Run `npm create vite@latest` as the first step if the project directory does not exist
- Create files in the current working directory under {{projectName}}/
- Do not install packages beyond what is listed in package.json
