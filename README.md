# RoleReady

**RoleReady** is a Multi-Agent Technical Interview Preparation Platform built with the MERN stack (MongoDB Atlas, Express, React, Vite, Tailwind CSS, Node.js), LangGraph.js, and the Gemini API (`@langchain/google-genai`).

## Project Structure

```text
RoleReady/
├── backend/    # Express API, Mongoose models, and LangGraph.js multi-agent pipeline
└── frontend/   # React + Vite + Tailwind CSS client
```

## Setup

1. Copy `backend/.env.example` to `backend/.env` and configure `MONGO_URI`, `GEMINI_API_KEY`, and `TAVILY_API_KEY`.
2. Install dependencies in `backend/` and `frontend/`.
3. Start the backend (`npm run dev` in `backend/`) and frontend (`npm run dev` in `frontend/`).
