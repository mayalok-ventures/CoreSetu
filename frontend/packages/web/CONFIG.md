# What you need to set for Login, Sign up & Google OAuth

Use this checklist so login, sign up, and “Continue with Google” work on **coresetu.com**.

---

## 1. Cloudflare Pages (frontend)

**Where:** Cloudflare Dashboard → your project (CoreSetu) → **Settings** → **Environment variables**.

Add these for **Production** (and Preview if you use it):

| Variable | Value | Used in code |
|----------|--------|----------------|
| `NEXT_PUBLIC_API_URL` | Your backend URL, e.g. `http://13.235.63.87:4000` | `api-client.ts` – all API calls and Google token exchange |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | Your Google OAuth Client ID (from Google Cloud Console) | `auth/google.tsx` – Google sign-in popup/redirect |

**Important:** After changing env vars, trigger a **new deployment**. These are read at **build time**.

---

## 2. Google Cloud Console (OAuth)

**Where:** [Google Cloud Console](https://console.cloud.google.com/) → APIs & Services → Credentials → your OAuth 2.0 Client ID (Web application).

### Authorised JavaScript origins

Add exactly these (no trailing slash):

- `https://coresetu.com`
- `https://coresetu.pages.dev`
- `http://localhost:3000` (for local dev)

### Authorised redirect URIs

Add exactly these:

- `https://coresetu.com/auth/callback`
- `https://coresetu.pages.dev/auth/callback`
- `http://localhost:3000/auth/callback` (for local dev)

**Do not** add backend URLs or IPs here. The callback is always your **frontend** URL (`/auth/callback`).

---

## 3. Backend (ECS / Docker env)

**Where:** Your ECS task definition or deploy script (e.g. `deploy/aws/task-definition.json` or `deploy.ps1`). Set these **environment** values for the API container:

| Variable | Value | Used in code |
|----------|--------|----------------|
| `CORS_ORIGINS` | Comma-separated origins, e.g. `https://coresetu.com,https://coresetu.pages.dev,http://localhost:3000` | `main.ts` – allowed CORS origins |
| `GOOGLE_CLIENT_ID` | Same Client ID as in Google Console | `auth.service.ts` – exchange code for token; `google.strategy.ts` – legacy server-side flow |
| `GOOGLE_CLIENT_SECRET` | Your Google OAuth Client Secret | `auth.service.ts` – exchange code for token |
| `FRONTEND_URL` | `https://coresetu.com` | `auth.controller.ts` – redirect after legacy Google callback (optional if you only use popup flow) |

**Note:** For the **popup** Google flow (recommended), the backend only needs `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` for `POST /auth/google/token`. `GOOGLE_CALLBACK_URL` and `FRONTEND_URL` are for the old redirect-based flow.

---

## 4. Local development

In `frontend/packages/web` create `.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:4000
NEXT_PUBLIC_GOOGLE_CLIENT_ID=your-google-client-id
```

Backend: in `backend/django-api` use `.env` with `DB_HOST`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `JWT_SECRET`, `CORS_ORIGINS`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` as needed.

---

## Quick checklist

- [ ] Cloudflare: `NEXT_PUBLIC_API_URL` = backend URL
- [ ] Cloudflare: `NEXT_PUBLIC_GOOGLE_CLIENT_ID` = Google Client ID
- [ ] Cloudflare: Redeploy after changing env
- [ ] Google Console: Authorised JavaScript origins include `https://coresetu.com` (and others above)
- [ ] Google Console: Authorised redirect URIs include `https://coresetu.com/auth/callback` (and others above)
- [ ] Backend env: `CORS_ORIGINS` includes `https://coresetu.com`
- [ ] Backend env: `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` set
