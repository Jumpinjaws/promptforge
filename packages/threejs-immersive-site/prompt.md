# Three.js Immersive Site Scaffold

Create a production-ready Three.js immersive website project with the following specifications.

## Project: {{projectName}}
## Sections: {{pages}}
## Theme: {{theme}}
## Accent Color: {{colorScheme}}

---

## 1. Initialize Project

Create the following file structure:

```
{{projectName}}/
├── index.html
├── package.json
├── vite.config.ts
├── tsconfig.json
├── src/
│   ├── main.ts
│   ├── scene/
│   │   ├── SceneManager.ts
│   │   ├── ParticleSystem.ts
│   │   └── shaders/
│   │       ├── particle.vert
│   │       └── particle.frag
│   ├── sections/
│   │   └── [one file per section in {{pages}}]
│   ├── transitions/
│   │   └── ShaderTransition.ts
│   └── style.css
└── public/
```

## 2. package.json

```json
{
  "name": "{{projectName}}",
  "version": "0.1.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "three": "^0.170.0",
    "gsap": "^3.12.0"
  },
  "devDependencies": {
    "@types/three": "^0.170.0",
    "typescript": "^5.7.0",
    "vite": "^6.0.0"
  }
}
```

## 3. SceneManager.ts

Create `src/scene/SceneManager.ts` that:
- Initializes a Three.js WebGLRenderer with antialias, logarithmicDepthBuffer
- Creates a PerspectiveCamera (FOV 75, auto aspect)
- Sets up a main scene with fog matching the {{theme}} palette
- Handles window resize events with debouncing
- Exports `initScene()` returning `{ renderer, camera, scene }`
- Uses {{colorScheme}} as the primary accent/fog color

## 4. ParticleSystem.ts

Create `src/scene/ParticleSystem.ts` that:
- Uses THREE.Points with BufferGeometry and custom GLSL shaders
- Generates 50,000 particles in a sphere distribution with radius 80
- Each particle has random velocity, size (0.5-2.0), and opacity
- Uses InstancedBufferGeometry for GPU instancing (not CPU loop)
- The fragment shader fades particles near edges (soft circles, not squares)
- Exports `createParticleSystem(scene: THREE.Scene): THREE.Points`

## 5. GLSL Shaders

`src/scene/shaders/particle.vert`:
- Accepts `aSize` and `aOpacity` attributes
- Applies logarithmic depth correction
- Outputs gl_PointSize based on distance from camera

`src/scene/shaders/particle.frag`:
- Renders soft circular points using `length(gl_PointCoord - 0.5)`
- Applies `uColor` uniform (vec3) with `uOpacity` uniform (float)
- Discards fragments outside circle radius

## 6. Sections

For each section in {{pages}}, create `src/sections/<SectionName>.ts` that:
- Exports `mount(scene, camera): () => void` (returns unmount function)
- Adds section-specific 3D elements to the scene
- Uses GSAP ScrollTrigger to animate elements as user scrolls to this section
- The Hero section must have a large text mesh using TextGeometry or a billboard plane

## 7. ShaderTransition.ts

Create `src/transitions/ShaderTransition.ts` that:
- Uses a fullscreen quad with a custom GLSL shader
- Implements a noise-based wipe transition between sections
- Exposes `transition(fromSection, toSection, duration): Promise<void>`
- Uses GSAP for timing the shader uniform `uProgress` from 0 to 1

## 8. main.ts

Wire everything together:
- Call `initScene()` to get renderer/camera/scene
- Attach renderer.domElement to `document.getElementById('app')`
- Create `ParticleSystem` and add to scene
- Initialize GSAP ScrollTrigger
- Mount each section from {{pages}} in order
- Start render loop with `requestAnimationFrame`

## 9. Theme Styles ({{theme}})

Apply the following CSS custom properties in `src/style.css` matching the {{theme}} theme:
- `dark`: bg `#0a0a0f`, text `#e2e8f0`, accent `{{colorScheme}}`
- `cyberpunk`: bg `#0d0d1a`, text `#00ff9f`, accent `{{colorScheme}}`, neon glow shadows
- `minimal`: bg `#fafafa`, text `#1a1a1a`, accent `{{colorScheme}}`
- `light`: bg `#ffffff`, text `#111827`, accent `{{colorScheme}}`
- `brutalist`: bg `#f5f500`, text `#000000`, accent `{{colorScheme}}`, border-heavy

## 10. index.html

Standard HTML5 with `<div id="app"></div>`, imports `src/main.ts` as module, sets viewport meta. Background color matches {{theme}}.
