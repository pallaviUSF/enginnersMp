# React + Vite

## Authentication setup

Configure the required API URL before signup. Social sign-in variables are optional until provider credentials are available:

```env
VITE_API_BASE_URL=http://localhost:3000/api/v1
VITE_GOOGLE_CLIENT_ID=your-google-oauth-client-id
VITE_APPLE_CLIENT_ID=your-apple-service-id
VITE_APPLE_REDIRECT_URI=http://localhost:5173/login
```

Copy `.env.example` to `.env` and set values for the target environment. `VITE_DEV_PORT` changes the local Vite development server port. Vite reads `VITE_*` values at build time, so update the hosting provider's frontend build variables and rebuild/redeploy to apply changes. Never put secrets in frontend environment variables: values prefixed with `VITE_` are included in browser-delivered assets.

All frontend API calls use the shared `apiUrl(endpoint)` helper in `src/auth.js`; set `VITE_API_BASE_URL` to the backend origin plus `/api/v1`. For example, with the backend at `http://192.168.1.4:3000`, set `VITE_API_BASE_URL=http://192.168.1.4:3000/api/v1`. Requests then go directly to that backend URL and are visible as such in the browser Network panel. Restart Vite after changing `.env`.

Google and Apple sign-in are enabled when their client IDs are configured. Set the same Google client ID in the backend's `GOOGLE_CLIENT_ID`; set the Apple Service ID in both frontend `VITE_APPLE_CLIENT_ID` and backend `APPLE_CLIENT_ID`. Register the frontend origin with Google and the exact `VITE_APPLE_REDIRECT_URI` as an Apple return URL. Social sign-in is for existing accounts with a matching verified email; new users must use signup first. Keep real provider credentials in local environment files, not source control.

Authentication screens: `/signup`, `/login`, `/forgot-password`, `/reset-password`, `/change-password`, and `/profile`. A successful sign-in stores a short-lived access token for the current browser session.

Admin screens: `/admin` for sign-in, `/admin/dashboard` for account and project-type totals, `/admin/users` for the searchable, filterable, paginated user table, and `/admin/project-types` for searchable, filterable, paginated project-type management. Admin pages and components live in `src/pages/admin`; admin access is verified by the backend. The site uses the Engineers Marketplace red/blue brand palette.

## Frontend structure

- `src/routes/AppRoutes.jsx` maps browser paths to screen components.
- `src/pages` and `src/components` contain the rendered views.
- `src/auth.js` contains shared API request and session helpers; endpoint URLs are based on `VITE_API_BASE_URL`.

The frontend is a React SPA, so it does not use server-rendered MVC controllers/views. Keep route declarations, rendered views, and shared API/data-access code in their respective areas rather than putting every route in `App.jsx`.

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
