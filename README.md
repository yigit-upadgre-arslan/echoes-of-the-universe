<div align="center">

# Echoes of the Universe

**Acoustic Vector Space & Style Prompt Synthesis Engine**

Convert audio tracks into high-dimensional vector embeddings, search your sound library by acoustic similarity, and synthesize production-ready music prompts.

[![Python](https://img.shields.io/badge/Python-3.10+-3776AB?logo=python&logoColor=white)](https://python.org)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![React](https://img.shields.io/badge/React-18.3-61DAFB?logo=react&logoColor=black)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite-5.4-646CFF?logo=vite&logoColor=white)](https://vitejs.dev)
[![Gemini](https://img.shields.io/badge/Gemini-Embedding_2_%2B_2.5_Flash--Lite-4285F4?logo=google&logoColor=white)](https://ai.google.dev)
[![ChromaDB](https://img.shields.io/badge/ChromaDB-1.5+-FF6F00)](https://www.trychroma.com)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

</div>

---

## Overview

**Echoes of the Universe** bridges the gap between *hearing* a sound and *describing* it for AI music workflows (Suno, Udio, MusicGen) or sound-design catalogs:

1. **Vectorize & Index** — Upload an audio track (`MP3`, `WAV`, or `FLAC`) alongside your own style tags (e.g., `140bpm, no vocals, heavy metallic kicks, dark atmospheric`). The audio is embedded directly via **Gemini Embedding 2** (`models/gemini-embedding-2`) and stored locally in **ChromaDB** using cosine distance (`HNSW`).
2. **Search by Sound (KNN)** — Drop in any reference audio track to retrieve the top 5 acoustically closest tracks from your personal vector library.
3. **Synthesize Style Prompts** — Select one or more matching tracks and blend their descriptors into a normalized, comma-separated production prompt using **Gemini 2.5 Flash-Lite**.

> **Privacy by design:** Raw audio files are processed in memory and are **never saved to disk**. Only the resulting embedding vector and your style metadata are persisted locally in ChromaDB.

---

## Key Features

- **Native Audio Embeddings** — Embeds raw audio segments directly rather than relying on intermediate text transcription.
- **Interactive Crop Window** — Tracks longer than 179 seconds automatically open a custom timeline slider (`CropSlider`) to pick the exact section to vectorize (minimum 10s window).
- **Acoustic KNN Search** — Cosine-distance nearest-neighbor search with automatic pre-selection of close matches (`distance < 0.25`).
- **Constrained Prompt Synthesis** — Produces clean, tag-only style prompts ordered by `BPM → vocals → energy/pace → kick/bass → mood → texture` (skips the LLM call automatically when a single prompt is selected).
- **Vector Library & Folders** — Organize indexed tracks into color- and emoji-coded folders with drag-and-drop assignment, inline renaming, real-time search, sorting, and raw vector inspection.
- **Retro-Atmospheric UI** — Custom glassmorphic interface featuring interactive vinyl, cassette, and library modules over a 60fps canvas particle background with cursor repulsion.

---

## Architecture

```text
┌─────────────────────────────────────────────────────────────┐
│                   React 18 Frontend (Vite)                  │
│     Home  │  AddTrack  │  QueryTrack  │  TrackList/Folders  │
└──────────────────────────────┬──────────────────────────────┘
                               │ REST API (/api/*)
                               ▼
┌─────────────────────────────────────────────────────────────┐
│                  FastAPI Backend (Uvicorn)                  │
│                                                             │
│  ┌────────────────┐  ┌────────────────┐  ┌───────────────┐  │
│  │ audio_utils.py │  │  pipeline.py   │  │synthesizer.py │  │
│  │ pydub + FFmpeg │  │ Embed + Chroma │  │Flash-Lite LLM │  │
│  └───────┬────────┘  └───────┬────────┘  └───────┬───────┘  │
└──────────┼───────────────────┼───────────────────┼──────────┘
           ▼                   ▼                   ▼
     FFmpeg (System)    ChromaDB + JSON      Google Gemini API
                        (./backend/data)   (Embedding 2 & Flash)
```

---

## Tech Stack

| Layer | Technology | Role |
| --- | --- | --- |
| **Frontend** | React 18, React Router 6, Vite 5, Vanilla CSS | SPA UI, timeline crop slider, drag-and-drop library, canvas animations |
| **Backend** | Python 3.10+, FastAPI, Uvicorn, pydub | Multipart audio processing, validation, cropping, REST API & SPA static hosting |
| **Vector Store** | ChromaDB (`PersistentClient`, cosine HNSW) | Local on-disk vector indexing and KNN similarity queries |
| **AI Models** | `gemini-embedding-2`, `gemini-2.5-flash-lite` | Direct audio vectorization and structured style-tag synthesis |

---

## Getting Started

### Prerequisites

- **Python** `3.10+`
- **Node.js** `18+`
- **FFmpeg** (required by `pydub` for duration detection and audio cropping)
  - **Windows:** `winget install Gyan.FFmpeg`
  - **macOS:** `brew install ffmpeg`
  - **Ubuntu / Debian:** `sudo apt install ffmpeg -y`
- **Google Gemini API Key** — Get one from [Google AI Studio](https://aistudio.google.com/app/apikey)

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/yigit-upadgre-arslan/echoes-of-the-universe.git
   cd echoes-of-the-universe
   ```

2. **Configure environment variables**
   ```bash
   cp .env.example .env
   ```
   Open `.env` and set your API key:
   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   ```

3. **Install backend dependencies**
   ```bash
   cd backend
   pip install -r requirements.txt
   ```

4. **Install frontend dependencies**
   ```bash
   cd ../frontend
   npm install
   ```

### Running in Development Mode (Hot Reload)

Run the backend and frontend in two terminals:

```bash
# Terminal 1 — FastAPI backend (http://127.0.0.1:8000)
cd backend
python -m uvicorn main:app --reload --port 8000
```

```bash
# Terminal 2 — Vite dev server (http://localhost:5173)
cd frontend
npm run dev
```

Open **http://localhost:5173** in your browser (Vite automatically proxies `/api` requests to port `8000`).

### Running as a Single Production Server

Build the React bundle into `backend/static/` and serve everything from FastAPI:

```bash
cd frontend
npm run build

cd ../backend
python -m uvicorn main:app --host 0.0.0.0 --port 8000
```

Open **http://localhost:8000**.

---

## API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/add` | Validate/crop uploaded audio, embed via Gemini Embedding 2, and store in ChromaDB |
| `POST` | `/api/query` | Embed uploaded query audio and return the top 5 nearest neighbors *(requires ≥ 5 stored tracks)* |
| `POST` | `/api/synthesize` | Synthesize selected reference prompts into a single tag prompt via Gemini 2.5 Flash-Lite |
| `GET` | `/api/stats` | Return total indexed track count |
| `GET` | `/api/tracks` | List all indexed tracks with metadata and embedding vectors |
| `PATCH` | `/api/tracks/{track_id}` | Rename a track or assign/unassign its folder |
| `DELETE` | `/api/tracks/{track_id}` | Delete a track from ChromaDB |
| `GET` | `/api/folders` | List all custom library folders |
| `POST` | `/api/folders` | Create a folder (`name`, `color`, `icon`) |
| `PATCH` | `/api/folders/{folder_id}` | Update folder name, color, or emoji icon |
| `DELETE` | `/api/folders/{folder_id}` | Delete a folder and unassign its tracks |

---

## Project Structure

```text
echoes-of-the-universe/
├── .env.example                # Environment variable template
├── .gitignore                  # Git ignore rules
├── LICENSE                     # MIT License
├── README.md                   # Project documentation
├── backend/
│   ├── main.py                 # FastAPI app, routes, error handling & static SPA mount
│   ├── pipeline.py             # Gemini Embedding 2 integration & ChromaDB queries
│   ├── synthesizer.py          # Gemini 2.5 Flash-Lite tag-prompt synthesis
│   ├── audio_utils.py          # FFmpeg / pydub duration check & segment cropping
│   ├── folders.py              # JSON-backed folder CRUD store
│   └── requirements.txt        # Python dependencies
└── frontend/
    ├── index.html              # SPA entry point
    ├── package.json            # Frontend dependencies & scripts
    ├── vite.config.js          # Vite dev proxy & build output (-> ../backend/static)
    ├── public/                 # Vinyl, cassette & library module illustrations
    └── src/
        ├── App.jsx             # Client-side routes
        ├── components/         # CropSlider, FileDropzone, FloatingNotes, PromptCard, CopyButton
        ├── pages/              # Home, AddTrack, QueryTrack, TrackList
        └── styles/globals.css  # Custom theme, glassmorphism & keyframe animations
```

---

## License

Released under the [MIT License](LICENSE).
