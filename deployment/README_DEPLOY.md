# Deployment Guide

This folder contains everything you need to deploy the AI Moderator Chat.

## 1. Frontend (Cloudflare Pages)
**Path:** `deployment/client_static_build`

1.  Go to [Cloudflare Dashboard](https://dash.cloudflare.com) -> **Pages**.
2.  Click **Create a project** -> **Direct Upload**.
3.  Upload the **`client_static_build`** folder.
4.  **Important**: After deployment, go to **Settings -> Environment Variables** in Cloudflare.
    *   Add `VITE_SERVER_URL` = `https://your-backend-url.com` (See step 2).
    *   *Note: Since this is a static upload, you might need to rebuild with the ENV var if Cloudflare doesn't inject it at runtime for static sites. Actually for Vite static builds, the ENV var must be present at BUILD time. Since we already built it, it's set to default. Ideally, you should connect Cloudflare Pages to your GitHub repo and let it build with `npm run build` and the ENV var set in Cloudflare.*

    **Recommended (GitHub Method):**
    *   Push this code to GitHub.
    *   Connect Cloudflare Pages to the repo.
    *   Set build command: `npm run build`.
    *   Set output dir: `dist`.
    *   Set Environment Variable `VITE_SERVER_URL` to your backend address.

## 2. Backend (Render / Railway / Heroku)
**Path:** `deployment/backend_code`

Cloudflare Workers **cannot** run this backend directly because it uses SQLite and Socket.io with Node.js. You need a Node.js host.

**Deploy to Render (Free Tier):**
1.  Push `backend_code` to a GitHub repo (or subdirectory).
2.  Create a **Web Service** on Render.
3.  Runtime: **Node**
4.  Build Command: `npm install`
5.  Start Command: `node index.js`
6.  **Environment Variables**:
    *   `GEMINI_API_KEY`: Your key.

## 3. Connecting Them
Once the Backend is live (e.g., `https://my-chat-app.onrender.com`), you need to:
1.  Re-build the Frontend with `VITE_SERVER_URL=https://my-chat-app.onrender.com`.
2.  Re-deploy the Frontend.
