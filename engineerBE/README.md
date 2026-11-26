# Engineer API

## Setup

Configure `.env`:

```env
MONGODB_URI=mongodb://127.0.0.1:27017/engineer
FRONTEND_URL=http://localhost:5173
FRONTEND_ORIGINS=http://localhost:5174
JWT_SECRET=replace-with-a-random-secret-at-least-32-characters-long
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_USER=your-smtp-username
SMTP_PASSWORD=your-smtp-password
SMTP_FROM="Engineers <no-reply@example.com>"
PORT=3000
```

`FRONTEND_URL` is the frontend base URL used to create email verification links. For MongoDB Atlas, use the complete connection URI from **Connect → Drivers**. Start the server with `npm start`; it connects to MongoDB before listening.
`FRONTEND_ORIGINS` is an optional comma-separated allowlist of additional browser origins for CORS. In development, the API allows the local Vite origins on ports 5173–5175. When the frontend calls a remote backend directly, set `FRONTEND_URL` or `FRONTEND_ORIGINS` to the exact frontend origin so the browser's CORS preflight is allowed.

Use a unique, unpredictable `JWT_SECRET` of at least 32 characters and keep all SMTP credentials server-side. SMTP port `465` uses TLS; other configured ports use STARTTLS through Nodemailer.

## Code structure

The backend groups MVC files by domain:

- `src/controllers/user`, `src/models/user`, `src/routes/user`, `src/services/user`, and `src/middleware/user` contain account/authentication code.
- `src/controllers/admin`, `src/models/admin`, `src/routes/admin`, `src/services/admin`, and `src/middleware/admin` contain admin features.
- Shared project flows remain in the corresponding top-level `projectController`, `projectModel`, and `projectRoutes` files.

## Admin setup

Run `npm run seed:admin` once to create `admin@engineersmp.com` (or set `ADMIN_EMAIL` and `ADMIN_NAME` first). The seed uses the same password hashing as normal account login and prints the initial password. MongoDB stores only the password hash. To explicitly reset an existing admin account, run `npm run seed:admin -- --reset-password`; other existing accounts are never modified.

Run `npm run seed:project-types` to insert any missing default project types without overwriting existing admin changes.

- `POST /api/v1/auth/admin/login` signs in admins.
- `GET /api/v1/auth/admin/me` verifies an admin session.
- `GET /api/v1/admin/users?page=1&limit=10&search=&role=all&status=all` supports admin user search, filters, and pagination.
- `GET/POST /api/v1/admin/project-types`, `PATCH/DELETE /api/v1/admin/project-types/:id` manage project types.
- `GET /api/v1/projects/work-types` returns active project types for the project form.

## Signup

`POST /api/v1/auth/signup` creates a user document in MongoDB's `users` collection.Identity for social-login integrations:

```json
{
  "fullName": "Example User",
  "email": "user@example.com",
  "password": "use-a-strong-password",
  "gender": "female",
  "serviceList": ["Inspection"],
  "skillsList": ["Welding"]
}
```

Signup returns `201` with the public user profile and verification expiry. The one-time link is emailed to the user and expires after 24 hours. No login/JWT token is issued before verification.

The frontend verification page submits the link's `token` to `POST /api/v1/auth/verify-email`:

```json
{ "token": "one-time-token-from-the-link" }
```

The API marks the account verified, changes its `status` from `pending` to `active`, and consumes the one-time token. Invalid or expired tokens return `400`.

If delivery fails, `POST /api/v1/auth/resend-verification` accepts `{ "email": "user@example.com" }` and resends a link for a pending account. The response does not disclose whether the address has an account.

## Sign in and account management

- `POST /api/v1/auth/login` accepts `{ "email", "password" }`. Verified, active users receive a short-lived bearer token.
- `POST /api/v1/auth/resend-verification` accepts `{ "email" }` and resends a verification link for pending accounts.
- `POST /api/v1/auth/forgot-password` accepts `{ "email" }` and emails a one-time reset link. It always responds with HTTP `200` and `{ "success": true, "message": "If an account exists for that email, a password reset link has been sent." }` whether or not an account exists, to prevent account enumeration.
- `POST /api/v1/auth/reset-password` accepts `{ "token", "password" }`, consumes the one-time token, and invalidates previous sessions.
- Authenticated requests send `Authorization: Bearer <token>`.
- `GET /api/v1/auth/me` returns the signed-in user's profile; `PATCH /api/v1/auth/me` updates `fullName` and `gender`.
- `POST /api/v1/auth/change-password` accepts `{ "currentPassword", "newPassword" }`; the response includes a replacement token.
- `POST /api/v1/auth/logout` invalidates the current account's existing tokens.

The web screens are `/forgot-password`, `/reset-password`, `/change-password`, and `/profile`.

## Run and test

```sh
npm install
npm start
npm test
```
