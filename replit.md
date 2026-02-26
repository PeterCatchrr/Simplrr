# Simplrr – replit.md

## Overview

Simplrr is a cross-platform mobile productivity app built with React Native + Expo (TypeScript). It runs on iOS, Android, and web. The app is a minimalist task manager featuring four main views: **Today**, **Inbox**, **Projects**, and **Settings**.

Core features:
- **Today view**: Shows focus tasks (max 3) and today's tasks with an inspiration card (quotes or Bible verses)
- **Inbox**: All tasks without a project, with quick-add and date assignment
- **Projects**: Organize tasks into named/emoji projects with subtask support and progress tracking
- **Settings**: Inspiration mode toggle, data export, and data reset

The app deliberately has no authentication, cloud sync, AI features, or complex extras — it is a locked V1 MVP.

---

## User Preferences

Preferred communication style: Simple, everyday language.

---

## System Architecture

### Frontend (React Native / Expo)

- **Framework**: Expo SDK ~54, using the file-based **Expo Router** for navigation
- **Navigation**: Bottom tab layout at `app/(tabs)/` — index (Today), inbox, projects, settings — plus a dynamic project detail screen at `app/project/[id]`
- **Styling**: Custom `useTheme` hook reads the device color scheme and returns a consistent color palette from `constants/colors.ts`. Accent color is teal (`#5BB5A2`). Supports light and dark mode automatically.
- **State / Data Layer**: A single `DataContext` (React Context + `useState`) wraps the entire app, providing all CRUD operations and derived lists (focusTasks, todayTasks, inboxTasks). Components call context methods directly — no Redux or Zustand.
- **Server Queries**: `@tanstack/react-query` and an Express API client (`lib/query-client.ts`) are included in the stack but are not wired to app features yet. The app data is currently fully local.
- **Gestures & Animations**: `react-native-gesture-handler` and `react-native-reanimated` for swipe-to-delete on task rows.
- **Keyboard**: `react-native-keyboard-controller` with a cross-platform compatibility wrapper (`KeyboardAwareScrollViewCompat`).
- **Haptics**: `expo-haptics` used throughout for tactile feedback.

### Data Storage

- **Current implementation**: `AsyncStorage` (`@react-native-async-storage/async-storage`) via `db/database.ts`. All data (projects, tasks, subtasks, settings) is stored as JSON strings under namespaced keys (`@simplrr_*`).
- **Intended implementation**: The original spec calls for `expo-sqlite` (installed and listed in `app.json` plugins), but the current `db/database.ts` uses AsyncStorage instead. Migration to SQLite is a potential next step.
- **No backend persistence**: All user data stays on device. There is no sync.

### Backend (Express Server)

- A minimal Express server lives in `server/index.ts` and `server/routes.ts`.
- Currently, the server has **no application routes** — only a CORS setup and a static landing page for web deployment.
- `server/storage.ts` has an in-memory `MemStorage` class for a `users` table (boilerplate, unused by the app).
- `shared/schema.ts` defines a Drizzle/PostgreSQL schema with a `users` table — this is boilerplate scaffolding and not used by the mobile app.

### Database Schema (Drizzle / PostgreSQL)

- `drizzle.config.ts` points to a PostgreSQL database via `DATABASE_URL`.
- `shared/schema.ts` defines only a `users` table (id, username, password) using `drizzle-orm/pg-core`.
- This schema is **not connected to the app's actual data model** (projects/tasks/subtasks). It is template scaffolding left over from the project setup.
- The real data model lives in `types/index.ts`: `Project`, `Task`, `Subtask`, `InspirationItem`.

### Type System

Defined in `types/index.ts`:
- `Project`: id, name, emoji (Feather icon name), notes, createdAt
- `Task`: id, title, createdAt, dueDate, completedAt, isFocus, projectId
- `Subtask`: id, title, isDone, taskId
- `InspirationItem`: type (quote|verse), text, optional reference

---

## External Dependencies

| Dependency | Purpose |
|---|---|
| `expo-router` | File-based navigation for React Native |
| `expo-sqlite` | SQLite (installed/planned, not yet used for app data) |
| `@react-native-async-storage/async-storage` | Current local data persistence |
| `@tanstack/react-query` | Server state management (wired up, not actively used for app data) |
| `drizzle-orm` + `drizzle-zod` | ORM for PostgreSQL (boilerplate, not used in app features) |
| `pg` | PostgreSQL driver (for server-side use) |
| `express` | Minimal API server for web deployment |
| `expo-haptics` | Tactile feedback on interactions |
| `expo-blur` + `expo-glass-effect` | Visual blur/glass effects in tab bar |
| `expo-linear-gradient` | Gradient backgrounds |
| `@react-native-community/datetimepicker` | Native date/time picker for task due dates |
| `react-native-gesture-handler` | Swipe gestures (task row delete) |
| `react-native-reanimated` | Smooth animations |
| `react-native-keyboard-controller` | Keyboard-aware scroll behavior |
| `@expo/vector-icons` (Ionicons, Feather) | Icon sets throughout the UI |
| `@expo-google-fonts/inter` | Inter font family |
| `expo-clipboard` | Copy-to-clipboard for data export |
| `expo-sharing` | Native share sheet for data export |
| `http-proxy-middleware` | Proxy for Replit development environment |

### Environment Variables

- `DATABASE_URL` — PostgreSQL connection string (required by `drizzle.config.ts`)
- `EXPO_PUBLIC_DOMAIN` — Domain used by the API client to construct fetch URLs
- `REPLIT_DEV_DOMAIN` / `REPLIT_DOMAINS` / `REPLIT_INTERNAL_APP_DOMAIN` — Replit-specific env vars used for CORS and build scripts