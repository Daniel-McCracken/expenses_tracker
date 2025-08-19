### Budget Tracker (React + Vite)

A fast, mobile-friendly personal budget tracker that works offline in the browser and persists data to localStorage. It supports transactions, categories, budgets, recurring transactions, CSV import/export, goals & savings with progress, and a draggable dashboard layout.

### Features

- **Transactions**: add/edit/delete, categories, income/expense, tags, inline editing
- **Month navigation**: safe month handling (never gets stuck on empty months)
- **Budgets**: overall and per-category with progress visuals
- **Recurring transactions**: auto-generate due items; pause/resume; edit templates
- **CSV import/export**: robust parser; import via file picker or drag & drop
- **Goals & savings**: emergency/vacation/general goals; progress bars; completion celebration
- **Dashboard layout**: drag-and-drop section ordering; persistent layout; reset layout
- **Charts**: category spend (pie) and income vs expense trend (line)
- **Responsive UI**: mobile and desktop; icons optimized and centered

### Tech Stack

- React 19 + Vite 7
- Recharts for charts
- dnd-kit for drag-and-drop ordering
- framer-motion for micro animations
- lucide-react for icons

### Getting Started

1) Install dependencies
```bash
npm install
```

2) Run locally (dev server)
```bash
npm run dev
```

3) Build for production (outputs to `dist/`)
```bash
npm run build
```

4) Preview production build
```bash
npm run preview
```

### Deployment

Upload the `dist/` folder to any static host (Netlify, Vercel, Cloudflare Pages, S3/CloudFront, GitHub Pages). If deploying under a subpath (e.g., GitHub Pages repo site), set `base` in `vite.config.js` accordingly before `npm run build`.

### Data Persistence

All user data (transactions, layout, budgets, goals, recurring templates) are saved to `localStorage` under a single key. No server/database required.

### Keyboard & Accessibility

- Drag handles are keyboard-accessible via dnd-kit’s keyboard sensor
- Buttons and icons are centered with clear hit targets
- Forms have basic validation

### Notes

- Bundle size can be reduced with further code splitting; current setup favors simplicity.

### License

MIT


