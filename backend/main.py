import os
from fastapi import FastAPI, UploadFile, File, Form, HTTPException, Request
from fastapi.responses import JSONResponse, FileResponse
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv

import audio_utils
import pipeline
import synthesizer

load_dotenv()

app = FastAPI(title="Echoes of the Universe")

# Enable CORS for development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Custom application exception
class AppError(Exception):
    def __init__(self, status_code: int, error_code: str, message: str):
        self.status_code = status_code
        self.error_code = error_code
        self.message = message

@app.exception_handler(AppError)
async def app_error_handler(request, exc: AppError):
    return JSONResponse(
        status_code=exc.status_code,
        content={"error": exc.error_code, "message": exc.message}
    )

# General validation helper
def validate_file(file: UploadFile):
    filename = file.filename.lower()
    if not (filename.endswith(".mp3") or filename.endswith(".wav") or filename.endswith(".flac")):
        raise AppError(400, "invalid_format", "Sadece MP3, WAV, FLAC desteklenir")

async def process_audio_upload(
    file: UploadFile,
    crop_start: float,
    crop_end: float
) -> bytes:
    validate_file(file)
    
    try:
        file_bytes = await file.read()
    except Exception as e:
        raise AppError(400, "read_error", f"Dosya okunamadı: {e}")
        
    try:
        duration = audio_utils.get_audio_duration(file_bytes)
    except audio_utils.FFmpegNotFoundError as e:
        raise AppError(500, "ffmpeg_missing", str(e))
    except Exception as e:
        raise AppError(400, "invalid_audio", f"Dosya ayrıştırılamadı: {e}")

    # Enforce crop if file > 179 seconds and no crop limits are specified
    if duration > 179.0 and crop_end == -1.0:
        # Return success=False with needs_crop=True inside a regular JSON response
        # Using a standard JSONResponse here instead of throwing an error
        raise AppError(200, "needs_crop_error", f"{duration}") # We will handle this in exception or custom return
        
    # Crop if crop_end is specified
    if crop_end != -1.0:
        if crop_end - crop_start < 10.0:
            raise AppError(400, "invalid_crop", "Crop aralığı en az 10 saniye olmalıdır.")
        try:
            file_bytes = audio_utils.crop_audio(file_bytes, crop_start, crop_end)
        except audio_utils.FFmpegNotFoundError as e:
            raise AppError(500, "ffmpeg_missing", str(e))
        except Exception as e:
            raise AppError(400, "crop_failed", f"Kırpma işlemi başarısız oldu: {e}")

    return file_bytes

# Custom exception handler for 200 Needs Crop
@app.exception_handler(AppError)
async def custom_app_error_handler(request, exc: AppError):
    if exc.error_code == "needs_crop_error":
        return JSONResponse(
            status_code=200,
            content={"success": False, "needs_crop": True, "duration": float(exc.message)}
        )
    return JSONResponse(
        status_code=exc.status_code,
        content={"error": exc.error_code, "message": exc.message}
    )

@app.post("/api/add")
async def add_track(
    file: UploadFile = File(...),
    prompt: str = Form(...),
    track_name: str = Form(""),
    crop_start: float = Form(0.0),
    crop_end: float = Form(-1.0)
):
    if not prompt.strip():
        raise AppError(400, "empty_prompt", "Prompt alanı boş bırakılamaz.")
        
    file_bytes = await process_audio_upload(file, crop_start, crop_end)
    
    try:
        vector = pipeline.embed_audio(file_bytes)
    except Exception as e:
        raise AppError(500, "embedding_failed", f"Gemini API: {e}")
        
    try:
        track_id = pipeline.store(vector, prompt.strip(), track_name.strip() or None)
    except Exception as e:
        raise AppError(500, "db_error", f"Veritabanı hatası: {e}")
        
    return {
        "success": True,
        "id": track_id,
        "track_name": track_name.strip() or None
    }

@app.post("/api/query")
async def query_track(
    file: UploadFile = File(...),
    crop_start: float = Form(0.0),
    crop_end: float = Form(-1.0)
):
    # Enforce minimum 5 tracks before querying (as per spec "minimum 5 kayıt olmadan anlamlı KNN olmaz")
    stats = pipeline.get_stats()
    if stats["total_tracks"] < 5:
        return JSONResponse(
            status_code=200,
            content={"error": "insufficient_data", "message": "Yeterince veri yok. En az 5 kayıt bulunmalıdır."}
        )
        
    file_bytes = await process_audio_upload(file, crop_start, crop_end)
    
    try:
        vector = pipeline.embed_audio(file_bytes)
    except Exception as e:
        raise AppError(500, "embedding_failed", f"Gemini API: {e}")
        
    try:
        results = pipeline.query(vector, n_results=5)
    except Exception as e:
        raise AppError(500, "db_error", f"Veritabanı hatası: {e}")
        
    return {"results": results}

