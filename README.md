# TraceBack: Lost and Found, RNS Institute of Technology

## Put it online (no SQL, no keys to copy)
1. **GitHub:** upload everything inside this folder to your repository (Add file > Upload files > Commit changes).
2. **Vercel:** sign in with GitHub > Add New > Project > Import your repository > **Deploy**.
3. **Database:** in your Vercel project open **Storage** > create/add **Upstash** (Redis) > Free plan >
   **Connect** it to this project.
4. **Redeploy:** Deployments > the latest one > ⋯ > Redeploy. Then press **Visit**.

Optional admin page: Settings > Environment Variables > add `ADMIN_PASSWORD` (10+ characters), then Redeploy.

## Viva notes
**Stack:** React (Vite) + React Router for the interface; Vercel Serverless Functions (Node.js) as the backend;
Upstash Redis (key-value database) for data; hosted on Vercel.

| File | What it does |
|---|---|
| `src/App.jsx` | Header, routes, dark theme |
| `src/pages/Home.jsx` | Search and filters |
| `src/pages/Report.jsx` | Report form |
| `src/pages/Item.jsx` | Item details, claim request, matches |
| `src/pages/Manage.jsx` | PIN, approve claims, edit, delete |
| `src/utils.js` | Matching logic |
| `src/api.js` | Calls the backend, shrinks photos |
| `api/rpc.js` | Backend: checks input, saves and reads data |
| `api/photo.js` | Serves item photos |
| `lib/db.js` | Database connection |

**Likely questions**
- *How is data protected without login?* The browser never touches the database. The backend returns no phone
  numbers or USNs to the public.
- *How is the PIN stored?* Hashed with scrypt and a random salt. After 5 wrong tries there is a 15 minute wait.
- *How does matching work?* Lost is compared with found: same category (3 points), each shared word (2), shared
  place word (1). 4 or more is shown. Items found before the loss date are ignored.
- *Limitations?* USN and phone are not verified, "My activity" is per browser, a forgotten PIN cannot be recovered.
- *Future scope?* College login, OTP, notifications, image matching.
