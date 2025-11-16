![Banner](./banner.png)

# Self Forms – Off-chain Identity-Verified Form Builder

Self Forms is a minimal full‑stack starter for building forms that must be filled only by real, verified humans using the [Self](https://self.xyz) app.

- `/` – a form builder UI (Next.js) where you create forms and inspect responses.
- `/forms/[slug]` – public form URLs that:
  - Render form fields defined in the builder.
  - Require a Self QR verification before submission.
  - Store both answers and Self verification metadata in SQLite.
- `/api/verify` – Express endpoint that uses `@selfxyz/core` to verify proofs.

The goal is to give you a clean, opinionated starting point for **off‑chain identity‑verified forms** without bringing a heavy stack.

---

## Features

- **Form builder UI (Next.js 16, App Router)**
  - Create multiple forms with:
    - Title, slug, description.
    - Fields: short text, long text, number.
    - Required/optional flags.
  - Left sidebar with:
    - Tabs: _Form builder_, _Live preview_, _Responses_.
    - List of saved forms and quick navigation.
  - Fully responsive:
    - Desktop: fixed sidebar + content.
    - Mobile: top bar + slide‑in sidebar drawer.

- **Public, Self-verified form pages**
  - Each form is publicly reachable at `/forms/:slug`.
  - Before showing fields, the page:
    - Initializes a `SelfApp` via `SelfAppBuilder`.
    - Renders a `SelfQRcodeWrapper` QR for the Self app.
    - Calls the backend `/api/verify` endpoint.
    - Reads the last verification result from `/debug/last-result`.
  - Only after successful verification do users see the form fields.
  - On submit, the backend stores:
    - `answers` keyed by `field.id`.
    - `selfVerification` metadata (attestation ID, user identifier, etc.).

- **Backend (Express + SQLite + Self verifier)**
  - `server/index.mjs`:
    - Express server with JSON body parsing and CORS.
    - Self verifier:
      - `POST /api/verify` uses `SelfBackendVerifier` from `@selfxyz/core`.
      - `GET /debug/last-result` returns the last `VerificationResult`.
    - Forms API:
      - `GET /api/forms` – list forms.
      - `POST /api/forms` – create a new form.
      - `GET /api/forms/:slug` – fetch form definition.
      - `GET /api/forms/:slug/responses` – list responses for a form.
      - `POST /api/forms/:slug/responses` – submit a response with Self verification.
  - `server/db/index.mjs`:
    - Uses `better-sqlite3` to persist:
      - `forms` – form metadata + JSON config.
      - `form_responses` – answers + Self verification metadata.
  - Modular design under `server/modules/forms/`:
    - `form.repository.mjs` – raw SQL queries for forms/responses.
    - `form.service.mjs` – validation and orchestration.
    - `form.controller.mjs` – Express handlers.
    - `form.routes.mjs` – router mounted at `/api/forms`.

- **Styling + DX**
  - Tailwind CSS v4 for utility styling.
  - Shadcn‑style tokens driven by a custom theme in `globals.css`.
  - Shared Prettier config (`prettier.config.cjs`) and `format` scripts:
    - `cd client && npm run format`
    - `cd server && npm run format`

---

## Project Structure

- `client/` – Next.js 16 frontend
  - `src/app/page.tsx` – builder UI (home).
  - `src/app/forms/[slug]/page.tsx` – public form page with Self verification.
  - `src/app/globals.css` – Tailwind + theme tokens.
  - `src/components/ui/` – light shadcn‑style primitives (`Button`, `Card`, etc.).
  - `src/lib/api.ts` – base API URL helper.
  - `src/types/self.ts` – minimal typings for Self verification data.
- `server/` – Express backend
  - `index.mjs` – entrypoint + Self verifier + form routes.
  - `db/index.mjs` – SQLite setup + migrations.
  - `modules/forms/` – repository/service/controller/routes for forms.
- `prettier.config.cjs` – Prettier config shared by both apps.

---

## Prerequisites

- Node.js **18+** (Node 20+ recommended).
- npm (ships with Node).
- A Self account and access to the **Self app (staging)**.

If you want to use **mock passports** instead of real documents, follow the Self documentation for enabling mock passports in the Self app.

---

## Installation

Clone the repo and then install dependencies in both projects:

```bash
cd server
npm install

cd ../client
npm install
```

If you see native module errors for `better-sqlite3` after switching Node versions, rebuild it:

```bash
cd server
npm rebuild better-sqlite3
```

---

## Environment Configuration

### Backend (`server/.env`)

Create `server/.env`:

```env
PORT=3001
SELF_SCOPE=demo1-scope
SELF_ENDPOINT=https://your-ngrok-id.ngrok-free.app/api/verify
```

- `PORT` – local port for Express.
- `SELF_SCOPE` – scope string used by the Self verifier; must match the frontend.
- `SELF_ENDPOINT` – public URL for `/api/verify` (often an ngrok URL pointing to your local backend).

### Frontend (`client/.env.local`)

Create `client/.env.local`:

```env
NEXT_PUBLIC_SELF_APP_NAME=Self Forms Demo
NEXT_PUBLIC_SELF_SCOPE=demo1-scope
NEXT_PUBLIC_SELF_ENDPOINT=https://your-ngrok-id.ngrok-free.app/api/verify
NEXT_PUBLIC_SELF_DEBUG_ENDPOINT=http://localhost:3001/debug/last-result
NEXT_PUBLIC_API_BASE_URL=http://localhost:3001
```

- `NEXT_PUBLIC_SELF_SCOPE` must equal `SELF_SCOPE`.
- `NEXT_PUBLIC_SELF_ENDPOINT` must equal `SELF_ENDPOINT`.
- `NEXT_PUBLIC_SELF_DEBUG_ENDPOINT` must point to the backend’s `/debug/last-result`.
- `NEXT_PUBLIC_API_BASE_URL` is used by the builder to call `/api/forms`.

---

## Running the Stack

1. **Start the backend**

   ```bash
   cd server
   npm run dev
   ```

   - Listens on `http://localhost:3001`.
   - Key endpoints:
     - `POST /api/verify`
       - Validates proofs from the Self app.
       - Uses `SelfBackendVerifier` with your configured scope and endpoint.
     - `GET /debug/last-result`
       - Returns the last `VerificationResult` object for debugging.
     - `GET /api/forms`
       - Lists all forms.
     - `POST /api/forms`
       - Creates a new form.
     - `GET /api/forms/:slug`
       - Fetches a form definition by slug.
     - `GET /api/forms/:slug/responses`
       - Lists responses for a form.
     - `POST /api/forms/:slug/responses`
       - Accepts form answers + Self verification payload.

2. **Expose the backend to Self (optional, for real device testing)**

   ```bash
   ngrok http 3001
   ```

   - Use the ngrok URL (e.g. `https://xxxx.ngrok-free.app/api/verify`) in both:
     - `SELF_ENDPOINT` (backend)
     - `NEXT_PUBLIC_SELF_ENDPOINT` (frontend)

3. **Start the frontend**

   ```bash
   cd client
   npm run dev
   ```

   - Visit `http://localhost:3000` in your browser.

---

## Using the Form Builder (Frontend)

1. Open `http://localhost:3000`.
2. In the **Form builder** tab:
   - Enter a title (e.g. “Customer feedback”).
   - A slug is auto‑generated; you can override it.
   - Optionally add a description.
   - Add fields:
     - Choose **Type**: Short text, Long text, Number.
     - Mark fields as **Required** where appropriate.
   - Click **Save form**.
3. In the **Live preview** tab:
   - See how the form will look using the current theme.
4. In the **Responses** tab:
   - Select a form in the sidebar to inspect responses.
   - For each response, you see:
     - Submission timestamp.
     - Self‑verified user identifier.
     - Answers rendered in a grid.

Form links look like:

```text
/forms/<slug>
e.g. http://localhost:3000/forms/customer-feedback
```

You can copy those and share them with real users.

---

## Public Form Flow (Self Integration)

Each public form at `/forms/:slug` follows this flow:

1. **Load form definition**
   - Calls `GET ${API_BASE_URL}/api/forms/:slug` to fetch the form config.

2. **Self verification gate**
   - Constructs a `SelfApp` instance via:

     ```ts
     const app = new SelfAppBuilder({
       version: 2,
       appName: NEXT_PUBLIC_SELF_APP_NAME,
       scope: NEXT_PUBLIC_SELF_SCOPE,
       endpoint: NEXT_PUBLIC_SELF_ENDPOINT,
       logoBase64: "https://i.postimg.cc/mrmVf9hm/self.png",
       userId: ethers.ZeroAddress,
       endpointType: "staging_https",
       userIdType: "hex",
       userDefinedData: `form:${slug}`,
       disclosures: {
         minimumAge: 18,
         excludedCountries: [],
         ofac: true,
         nationality: false,
         gender: false,
       },
     }).build();
     ```

   - Renders `<SelfQRcodeWrapper selfApp={app} type="websocket" />`.
   - On success:
     - The backend verifies the proof on `/api/verify`.
     - The public page calls `/debug/last-result`.
     - The `VerificationResult` is stored in state and the form unlocks.

3. **Submitting the form**
   - When the user submits:
     - Answers are collected keyed by each `field.id`.
     - `selfVerification` payload is constructed from the `VerificationResult.userData` and `attestationId`.
     - `POST /api/forms/:slug/responses` is called with:

       ```json
       {
         "answers": { "<fieldId>": "value" },
         "selfVerification": {
           "attestationId": 1,
           "userIdentifier": "0x...",
           "userDefinedData": "form:<slug>"
         }
       }
       ```

   - The backend enforces that `selfVerification.userIdentifier` is present; otherwise it rejects the submission.

---

## Working with Self

- Install the **Self app (staging)** on your phone.
- Configure **mock passports** (if you don’t want to use real documents) following Self’s docs.
- Make sure the **scope** and **endpoint** values are consistent:
  - Backend: `SELF_SCOPE`, `SELF_ENDPOINT`.
  - Frontend: `NEXT_PUBLIC_SELF_SCOPE`, `NEXT_PUBLIC_SELF_ENDPOINT`.
- When testing:
  - Run the backend locally on `http://localhost:3001`.
  - Expose it with `ngrok` if you want to scan the QR from a device outside your network.

---

## Code Quality – Prettier & Linting

This repo is wired with Prettier and ESLint on both frontend and backend.

- **Shared config**: `prettier.config.cjs`.

- **Frontend (`client/`)**
  - Format:

    ```bash
    cd client
    npm run format
    ```

  - Lint:

    ```bash
    npm run lint
    ```

- **Backend (`server/`)**
  - Format:

    ```bash
    cd server
    npm run format
    ```

You can hook these into `pre-commit` if you’d like, but nothing is enforced by default.

---

## Extending This Starter

Here are some natural next steps:

- Add authentication so only admins can access the builder.
- Add form editing (update/delete), not just creation.
- Add richer field types (selects, dates, file uploads).
- Tighten the verifier logic to correlate each response with a specific Self session ID instead of just the last result.
- Deploy:
  - Frontend on Vercel or similar.
  - Backend on a small Node server (Railway, Fly.io, etc.) with a persisted SQLite or Postgres instance.

This starter is intentionally small and approachable, so you can tailor the UX and security model to your needs while keeping Self integration as the backbone for human verification.***
