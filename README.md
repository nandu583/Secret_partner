# Secret Crush ❤️

## Structure
    server/index.js   Express API, MongoDB model, admin login
    src/main.jsx      Pages: home, submit, private secret, about, privacy
    src/Admin.jsx     Admin login and dashboard
    src/styles.css    Theme and animations
    index.html, vite.config.js, package.json, .env.example

## Run on your computer
1. Install Node.js (LTS) from nodejs.org.
2. In MongoDB Atlas, create a free cluster and a database user. Under Network Access add your IP.
   Copy the connection string (Connect > Drivers).
3. Copy `.env.example` to `.env` and fill in every value.
4. `npm install`, then `npm run build`, then `npm start`.
5. Open http://localhost:5000 (admin: http://localhost:5000/admin).

For development, run `npm run server` and `npm run dev` in two terminals.

## Deploy on Render
1. Push this folder to GitHub. Do not upload `.env`.
2. Render > New > Web Service > pick the repository.
3. Build command: `npm install && npm run build`. Start command: `npm start`.
4. Add MONGODB_URI, ADMIN_USER, ADMIN_PASSWORD and JWT_SECRET under Environment.
5. In Atlas Network Access, allow Render's outbound IP ranges
   (or 0.0.0.0/0, with a strong database password).
6. Open the https address Render gives you.
