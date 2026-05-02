## Rules for react-component-library execution

- Every component must have its own subfolder with tsx + stories + test files
- src/index.ts must export every component and its Props type
- No default theme colors — use CSS custom properties (var(--color-*)) for theming
- Tests must actually assert behavior, not just render without crashing
- Create the project in a folder named {{libraryName}}
