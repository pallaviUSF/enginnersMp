# Engineer API

## Setup

Configure `.env`:

```env
NODE_ENV=development
HOST=0.0.0.0
MONGODB_URI=mongodb://127.0.0.1:27017/engineer
FRONTEND_URL=http://localhost:5173
FRONTEND_ORIGINS=http://localhost:5174
CORS_DEV_PORTS=5173,5174,5175
CORS_ALLOWED_METHODS=GET, POST, PATCH, DELETE, OPTIONS
CORS_ALLOWED_HEADERS=Content-Type, Authorization
JWT_SECRET=replace-with-a-random-secret-at-least-32-characters-long
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_USER=your-smtp-username
SMTP_PASSWORD=your-smtp-password
SMTP_FROM="Engineers <no-reply@example.com>"
# Required only for private project and insurance document uploads
CLOUDINARY_URL=cloudinary://API_KEY:API_SECRET@CLOUD_NAME
GOOGLE_CLIENT_ID=your-google-oauth-client-id
APPLE_CLIENT_ID=your-apple-service-id
PORT=3000
ADMIN_EMAIL=admin@example.com
ADMIN_NAME=Marketplace Administrator
ADMIN_INITIAL_PASSWORD=replace-with-a-strong-one-time-password
```

`FRONTEND_URL` is the frontend base URL used to create email verification links. For MongoDB Atlas, use the complete connection URI from **Connect → Drivers**. Start the server with `npm start`; it connects to MongoDB before listening.
`FRONTEND_ORIGINS` is an optional comma-separated allowlist of additional browser origins for CORS. In development, the API allows the local Vite origins listed in `CORS_DEV_PORTS` (default: `5173,5174,5175`). Set `CORS_ALLOWED_METHODS` and `CORS_ALLOWED_HEADERS` if the API's allowed CORS methods or request headers need to change. In production, set `FRONTEND_URL` or `FRONTEND_ORIGINS` to the exact frontend origin.

Use a unique, unpredictable `JWT_SECRET` of at least 32 characters and keep all SMTP credentials server-side. SMTP port `465` uses TLS; other configured ports use STARTTLS through Nodemailer.
Profile photos are always stored locally under `uploads/profile-photos/` and served by the backend; set `PROFILE_PHOTO_UPLOAD_DIR` to use a different persistent directory. Local storage must be on a persistent volume in production, since ephemeral deployments can discard uploaded files. `CLOUDINARY_URL` is used only for private project and insurance documents. Profile-photo uploads accept JPEG, PNG, or WebP images up to 5 MB.

## Code structure

The backend follows MVC-style separation by domain:

- `src/controllers/user`, `src/models/user`, `src/routes/user`, `src/services/user`, and `src/middleware/user` contain account/authentication code.
- `src/controllers/admin`, `src/models/admin`, `src/routes/admin`, `src/services/admin`, and `src/middleware/admin` contain admin features.
- `src/routes/index.js` composes the domain route files under `/api/v1`; shared project and engineer flows use their own route, controller, model, and service modules.
- `src/middleware/cors.js` owns CORS policy; `src/middleware/errorHandlers.js` owns not-found and API error handling.
- In the React frontend, `src/routes/AppRoutes.jsx` owns URL-to-page mapping. Existing components under `src/pages` and `src/components` are the views; `src/auth.js` provides shared API/auth client functions. Keep frontend build-time settings in `VITE_*` variables.

Keep deployment-specific values (origins, ports, credentials, API URLs, upload paths) in environment configuration, not source. `.env.example` files document the supported keys; copy them to `.env` locally or configure the same keys in the hosting provider's environment settings. Do not commit `.env` files or put backend secrets in frontend `VITE_*` variables. Values compiled into the frontend are public.

## Admin setup

Run `npm run seed:admin` once to create the account configured by `ADMIN_EMAIL` and `ADMIN_NAME` (defaults are `admin@engineersmp.com` and `Marketplace Administrator`). Set `ADMIN_INITIAL_PASSWORD` to choose the initial password; otherwise, the script generates a random one and prints it once. Save that password securely and change it after the first login. The seed uses password hashing and MongoDB stores only the hash. To explicitly reset an existing admin account, run `npm run seed:admin -- --reset-password`; the reset uses `ADMIN_INITIAL_PASSWORD` or generates and prints a new random password. The seed refuses to modify non-admin accounts.

Run `npm run seed:project-types` to insert any missing default project types without overwriting existing admin changes.
Run `npm run seed:project-faqs` to add missing project-form and payment-protection FAQs without overwriting existing admin changes. Existing FAQs without a page key are assigned to `post-project`.
Run `npm run seed:project-templates` to insert the default project templates without overwriting existing admin changes.
Run `npm run seed:defaults` to run the project-types, FAQs, and templates seeders in sequence. This does not seed or reset the admin account.

### Running seeders on a server

