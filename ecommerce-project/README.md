# Ecommerce Front End (React)

The React front end of my ecommerce store. See the [main README](../README.md) for the live site, screenshots, and which parts I built myself.

I built it by following [SuperSimpleDev's React course](https://github.com/SuperSimpleDev/ecommerce-project). The live search suggestions and the "10+" quantity option are my own additions.

## Scripts

Start the backend in `../ecommerce-backend` first (`npm run dev`), because the dev server proxies `/api` and `/images` to `http://localhost:3000`.

| Command | What it does |
| --- | --- |
| `npm install` | Install dependencies |
| `npm run dev` | Start the Vite dev server |
| `npx vitest` | Run the tests (Vitest + React Testing Library) |
| `npm run lint` | Run ESLint |
| `npm run build` | Build into `../ecommerce-backend/dist`, where Express serves it |
