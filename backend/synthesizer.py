import os
import google.generativeai as genai
from dotenv import load_dotenv

load_dotenv()

SYSTEM_PROMPT = """Sen bir müzik üretim prompt yazarısın.
Sana birkaç referans stil promptu verilecek.
Bu promptları analiz ederek yeni bir müzik için tek bir stil promptu yaz.

KESİN KURALLAR:
- Çıktın SADECE virgülle ayrılmış tag'lerden oluşacak
- Başka hiçbir şey yazma: açıklama yok, başlık yok, tırnak yok
- Sıralama: bpm, vocals, energy/pace, kick/bass karakteri, mood, texture
- BPM sayısal olacak ve 'bpm' ile bitecek (örn: 140bpm)
- Vocals yoksa 'no vocals' yaz
- Maksimum 8 tag

Örnek çıktı: 140bpm, no vocals, fast paced, heavy metallic kicks, dark atmospheric, sub pressure"""

def synthesize(selected_prompts: list[str]) -> str:
    """Blends multiple reference prompts into a single consolidated music style prompt using Gemini 2.5 Flash-Lite."""
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        raise ValueError("GEMINI_API_KEY is not set in environment or .env file.")
    genai.configure(api_key=api_key)
    
    if not selected_prompts:
        raise ValueError("No prompts selected for synthesis.")
        
    model = genai.GenerativeModel(
        model_name="gemini-2.5-flash-lite",
        system_instruction=SYSTEM_PROMPT
    )
    
    prompt_list = "\n".join(f"- {p}" for p in selected_prompts)
    
    try:
        response = model.generate_content(
            f"Referans promptlar:\n{prompt_list}\n\nYeni prompt:"
        )
        return response.text.strip()
    except Exception as e:
        raise RuntimeError(f"Gemini API Synthesis failed: {e}")