1. Deploy/install the backend dependencies and configure its production environment variables, especially `MONGODB_URI`, `JWT_SECRET`, SMTP settings, `FRONTEND_URL`, and `FRONTEND_ORIGINS`. For the initial admin, set `ADMIN_EMAIL`, `ADMIN_NAME`, and preferably `ADMIN_INITIAL_PASSWORD`.
2. From the backend application directory (the directory containing this `package.json`), run `npm run seed:defaults`. Run `npm run seed:admin` separately when you intend to create the first admin.
3. If using a hosting dashboard, use its one-off command/job/console feature with those commands. If the host has no persistent filesystem, configure environment variables in its dashboard rather than relying on a deployed `.env` file.
4. Confirm each command exits successfully and prints its completion message. The project defaults seeders add missing records without overwriting existing admin-managed records; they are safe to rerun. Run the admin seed only when needed; use `-- --reset-password` only for an intentional reset.
5. Start/restart the API with `npm start` after configuration. Keep seed commands out of automatic app startup and deployment hooks unless deliberately scheduling a one-time migration.

Seed commands need the same MongoDB network access and credentials as the API. Run them from the deployed backend release/revision so its seeder code matches the application. Treat any generated admin password printed in job logs as a secret and remove/restrict those logs according to your hosting provider's policy.

- `POST /api/v1/auth/admin/login` signs in admins.
- `GET /api/v1/auth/admin/me` verifies an admin session.
- `PATCH /api/v1/auth/me` updates the signed-in user's profile; admin profiles can use the same endpoint for their own account.
- `POST /api/v1/auth/me/profile-picture` validates and uploads a profile photo for the signed-in account.
- `GET /api/v1/admin/users?page=1&limit=10&search=&role=all&status=all` supports admin user search, filters, and pagination.
- `GET/POST /api/v1/admin/project-types`, `PATCH/DELETE /api/v1/admin/project-types/:id` manage project types.
- `GET/POST /api/v1/admin/project-faqs`, `PATCH/DELETE /api/v1/admin/project-faqs/:id` manage page-specific FAQs; set the `page` key (for example, `payment-protection`); all routes require an admin session.
- `GET/POST /api/v1/admin/project-templates`, `PATCH/DELETE /api/v1/admin/project-templates/:id` manage project templates; all routes require an admin session.
- `GET /api/v1/projects/work-types` returns active project types for the project form.
- `GET /api/v1/projects/faqs?page=post-project` returns published project-form FAQs; use `page=payment-protection` for that page's FAQs. The public route requires no authentication.
- `GET /api/v1/projects/templates` returns active project templates without authentication.
- Engineer accounts can edit professional profile details through `PATCH /api/v1/auth/me`; profile fields are validated server-side, and setting `submitEngineerProfile: true` additionally checks the required public-profile details before saving a review request. Active administrators receive an email with a review link when a profile is submitted; if no active admin account is found, `ADMIN_EMAIL` is used as the recipient. Engineers receive an email after approval or rejection. These notices use the configured SMTP settings and `FRONTEND_URL`.
- Admins review submissions at `GET /api/v1/admin/engineer-profiles/pending` and approve or reject them through `PATCH /api/v1/admin/engineer-profiles/:uid/review`. Verification badges are administrator-controlled; account contact details and street addresses are never returned by the public profile API. Approved profiles are available at `GET /api/v1/engineers/:slug`.
- Guests can search and page through approved profiles using `GET /api/v1/engineers?search=&page=1&limit=24`; the web directory is available at `/find-engineers`.
- Engineer profiles collect a private date of birth for age eligibility and can include degree, institution, field of study, grade, attendance years, and additional education details. Education appears publicly only after admin approval; date of birth is not included in public profile responses.

## Signup

`POST /api/v1/auth/signup` creates a pending user document in MongoDB's `users` collection. The signup form presents three account choices: `client`, `engineer`, and `firm`. Clients receive the internal `contractor` project-owner role, while engineers and firms receive the `vendor` role. The legacy `contractor` account type remains accepted for compatibility. Engineer and firm signups require a discipline family; firm signups also require a company name (up to 100 characters, without numbers). Signups require first and last names (up to 50 characters each, without numbers), country, gender, date of birth, and a password of at least 8 characters containing uppercase and lowercase letters, a number, and a special character. Passwords cannot contain either name.

```json
{
  "accountType": "engineer",
  "role": "vendor",
  "firstName": "Example",
  "lastName": "User",
  "email": "user@example.com",
  "password": "Strong!Pass42",
  "country": "India",
  "gender": "other",
  "dateOfBirth": "1990-01-01",
  "disciplineFamily": "Built Environment, Civil & Infrastructure",
  "marketingOptIn": false
}
```

Signup returns `201` with the public user profile and verification expiry. A role-specific verification email is sent, and its one-time link expires after 24 hours. The account stays pending and no login/JWT token is issued until the email is verified; successful verification changes the account status to active. Date of birth is stored privately and is not included in the public profile.

The frontend verification page submits the link's `token` to `POST /api/v1/auth/verify-email`:

```json
{ "token": "one-time-token-from-the-link" }
```

