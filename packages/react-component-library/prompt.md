# {{libraryName}} React Component Library

Create a publishable React component library named {{libraryName}}.

## Stack
- Vite library mode + TypeScript
- Storybook 8
- Vitest + @testing-library/react
- Styling: {{styling}}
- Components: {{components}}

## File Structure
```
{{libraryName}}/
├── src/
│   ├── index.ts
│   └── components/
│       └── [one folder per component in {{components}}]
│           ├── ComponentName.tsx
│           ├── ComponentName.stories.tsx
│           ├── ComponentName.test.tsx
│           └── ComponentName.module.css
├── .storybook/
│   ├── main.ts
│   └── preview.ts
├── vite.config.ts
├── package.json
└── tsconfig.json
```

## Per component in {{components}}
- TypeScript props interface exported as `ComponentNameProps`
- Default export of the component
- Storybook story with Default, Disabled, Loading variants (where applicable)
- Vitest test: renders without crashing, snapshot test, key interaction test

## vite.config.ts (lib mode)
```typescript
export default defineConfig({
  plugins: [react()],
  build: {
    lib: { entry: 'src/index.ts', formats: ['es', 'cjs'] },
    rollupOptions: {
      external: ['react', 'react-dom'],
      output: { globals: { react: 'React' } },
    },
  },
});
```

## package.json exports
- `"main": "dist/{{libraryName}}.umd.cjs"`
- `"module": "dist/{{libraryName}}.js"`
- `"exports"` field with conditional exports
- `"peerDependencies"`: react >=17, react-dom >=17
