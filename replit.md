# Running on Replit

The app uses Node.js 20 or newer. Install dependencies with `npm ci`, then start the Replit web workflow with `PORT=5000 npm start`.

Open `/tv` in the preview to use the TV host screen. The server also serves the phone player and WebSocket connections from the same origin. A Replit HTTPS preview replaces the local HTTPS listener, which is disabled when `PORT` is set.
