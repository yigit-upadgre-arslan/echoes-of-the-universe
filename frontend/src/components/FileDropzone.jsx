import React, { useState, useRef } from 'react';

export default function FileDropzone({ selectedFile, duration, onFileSelect, onFileClear }) {
  const [isDragActive, setIsDragActive] = useState(false);
  const fileInputRef = useRef(null);

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setIsDragActive(true);
    } else if (e.type === "dragleave") {
      setIsDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const onButtonClick = () => {
    fileInputRef.current.click();
  };

  const processFile = (file) => {
    // Validate format: mp3, wav, flac
    const filename = file.name.lowerCase ? file.name.toLowerCase() : file.name.toLowerCase();
    if (!filename.endsWith('.mp3') && !filename.endsWith('.wav') && !filename.endsWith('.flac')) {
      alert("Sadece MP3, WAV ve FLAC dosyaları desteklenir.");
      return;
    }

    // Limit client-side file size to 200MB (as per edge cases table)
    if (file.size > 200 * 1024 * 1024) {
      alert("Dosya boyutu çok büyük (Maks 200MB).");
      return;
    }

    // Get duration via client Audio API
    const objectUrl = URL.createObjectURL(file);
    const audio = new Audio(objectUrl);
    audio.addEventListener('loadedmetadata', () => {
      onFileSelect(file, audio.duration);
      URL.revokeObjectURL(objectUrl);
    });
    audio.addEventListener('error', () => {
      // If client cannot decode it, we can still pass file with duration 0 and let backend handle it
      onFileSelect(file, 0);
      URL.revokeObjectURL(objectUrl);
    });
  };

  const formatSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatDuration = (secs) => {
    if (!secs) return 'Bilinmiyor';
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  return (
    <div style={{ margin: '20px 0' }}>
      <input
        ref={fileInputRef}
        type="file"
        style={{ display: 'none' }}
        accept=".mp3,.wav,.flac"
        onChange={handleChange}
      />

      {selectedFile ? (
        <div className="file-loaded-card">
          <div className="file-loaded-info">
            <div className="file-name">{selectedFile.name}</div>
            <div className="file-meta">
              Size: {formatSize(selectedFile.size)} | Duration: {formatDuration(duration)}
            </div>
          </div>
          <button type="button" className="file-remove-btn" onClick={onFileClear} title="Dosyayı kaldır">
            &times;
          </button>
        </div>
      ) : (
        <div
          className={`dropzone ${isDragActive ? 'active' : ''}`}
          onDragEnter={handleDrag}
          onDragOver={handleDrag}
          onDragLeave={handleDrag}
          onDrop={handleDrop}
          onClick={onButtonClick}
        >
          <div className="dropzone-icon">♪</div>
          <div className="dropzone-text">MP3, WAV veya FLAC dosyasını buraya sürükleyin veya tıklayın</div>
          <div className="dropzone-subtext">Maks: 200MB</div>
        </div>
      )}
    </div>
  );
}
