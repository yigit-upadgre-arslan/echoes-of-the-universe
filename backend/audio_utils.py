import io
import base64
import os
import platform
from pydub import AudioSegment

class FFmpegNotFoundError(RuntimeError):
    """Raised when FFmpeg is not installed or not in PATH."""
    pass

def reload_windows_path():
    """Dynamically reload PATH from the Windows registry to catch post-install changes."""
    if platform.system() == "Windows":
        try:
            import winreg
            # Read User PATH
            with winreg.OpenKey(winreg.HKEY_CURRENT_USER, "Environment") as key:
                user_path, _ = winreg.QueryValueEx(key, "Path")
            # Read System PATH
            with winreg.OpenKey(winreg.HKEY_LOCAL_MACHINE, r"System\CurrentControlSet\Control\Session Manager\Environment") as key:
                system_path, _ = winreg.QueryValueEx(key, "Path")
                
            # Expand variables like %USERPROFILE% or %SystemRoot%
            expanded_user = os.path.expandvars(user_path)
            expanded_system = os.path.expandvars(system_path)
            
            # Combine paths and update in-memory PATH for the current process
            os.environ["PATH"] = expanded_user + os.pathsep + expanded_system
        except Exception:
            pass

def get_audio_duration(file_bytes: bytes, filename: str = "temp.mp3") -> float:
    """Loads audio from bytes and returns duration in seconds."""
    reload_windows_path()
    try:
        audio = AudioSegment.from_file(io.BytesIO(file_bytes))
        return len(audio) / 1000.0
    except (FileNotFoundError, OSError) as e:
        raise FFmpegNotFoundError(
            "FFmpeg veya ffprobe sisteminizde bulunamadı. "
            "Lütfen Windows terminalinde (CMD veya PowerShell) şu komutu çalıştırarak yükleyin ve terminali yeniden başlatın:\n"
            "winget install Gyan.FFmpeg"
        )
    except Exception as e:
        raise RuntimeError(f"Failed to parse audio file: {e}")

def crop_audio(file_bytes: bytes, start_sec: float, end_sec: float) -> bytes:
    """Crops audio bytes from start_sec to end_sec and returns cropped bytes as MP3."""
    reload_windows_path()
    try:
        audio = AudioSegment.from_file(io.BytesIO(file_bytes))
        duration = len(audio) / 1000.0
        
        start_ms = int(max(0.0, start_sec) * 1000)
        end_ms = int(min(duration, end_sec) * 1000)
        
        if end_ms - start_ms < 10000:
            raise ValueError("Crop range must be at least 10 seconds.")
            
        cropped = audio[start_ms:end_ms]
        
        output = io.BytesIO()
        cropped.export(output, format="mp3")
        return output.getvalue()
    except (FileNotFoundError, OSError) as e:
        raise FFmpegNotFoundError(
            "FFmpeg veya ffprobe sisteminizde bulunamadı. "
            "Lütfen Windows terminalinde (CMD veya PowerShell) şu komutu çalıştırarak yükleyin ve terminali yeniden başlatın:\n"
            "winget install Gyan.FFmpeg"
        )
    except Exception as e:
        raise
        
def bytes_to_base64(file_bytes: bytes) -> str:
    """Converts raw bytes to a base64 encoded string."""
    return base64.b64encode(file_bytes).decode('utf-8')
