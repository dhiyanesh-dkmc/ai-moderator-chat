# Deployment Guide V2: All-in-One on Render

Yes, you can deploy **both** the Frontend and Backend to Render!

## Prerequisites
1.  **GitHub**: You must push this entire project code to a GitHub repository.
2.  **Render Account**: Create an account at [render.com](https://render.com).

---

## Step 1: Deploy Backend (Web Service)
*You need to do this FIRST to get the API URL.*

1.  Go to Render Dashboard -> **New +** -> **Web Service**.
2.  Connect your GitHub repository.
3.  **Use the following settings:**
    *   **Name**: `ai-chat-backend` (or similar)
    *   **Root Directory**: `server` (Important! Tell Render to look in the server folder)
    *   **Runtime**: `Node`
    *   **Build Command**: `npm install`
    *   **Start Command**: `node index.js`
4.  **Environment Variables** (Scroll down to "Environment"):
    *   Key: `GEMINI_API_KEY`
    *   Value: `Your-Google-AI-Key-Here`
5.  Click **Create Web Service**.
6.  **Wait**: Once deployed, copy the URL (e.g., `https://ai-chat-backend.onrender.com`).

---

## Step 2: Deploy Frontend (Static Site)
*Now we deploy the UI and tell it where the backend is.*

1.  Go to Render Dashboard -> **New +** -> **Static Site**.
2.  Connect the **same** GitHub repository.
3.  **Use the following settings:**
    *   **Name**: `ai-chat-frontend`
    *   **Root Directory**: `client` (Important! Tell Render to look in the client folder)
    *   **Build Command**: `npm run build`
    *   **Publish Directory**: `dist`
4.  **Environment Variables**:
    *   Key: `VITE_SERVER_URL`
    *   Value: `https://ai-chat-backend.onrender.com` (The URL you copied in Step 1)
5.  Click **Create Static Site**.

---

## Summary of Services
| Component | Render Service Type | Root Directory | Build Command | Start/Publish |
| :--- | :--- | :--- | :--- | :--- |
| **Backend** | Web Service | `server` | `npm install` | `node index.js` |
| **Frontend** | Static Site | `client` | `npm run build` | `dist` |

### ⚠️ Important Note on Free Tier
Render's free "Web Services" will **spin down** (sleep) after inactivity.
*   **Effect**: The first time you load the chat after a break, it might take 50+ seconds for the socket to connect while the server wakes up.
*   **Fix**: Upgrade to a paid instance ($7/mo) OR just be patient on the first load!