@app.post("/api/synthesize")
async def synthesize_prompts(payload: dict):
    selected_prompts = payload.get("selected_prompts", [])
    if not selected_prompts:
        raise AppError(400, "empty_selection", "Sentez için en az bir prompt seçilmelidir.")
        
    # If only 1 prompt, just normalize and return it directly without calling Flash-Lite
    if len(selected_prompts) == 1:
        return {"prompt": selected_prompts[0].strip()}
        
    try:
        prompt = synthesizer.synthesize(selected_prompts)
        return {"prompt": prompt}
    except Exception as e:
        raise AppError(500, "synthesis_failed", f"Gemini API: {e}")

@app.get("/api/stats")
async def get_stats():
    try:
        return pipeline.get_stats()
    except Exception as e:
        raise AppError(500, "db_error", f"Veritabanı hatası: {e}")

@app.get("/api/tracks")
async def get_tracks():
    try:
        data = pipeline.collection.get(include=["embeddings", "metadatas"])
        tracks = []
        if data and "ids" in data:
            for i in range(len(data["ids"])):
                tracks.append({
                    "id": data["ids"][i],
                    "track_name": data["metadatas"][i].get("track_name") or None,
                    "prompt": data["metadatas"][i].get("prompt", ""),
                    "added_at": data["metadatas"][i].get("added_at", ""),
                    "folder_id": data["metadatas"][i].get("folder_id", ""),
                    "embedding": data["embeddings"][i] if data["embeddings"] else []
                })
        return {"tracks": tracks}
    except Exception as e:
        raise AppError(500, "db_error", f"Veritabanı hatası: {e}")

@app.delete("/api/tracks/{track_id}")
async def delete_track(track_id: str):
    try:
        pipeline.collection.delete(ids=[track_id])
        return {"success": True}
    except Exception as e:
        raise AppError(500, "db_error", f"Veritabanından silme hatası: {e}")

@app.patch("/api/tracks/{track_id}")
async def update_track(track_id: str, request: Request):
    try:
        body = await request.json()
        existing = pipeline.collection.get(ids=[track_id], include=["metadatas"])
        if not existing or not existing["ids"]:
            raise AppError(404, "not_found", "Kayıt bulunamadı.")
        meta = existing["metadatas"][0]

        # Update track_name if provided
        if "track_name" in body:
            meta["track_name"] = (body["track_name"] or "").strip()

        # Update folder_id if provided (empty string = unassigned)
        if "folder_id" in body:
            meta["folder_id"] = body["folder_id"] or ""

        pipeline.collection.update(ids=[track_id], metadatas=[meta])
        return {"success": True, "track_name": meta.get("track_name", ""), "folder_id": meta.get("folder_id", "")}
    except AppError:
        raise
    except Exception as e:
        raise AppError(500, "db_error", f"Güncelleme hatası: {e}")

# ── Folder endpoints ──────────────────────────────────────
import folders as folder_store

@app.get("/api/folders")
async def get_folders():
    return {"folders": folder_store.load_folders()}

@app.post("/api/folders")
async def create_folder(request: Request):
    body = await request.json()
    name = body.get("name", "").strip()
    if not name:
        raise AppError(400, "empty_name", "Klasör adı boş bırakılamaz.")
    color = body.get("color", "#c4485a")
    icon = body.get("icon", "📁")
    folder = folder_store.create_folder(name, color, icon)
    return {"success": True, "folder": folder}

@app.patch("/api/folders/{folder_id}")
async def update_folder(folder_id: str, request: Request):
    body = await request.json()
    updated = folder_store.update_folder(folder_id, **body)
    if not updated:
        raise AppError(404, "not_found", "Klasör bulunamadı.")
    return {"success": True, "folder": updated}

@app.delete("/api/folders/{folder_id}")
async def delete_folder(folder_id: str):
    # Also unassign all tracks from this folder
    try:
        data = pipeline.collection.get(include=["metadatas"])
        if data and data["ids"]:
            for i, meta in enumerate(data["metadatas"]):
                if meta.get("folder_id") == folder_id:
                    meta["folder_id"] = ""
                    pipeline.collection.update(ids=[data["ids"][i]], metadatas=[meta])
    except Exception:
        pass  # best-effort cleanup

    if not folder_store.delete_folder(folder_id):
        raise AppError(404, "not_found", "Klasör bulunamadı.")
    return {"success": True}

# Serves static React build files
# Ensure static directory exists
os.makedirs("static", exist_ok=True)

# Custom fallback handler for React HTML5 routing (returns index.html on 404 for paths not starting with /api)
@app.exception_handler(404)
async def custom_404_handler(request, exc):
    if request.url.path.startswith("/api"):
        return JSONResponse(
            status_code=404,
            content={"error": "not_found", "message": "Endpoint bulunamadı."}
        )
    index_path = os.path.join("static", "index.html")
    if os.path.exists(index_path):
        return FileResponse(index_path)
    return JSONResponse(
        status_code=404,
        content={"error": "frontend_missing", "message": "React build statik dosyaları bulunamadı. Lütfen frontend build işlemini yapın."}
    )

app.mount("/", StaticFiles(directory="static", html=True), name="static")
