# TwoDue — Agent Guide

## What This App Is

**TwoDue** (a pun on "todo") is a Google Tasks–inspired, multi-list todo web app with one deliberate twist: **every time you check off a task, a ridiculous, over-the-top animation plays on screen** (paired with optional synthesized sound effects).

The productivity experience should feel crisp, calm, and familiar like Google Tasks — while task completions are unapologetically absurd and celebratory.

---

## Tech Stack & Hard Conventions

- **Package manager**: Always use `pnpm` (never `npm` or `yarn`).
- **Framework**: React 19 + **React Router Framework Mode** (v8+).
  - Import everything from `"react-router"` — **never** install or import `react-router-dom`.
  - Uses **SPA mode (`ssr: false`)** because persistence is currently client-side `localStorage`.
  - Uses **explicit config-based routing** with clean, plain filenames (do not introduce Remix flat-route underscore/dot naming conventions unless explicitly requested).
  - **Single page for now**: All visible lists live on one multi-column board page. React Router is configured with a shared layout + index route so future pages can be added easily later; do not add per-list detail routes unless asked.
- **Styling**: Tailwind CSS v4 (CSS-first `@theme inline` tokens) with light and dark modes controlled via the `.dark` class on `<html>`.
- **UI components**: `shadcn/ui` built on **`@base-ui/react`** primitives and `lucide-react` icons.
  - Note: `@base-ui/react` triggers use the `render={...}` prop pattern rather than Radix's `asChild`.
- **Animations**: `motion` imported from `"motion/react"` (not legacy `"framer-motion"`), plus HTML5 `<canvas>` 2D for high-particle effects.
- **Persistence**: Client-side `localStorage` with a versioned schema, graceful fallback to starter seed data on corrupt/empty storage, and reactive updates via a custom window state-change event.

---

## Product & UX Rules

Preserve these core behaviors when making changes:

1. **Google Tasks Multi-List Board**
   - Multiple lists sit side-by-side on a single horizontally scrollable board, plus a "New list" action at the end.
   - A collapsible sidebar (drawer on mobile) provides a primary **Create** button, **All tasks** / **Starred** filtering (via URL search params), and a **Lists** checklist to toggle which lists are visible on the board.
   - Each list card has a full-width **"Add a task"** button directly at the top, active tasks below with circular checkboxes, and a collapsible **`Completed (N)`** section at the bottom.
2. **Unified Inline Quick-Entry Row**
   - Clicking **"Add a task"** and clicking an **existing active task** must open the **exact same inline quick-entry row** (Title, Details, due-date chips/picker, Star toggle, and Delete when editing). Do not split creation and editing into separate modals or different UIs.
   - Clicking between controls inside the quick-entry row must not prematurely blur/close it; only commit/close when focus genuinely leaves the row container or on outside pointer-down / `Enter` in the title input / `Escape`.
3. **Automatic Random Animations Only**
   - Do **not** add a manual animation picker or "Chaos Mode" selector to the UI unless explicitly requested.
   - Animations fire **only** on the incomplete → complete transition (unchecking a completed item stays calm).
   - Selection draws from a Fisher-Yates shuffled bag containing every registered animation, preventing back-to-back repeats across reshuffles so users see the full variety before any animation repeats.
4. **Header Controls**
   - Keep the top bar minimal: sidebar toggle, TwoDue brand mark, sound mute toggle, and light/dark theme toggle.

---

## Animation Engine Engineering Guidelines

When adding, modifying, or optimizing animations:

- **Non-blocking & overlapping**: All effects mount inside a `fixed inset-0 pointer-events-none overflow-hidden` stage as independent timed instances. Rapid consecutive check-offs must overlap cleanly without blocking clicks or scrolling, and each instance must auto-unmount once its configured duration elapses.
- **Coordinate-anchored effects**: Completion events capture both the checkbox and task row bounding rects (`getBoundingClientRect()`). Any effect anchored to those coordinates must **clamp** its anchor/spread inside the viewport so elements never clip off-screen.
- **Mobile responsiveness**: Size emojis, typography, letter-spacing, and horizontal spreads fluidly (e.g., CSS `clamp(...)` or viewport-width scaling) so animations look dramatic on desktop without overflowing or feeling oversized on narrow mobile screens.
- **Refresh-rate independence**: `motion` is already time-based. Any custom `requestAnimationFrame` loop must compute clamped delta time in seconds (`dt = Math.min((now - lastTime) / 1000, 0.05)`) and scale all velocities, gravity, rotation, and exponential damping (`Math.pow(factor, dt)`) by `dt` so speed is identical on 60Hz, 120Hz, and 240Hz displays.
- **Canvas performance (critical)**:
  - **Never** mutate `ctx.font` or call `ctx.fillText(...)` for emojis/particles inside a `requestAnimationFrame` loop — repeated color-emoji shaping and rasterization causes severe frame drops.
  - Instead, pre-render each emoji/sprite **once** onto a small offscreen `<canvas>` at mount and blit it per frame with `ctx.drawImage(...)`.
  - Prefer direct `ctx.setTransform(...)` over repeated `ctx.save()` / `translate()` / `rotate()` / `restore()` calls, hoist shared per-frame calculations (`globalAlpha`, drag) outside particle loops, cull off-screen particles, cap `devicePixelRatio` at `2`, and always cancel `requestAnimationFrame` on unmount.
- **Procedural sound effects**: Sound cues are synthesized via the Web Audio API with zero external audio assets, gated by the user's sound preference, and wrapped in `try/catch` so restricted or headless environments never throw.
- **Adding a new animation**: Register its ID, metadata (emoji, label, subtitle, duration), sound cue, and visual component in the animation types, audio synth, and stage renderer; the shuffled bag and tests automatically adapt to the registered list.

---

## Verification & Testing

Run these commands from the project root before finishing changes:

- `pnpm typecheck` — runs React Router typegen + TypeScript strict check (must exit 0).
- `pnpm test --run` — runs the Vitest + React Testing Library suite in `jsdom`.
- `pnpm build` — verifies the production SPA build completes cleanly.
- `pnpm dev` — starts the local development server for manual/browser verification.

**Testing note**: Keep Vitest configured separately from the React Router Vite plugin (using the standard React Vite plugin instead), because the React Router Vite plugin conflicts with Vitest component test runs.