The API marks the account verified, changes its `status` from `pending` to `active`, and consumes the one-time token. Invalid or expired tokens return `400`.

If delivery fails, `POST /api/v1/auth/resend-verification` accepts `{ "email": "user@example.com" }` and resends a link for a pending account. The response does not disclose whether the address has an account.

## Project marketplace and proposals

Published project browsing and details are public at `GET /api/v1/projects/open` and `GET /api/v1/projects/open/:id`. Client accounts (internal `contractor` role) manage their own projects and review proposals; engineers and firms (internal `vendor` role) submit proposals but cannot manage owner projects.

Project create/update accepts an optional `insuranceTypes` array (`personal`, `professional`). Each selected type requires a policy name, policy number, cover amount, and certificate upload; professional insurance also requires a validity date. Uploads use multipart fields `personalInsuranceDocument` and `professionalInsuranceDocument` (PDF, JPEG, PNG, or WebP, up to 10 MB each). Public project responses expose only the selected types; `GET /api/v1/projects/open?insuranceType=personal` or `?insuranceType=professional` filters by type. Policy details and documents are available only in owner/admin project details.

The project intake flow stores multi-select disciplines, asset/industry details, jurisdiction and standards, input formats, deliverables, commercial budget bounds, visibility/IP preferences, and timeline fields. Optional input files are uploaded using the multipart `inputDocuments` field (up to 10 files, 10 MB each). Supported types include PDF and Word documents, common CAD/3D formats (DWG, DXF, STEP, IGES, SolidWorks, Revit, IFC, STL), KeyShot, PCB and simulation files, Adobe Illustrator/Photoshop, spreadsheets, images (including PNG/GIF), text files, and ZIP packages. Insurance certificate uploads remain limited to PDF, JPEG, PNG, and WebP. Owners can remove input files with `inputDocumentRemovals`; public project APIs do not expose uploaded document metadata. Only public and NDA-gated projects (plus legacy projects without a visibility value) appear in public browsing; NDA-gated details withhold source inputs.

Vendors submit one active proposal per published project:

- `POST /api/v1/projects/:id/proposals` accepts `coverLetter` (20–5000 characters), plus optional `proposedBudget` and `deliveryTimeline`.
- `GET /api/v1/projects/proposals/mine` returns the signed-in vendor's proposals and linked project summaries.
- `PATCH /api/v1/projects/proposals/:proposalId/withdraw` withdraws a submitted or shortlisted proposal. A withdrawn proposal can be resubmitted.

Client accounts (internal `contractor` role) manage their own projects and review submissions. Legacy contractor accounts retain the same permissions. Engineer and firm accounts (internal `vendor` role) submit proposals but cannot manage owner projects.

- `GET /api/v1/projects/:id/proposals` lists proposals and vendor public profile details.
- `PATCH /api/v1/projects/proposals/:proposalId/status` accepts `shortlisted`, `accepted`, or `rejected`.

The vendor web workspace is available at `/vendor/dashboard` and `/vendor/proposals`. Project owners can review submissions from the project list in `/dashboard`.

## Sign in and account management

- `POST /api/v1/auth/login` accepts `{ "email", "password" }`. Verified, active users receive a short-lived bearer token.
- Newly registered accounts remain pending until email verification; sign-in is unavailable before the email is verified.
- `POST /api/v1/auth/resend-verification` accepts `{ "email" }` and resends a verification link for unverified accounts.
- `POST /api/v1/auth/forgot-password` accepts `{ "email" }` and emails a one-time reset link. It always responds with HTTP `200` and `{ "success": true, "message": "If an account exists for that email, a password reset link has been sent." }` whether or not an account exists, to prevent account enumeration.
- `POST /api/v1/auth/reset-password` accepts `{ "token", "password" }`, consumes the one-time token, and invalidates previous sessions.
- Authenticated requests send `Authorization: Bearer <token>`.
- `GET /api/v1/auth/me` returns the signed-in user's profile; `PATCH /api/v1/auth/me` updates `fullName` and `gender`.
- `POST /api/v1/auth/change-password` accepts `{ "currentPassword", "newPassword" }`; the response includes a replacement token.
- `POST /api/v1/auth/logout` invalidates the current account's existing tokens.
- `POST /api/v1/auth/social-login` accepts `{ "provider": "google" | "apple", "idToken": "...", "nonce": "..." }`. The backend verifies the provider signature, issuer, audience, nonce, and verified email before issuing a session. Social sign-in only links to an existing account with the same verified email; new users must complete signup first so role, age, and profile validation are not bypassed.

The web screens are `/forgot-password`, `/reset-password`, `/change-password`, and `/profile`.

Social sign-in requires OAuth client IDs on both frontend and backend. Keep the Google and Apple client IDs consistent across the corresponding variables. Add each frontend origin to Google's authorized JavaScript origins; configure the Apple Service ID's domains and return URL to match the frontend redirect URI. Never commit production credentials or provider secrets.

## Run and test

```sh
npm install
npm start
npm test
```
