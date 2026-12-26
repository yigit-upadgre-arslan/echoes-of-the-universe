import os
import base64
import uuid
from datetime import datetime, timezone
import chromadb
import google.generativeai as genai
from dotenv import load_dotenv

load_dotenv()

# We set up a lazy configuration helper or configure immediately
api_key = os.getenv("GEMINI_API_KEY")
if api_key:
    genai.configure(api_key=api_key)

# ChromaDB client initialization
# Create directories automatically
os.makedirs("./data/chroma_db", exist_ok=True)
client = chromadb.PersistentClient(path="./data/chroma_db")
collection = client.get_or_create_collection(
    name="tracks",
    metadata={"hnsw:space": "cosine"}  # cosine similarity space
)

def configure_api():
    """Ensure Gemini API is configured with the latest environment variable."""
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        raise ValueError("GEMINI_API_KEY is not set in environment or .env file.")
    genai.configure(api_key=api_key)

def embed_audio(audio_bytes: bytes) -> list[float]:
    """Vectors MP3 bytes using Gemini Embedding 2."""
    configure_api()
    audio_b64 = base64.b64encode(audio_bytes).decode('utf-8')
    
    try:
        result = genai.embed_content(
            model="models/gemini-embedding-2",  # Gemini Embedding 2
            content={
                "parts": [
                    {
                        "inline_data": {
                            "mime_type": "audio/mpeg",
                            "data": audio_b64
                        }
                    }
                ]
            }
        )
        return result['embedding']
    except Exception as e:
        raise RuntimeError(f"Gemini API Embedding failed: {e}")

def store(vector: list[float], prompt: str, track_name: str | None = None) -> str:
    """Stores the generated vector along with prompts in ChromaDB."""
    track_id = str(uuid.uuid4())
    collection.add(
        ids=[track_id],
        embeddings=[vector],
        metadatas=[{
            "prompt": prompt,
            "track_name": track_name or "",
            "added_at": datetime.now(timezone.utc).isoformat()
        }]
    )
    return track_id

def query(vector: list[float], n_results: int = 5) -> list[dict]:
    """Queries ChromaDB for the closest vector matches."""
    total_count = collection.count()
    if total_count < 1:
        return []  # empty DB signal
    
    results = collection.query(
        query_embeddings=[vector],
        n_results=min(n_results, total_count)
    )
    
    output = []
    if not results or not results['ids'] or len(results['ids'][0]) == 0:
        return []
        
    for i, (id_, meta, dist) in enumerate(zip(
        results['ids'][0],
        results['metadatas'][0],
        results['distances'][0]
    )):
        output.append({
            "id": id_,
            "prompt": meta["prompt"],
            "track_name": meta["track_name"] or None,
            "distance": round(dist, 4)
        })
    return output

def get_stats() -> dict:
    """Returns the total number of tracks in ChromaDB."""
    return {"total_tracks": collection.count()}
