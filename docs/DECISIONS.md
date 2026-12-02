# Decisions

One line per decision where the docs were silent.

- The sibling backend folder is named `food-delivery-backend` and the frontend repository root is `food-delivery-frontend`; they stand for `../backend` and `frontend/` in the docs.
- ESLint is pinned to 9 because `eslint-plugin-jsx-a11y` does not support ESLint 10 yet.
- TypeScript is pinned to 5.9, the newest 5.x supported by `typescript-eslint`.
- shadcn/ui components are written by hand into `src/components/ui` on the `radix-ui` package with `components.json` present, instead of running the interactive CLI.
- A `--color-on-brand` token is added next to the design tokens so primary buttons stay readable in the dark theme, where `brand-600` is light.
- `tailwind-merge` is configured with the custom font size tokens (`text-body`, `text-small`, and so on), otherwise it drops text colors that sit next to them.
- The API client throws a normalized `ApiError` from a response middleware, so every query and mutation fails through one path.
- The root layout focuses the page `h1` after each navigation, and renders a skip link.
- The theme is `system`, `light` or `dark`, stored in `localStorage`, and applied before first paint by a one-line inline script in `index.html`, allowed by its sha256 in the CSP (a test keeps the two in sync); an external script was render-blocking in Lighthouse.
- Pages are lazy route modules that export a named `Component`, so there are no default exports in the app.
- The nginx image reads `API_ORIGIN`, `API_WS_ORIGIN` and `STORAGE_ORIGIN` at container start to build the CSP.
- Tokens `success-ink`, `danger-ink` and `warning-ink` (with dark overrides) are added for text because `*-600` fails 4.5:1 as small text; `*-600` stays for icons and borders.
- E2E users use `@demo.example.com` addresses because the backend email validator rejects `.test` domains.
- The profile page (name, surname, phone, bio, sessions) is built in M1 so the protected-route and sign-out acceptance can be verified in a browser; M9 adds the theme toggle to it.
- Forgot and reset password pages are open to signed-in users too, because the profile page links to them for sign out everywhere.
- `jsx-a11y/media-has-caption` is turned off for the lesson video component in the ESLint config because the API has no captions or subtitle tracks.
- The player is a route layout without a footer; the lesson page renders its own slim header, and visitors can open preview lessons without signing in.
- The API has no "my review" endpoint, so the student's own review is found by reading the first 100 reviews of the course; the API rejects a duplicate, and its message is shown.
- Quiz and attempt pages use the main layout (top bar) instead of the slim player bar, and links carry a `?course=` query so the page can show the course context and a back link.
- A quiz has no time limit in the API, so the quiz page shows progress as "N of M answered" and the pass mark instead of a timer. Answers are saved as a draft in `localStorage` per attempt and removed after submit.
- The e2e global setup and each e2e spec file restart the backend Valkey container to clear rate limits (10 registrations per hour); set `E2E_KEEP_RATE_LIMITS=1` to skip it.
- The WebSocket sends `{"type": "notification", "notification": {...}}` wrapped, plus `connected` and `pong` control messages, so the client parses a typed union instead of treating every frame as a notification.
- A pushed notification is prepended to the cached first page and the unread count is incremented; on every `connected` message the notification queries are refetched so anything published while the socket was down is not lost.
- While the socket is not open the unread count is polled every 60 s.
- Quizzes are created from the module card with one click using defaults (60% to pass, unlimited attempts); title and settings are edited on the quiz page.
- Once a quiz has attempts, the quiz page locks question type, points, option correctness and deletion in the UI, matching the API's 409 rule; wording and explanations stay editable.
- Written-answer grading lives at `/studio/grading` and `/studio/grading/:attemptId`; the form lists only answers with `needs_review` and requires whole points from 0 to the question's points.
- `/studio/analytics` is not a separate page: the Teaching dashboard already shows the teacher report, so each course row links to its own analytics page.
- Analytics sections load independently so one failing report does not hide the others; student filters and page live in the address.
- The admin range switch (30 days, 90 days, 12 months) lives in the address (`?range=`) and sets both the date range and the grouping (day, week, month) for every report on the page.
- The overview API has no period, so the revenue KPI sums the period's revenue series and the other KPIs show all-time counts; no trend percentages are shown because the API does not provide a previous period.
- Completion rate is completed enrollments divided by active plus completed enrollments, since pending and cancelled ones never started.
- Every chart has a text summary, an image role labelled by that summary, and a "View as table" toggle; chart animation is off so charts render the same for everyone and in screenshots.
- Category deletion relies on the API's 409 for categories that still have courses and shows its message.
- The backend admin panel link opens `/admin` on the API origin in a new tab.
- Recommendations are requested only for signed-in users because the API answers 401 to visitors; the catalog shows them only without filters on the first page, and the section hides itself when the list is empty.
- The theme choice (system, light, dark) is in the account menu for signed-in users and in a small theme menu in the top bar for visitors; it is stored in `localStorage` and applied before first paint.
- Scrollable table wrappers are focusable regions so keyboard users can scroll them; the lint rule allows the region role for that.
- Muted text is #62677e (was #6a6f86 in the design tokens) so it keeps 4.5:1 on the sunken and tinted backgrounds; the generated cover label sits on a solid dark pill for the same reason.
- `index.html` carries a static first-paint shell (top bar and hero text) that React replaces on mount, so first contentful paint does not wait for the JavaScript bundle.
- Course covers are chosen as an image file (JPG, PNG or WebP, up to 5 MB), previewed in the form and uploaded to storage right after the course is saved; the form no longer sends `cover_url`, and a failed cover upload keeps the saved course and shows a toast.
- A material's AI study draft has its own page (not the lesson panel), nothing is preselected for approval, and the page polls only while the draft is being written.
- The course assistant is a tab of the lesson player, shown to signed-in users only, because `/chat` needs a token; it searches the whole course, not only the open lesson.
- The API has no way to read a conversation back, so the messages live in the TanStack Query cache per user and course (never garbage collected, cleared on sign out); they survive moving between lessons and are lost on a page reload, and the server thread stays until the student deletes it.
- A question that fails stays in the text box with the API message; a 404 means the thread is gone, so the local conversation is cleared and the next question starts a new one; a 429 uses the shared cooldown notice.

