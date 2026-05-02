# {{appName}} SaaS Dashboard Scaffold

Create a production-ready React SaaS dashboard for {{appName}}.

## Stack
- Vite + React 18 + TypeScript
- UI Library: {{uiLibrary}}
- Auth: {{authProvider}}
- Routing: React Router v6
- State: Zustand
- Charts: Recharts

## Features/Pages: {{features}}

## File Structure
```
{{appName}}-dashboard/
├── src/
│   ├── App.tsx
│   ├── layouts/
│   │   ├── DashboardLayout.tsx
│   │   └── AuthLayout.tsx
│   ├── pages/
│   │   └── [one page per item in {{features}}]
│   ├── components/
│   │   ├── Sidebar.tsx
│   │   ├── Header.tsx
│   │   ├── StatCard.tsx
│   │   └── DataTable.tsx
│   ├── store/
│   │   └── useAppStore.ts
│   └── theme/
│       └── index.ts
```

## Requirements per page in {{features}}
- Each page gets its own file in `src/pages/`
- Overview page: 4 stat cards + a Recharts AreaChart (mock data)
- Every page imports from DashboardLayout
- Navigation highlights the active page in the Sidebar

## Sidebar
- Collapsed/expanded state persisted in Zustand
- Icons from lucide-react
- Each item in {{features}} maps to a nav link

## DashboardLayout.tsx
- Responsive: sidebar collapses to icon-only on mobile
- Header has: search bar, notifications bell, user avatar dropdown
- Dark/light mode toggle persisted in localStorage via Zustand
