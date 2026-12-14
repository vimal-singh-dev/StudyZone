# Phase 3: UI/UX & Design System (Japanese Minimalism)

## 1. Aesthetic Direction
StudyZone adopts a calm, high-clarity, utilitarian aesthetic inspired by Japanese minimalism and precision productivity tools. Every pixel serves an operational purpose: receptionists can check in a student in 2 seconds, and managers can read a 200-seat floor plan at a glance.

## 2. Design Tokens

| Token | Light Mode | Dark Mode | Usage |
| :--- | :--- | :--- | :--- |
| `--bg-canvas` | `#F7F7F5` | `#111113` | Warm neutral app background |
| `--bg-surface` | `#FFFFFF` | `#18181B` | Panels, tables, floor plan canvas frame |
| `--bg-subtle` | `#F1F1EE` | `#222226` | Secondary headers, table hover, recessed inputs |
| `--text-primary` | `#18181B` | `#F4F4F5` | Primary headings, body, seat labels |
| `--text-muted` | `#71717A` | `#A1A1AA` | Captions, metadata, timestamps |
| `--accent` | `#365C49` | `#4D8066` | Muted forest-green primary actions & active indicators |
| `--accent-hover` | `#2B4A3A` | `#5C9678` | Primary button hover |
| `--border` | `#E4E4E7` | `#27272A` | 1px hairline borders |
| `--success` | `#15803D` | `#22C55E` | Available / Paid / Checked-in |
| `--warning` | `#B45309` | `#F59E0B` | Expiring soon / Hold / Pending |
| `--error` | `#B91C1C` | `#EF4444` | Overdue / Maintenance / Conflict |

- **Typography:** `Inter` (UI) and `JetBrains Mono` (Seat codes, IDs, currency amounts, timestamps).
- **Spacing:** Strict 4px / 8px grid (`4, 8, 12, 16, 24, 32`).
- **Radius:** `6px` (buttons, inputs, badges) to `8px` (panels, modals).

## 3. Seat Visual Encoding (Color + Icon + Text — WCAG 2.2 AA)
Never rely on color alone. Every seat node on the floor plan renders:
1. **Seat Code** (e.g. `A-01`)
2. **Status Border & Fill** (subtle tint, never neon)
3. **Status Glyph/Badge** (e.g., dot for physically occupied, lock for reserved, wrench for maintenance, clock for expiring, alert triangle for overdue)

## 4. Role-Based Task Interfaces
- **Owner / Manager:** Compact left rail (Overview, Floor Plan, Editor, Members, Plans & Shifts, Billing & Expenses, Attendance, Cards, Reminders, Analytics, Settings) + Command Palette (`Ctrl+K` / `Cmd+K`).
- **Receptionist:** Quick-action header (Fast Lookup, QR Check-In/Out, Walk-in Visitor, Quick Collect).
- **Member Portal:** Focused single-column/2-column layout (My Seat & Map Locator, My QR Card, Fee Deadlines & Receipts, Attendance Log, Requests).

## 5. Anti-Generic-AI Checklist (Enforced)
- No decorative gradients, no glassmorphism, no giant hero banners inside the app, no fake charts, no decorative AI chatbots, no random illustrations.
- All statistics in Overview & Analytics are computed from real PostgreSQL queries.
