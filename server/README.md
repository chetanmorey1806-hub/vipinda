# Gallery API — GoDaddy cPanel setup

Node.js + Express + MySQL. Serves the admin login, photo/video uploads and the gallery list at
`https://vipin.globalmediastar.com/api`. Uploaded files are stored in `server/uploads/` on the server.

## 1. MySQL database

cPanel → **MySQL Databases**

1. **Create New Database**, e.g. `vipin` → cPanel names it `<prefix>_vipin`.
2. **Add New User**, e.g. `vipin`, with a generated password → `<prefix>_vipin`.
3. **Add User To Database** → select both → tick **ALL PRIVILEGES** → Make Changes.

The table is created automatically when the app starts. To create it by hand instead:
phpMyAdmin → select the database → **SQL** → paste `setup.sql` → Go.

## 2. Upload the app files

cPanel → **File Manager** → home folder (the one *above* `public_html`) → create folder `vipin-api`.
Upload into it: `app.js`, `package.json`, `package-lock.json`.
Do **not** upload `node_modules` or `.env`.

Keep the app outside `public_html` so its code and `uploads/` folder are never served directly.

## 3. Create the Node.js app

cPanel → **Setup Node.js App** → **Create Application**

| Field | Value |
| --- | --- |
| Node.js version | newest offered (18 or higher) |
| Application mode | Production |
| Application root | `vipin-api` |
| Application URL | `vipin.globalmediastar.com` / `api` |
| Application startup file | `app.js` |

**Environment variables** (Add Variable for each — see `.env.example`):

| Name | Value |
| --- | --- |
| `ADMIN_USER` | login username for `/#admin`, e.g. `vipin` |
| `ADMIN_PASSWORD` | a long password |
| `TOKEN_SECRET` | random 64 characters — `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `DB_HOST` | `localhost` |
| `DB_USER` | `<prefix>_vipin` |
| `DB_PASSWORD` | the MySQL user's password |
| `DB_NAME` | `<prefix>_vipin` |

Click **Create**, then **Run NPM Install**, then **Restart**.

## 4. Check

Open `https://vipin.globalmediastar.com/api/health` → should show `{"ok":true,"db":true,"configured":true,...}`.

- `db: false` → wrong DB name/user/password, or user not added to the database.
- `configured: false` → an environment variable is missing.
- Page not found → the app is stopped, or the Application URL is wrong.

Then open `https://vipin.globalmediastar.com/#admin` and log in.

## Notes

- **Do not delete `.htaccess`** in `public_html/vipin.globalmediastar.com/` when re-uploading the
  website — cPanel puts the lines that route `/api` to this app there.
- After changing an environment variable, press **Restart**.
- Changing `ADMIN_PASSWORD` or `TOKEN_SECRET` logs everyone out.
- Backups: cPanel → Backups, or download `vipin-api/uploads/` from File Manager now and then.
- Limits: photos 10 MB (`MAX_IMAGE_MB`), videos 100 MB (`MAX_VIDEO_MB`). Very large uploads may also
  be cut off by the hosting — use YouTube links for long videos.
