# Yuusuf AI — Gemini-powered web app

This project keeps the Gemini API key on the server. The browser calls `/api/chat`; it never receives the key.

## Requirements
- Node.js 22 or newer
- A Gemini API key from Google AI Studio

## Run locally
1. Extract the ZIP.
2. Install Node.js 22+ on your computer or hosting service.
3. Copy `.env.example` to `.env`.
4. Open `.env` and replace the sample value with your own Gemini API key.
5. In this folder, run:

   ```bash
   npm install
   npm start
   ```

6. Open `http://localhost:3000`.

## Deploy
Deploy this folder as a Node.js web service on a host that supports Node 22. Set the start command to `npm start` and add these environment variables in the host dashboard:

- `GEMINI_API_KEY` = your secret key
- `GEMINI_MODEL` = `gemini-3-flash-preview` (or a model enabled for your key)

Do not put the API key in `index.html`, client-side JavaScript, screenshots, or a public Git repository. If the key has ever been shared publicly, revoke it and create a new one.

## Included
- Responsive chat interface based on the supplied preview
- Real Gemini text responses with conversation context
- Browser-local chat history
- Server-side key storage, basic request size validation and rate limiting
- Health endpoint: `/api/health`

Note: Chat history is saved in the current browser only. This starter does not include user accounts or cloud database sync.
