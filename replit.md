# Simplrr – replit.md

## Overview

Simplrr is a premium cross-platform mobile task manager built with React Native + Expo (TypeScript). Combines the best of Things, Microsoft To Do, and Todoist with a clean Planova-inspired design system. Runs on iOS, Android, and web.

Core features:
- **Today view**: Focus tasks (max 3), today's tasks, InspirationCard (subtle daily quote or verse based on user preference)
- **Lists**: Smart lists (Today, Upcoming, Calendar, Brain Dump, Logbook) + user-created lists with colors & groups
- **Brain Dump**: Quick idea capture screen (tasks without a list), move ideas to lists later
- **Search**: Live search across task titles, notes, and tags
- **Profile**: Photo upload, dark/light mode toggle, inspiration preference, settings, data management
- **Task Detail**: Full editing with subtasks, due dates, tags, notes, list assignment, star/important
- **Onboarding**: 5-step walkthrough with witty copy, inspiration preference, photo upload

The app stores all data locally via AsyncStorage. No authentication or cloud sync.

---

## Design System

### Colors (Planova-inspired)
- **Primary/Accent**: `#0760FB` (Brandeis Blue)
- **Star/Important**: `#FFC734` (Sunglow)
- **Secondary**: `#7159FF` (Very Light Blue/Purple)
- **Destructive**: `#FF5D39` (Portland Orange)
- **Success**: `#34C759` / `#30D158` (dark)
- **Light bg**: `#FFFFFF`, surface `#F5F6FA`, surfaceSecondary `#E9ECF2`
- **Dark bg**: `#000000`, surface `#1C1C1E`, surfaceSecondary `#2C2C2E`

### Font
Outfit (Google Fonts) — Regular 400, Medium 500, SemiBold 600, Bold 700. Loaded via `@expo-google-fonts/outfit`.

### Design Language
Clean, minimal, generous padding, large bold headings (Outfit Bold), rounded corners (14-16px), blue FABs, white cards on light gray backgrounds, strategic yellow for stars, purple for secondary accents.

---

## Navigation & Routes

### Tab Bar (3 visible tabs)
| Tab | File | Icon |
|---|---|---|
| Today | `app/(tabs)/index.tsx` | star (yellow when active) |
| Lists | `app/(tabs)/projects.tsx` | list |
| Profile | `app/(tabs)/settings.tsx` | person-circle |

Search is hidden from the tab bar (`href: null`). Accessed via "Quick Find" bar at top of Lists screen, which navigates to `app/(tabs)/search.tsx`.

### FAB Popup Menu
Both Today and Lists screens have a blue FAB that opens a popup with:
- **New Task** — adds to inbox (Lists) or today (Today screen)
- **New List** — opens list creation modal with color picker
- **New Group** — opens group creation modal

### Stack Screens
| Route | File | Description |
|---|---|---|
| `/onboarding` | `app/onboarding.tsx` | Full-screen modal, no gesture dismiss |
| `/project/[id]` | `app/project/[id].tsx` | List detail with colored header |
| `/task/[id]` | `app/task/[id].tsx` | Task detail with all edit fields |
| `/smart-list/[type]` | `app/smart-list/[type].tsx` | Inbox/Upcoming/Logbook views |
| `/calendar` | `app/calendar.tsx` | Monthly calendar with task dots, date selection |

---

## Data Model

Defined in `types/index.ts`:
- `Project`: id, name, emoji, notes, color, groupId, sortOrder, createdAt, backgroundTheme
- `Task`: id, title, createdAt, dueDate, completedAt, isFocus, isImportant, projectId, tags[], notes
- `Subtask`: id, title, isDone, taskId
- `ListGroup`: id, name, isExpanded, sortOrder, createdAt
- `Tag`: id, name, color, createdAt
- `UserProfile`: name, photoUri, inspirationMode, hasCompletedOnboarding, createdAt
- `InspirationItem`: type (quote|verse), text, reference?

### Storage
All via `AsyncStorage` in `db/database.ts` under `@simplrr_*` keys.

### Theme
User-controlled via `ThemeProvider` in `hooks/useTheme.ts`. Defaults to light (white). Stored in AsyncStorage under `@simplrr_theme`. Toggle in Profile > Appearance section.

### App Background
App-wide background image configurable in Profile > Appearance > App Background. Stored as `appBackground` setting. Options: snow (default), forest, mountain, none. Images in `assets/images/bg-*.jpg` at 25% opacity via `ScreenBackground` component. Per-list backgrounds also support image themes (`img-snow`, `img-forest`, `img-mountain`), gradients, and solid colors via `backgroundTheme` field on `Project`.

### Lists Organization
Groups render above ungrouped Lists on the Lists screen. Lists can be moved into/out of groups via the "..." menu > "Add to Group" / "Move to Group" option. Sign out available in Profile settings.

### Inspiration
Shows one item per day (deterministic by day-of-year). Only shows the user's chosen type (quote or verse). Changeable in Profile > Inspiration. No in-card toggle.

### Context
`contexts/DataContext.tsx` wraps the app and exposes all CRUD operations + derived lists (focusTasks, todayTasks, inboxTasks, completedTasks, tags, listGroups, profile).

---

## Key Dependencies

| Package | Purpose |
|---|---|
| `@expo-google-fonts/outfit` | Outfit font family |
| `expo-router` | File-based navigation |
| `@react-native-async-storage/async-storage` | Local data persistence |
| `expo-haptics` | Tactile feedback on all interactions |
| `expo-image-picker` | Profile photo upload |
| `expo-linear-gradient` | Gradient backgrounds (InspirationCard, onboarding) |
| `@react-native-community/datetimepicker` | Date picker in task detail |
| `react-native-gesture-handler` | Swipe gestures |
| `expo-blur` + `expo-glass-effect` | Tab bar blur effects |
| `@tanstack/react-query` | Server state (wired but app is local-only) |

### Environment Variables
- `SESSION_SECRET` — Server session secret
- `EXPO_PUBLIC_DOMAIN` — API domain for fetch URLs
- Replit env vars for CORS and proxy setup

---

## Workflows
- **Start Backend**: `npm run server:dev` — Express server on port 5000 (landing page + API)
- **Start Frontend**: `npm run expo:dev` — Expo dev server on port 8081

---

## User Preferences
Preferred communication style: Simple, everyday language.
