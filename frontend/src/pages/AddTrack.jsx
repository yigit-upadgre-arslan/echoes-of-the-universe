import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import FileDropzone from '../components/FileDropzone';
import CropSlider from '../components/CropSlider';

export default function AddTrack() {
  const [file, setFile] = useState(null);
  const [duration, setDuration] = useState(0);
  const [cropStart, setCropStart] = useState(0);
  const [cropEnd, setCropEnd] = useState(179);
  const [trackName, setTrackName] = useState('');
  const [prompt, setPrompt] = useState('');
  const [status, setStatus] = useState('idle'); // idle | loading | success | error
  const [errorMsg, setErrorMsg] = useState('');

  const needsCrop = duration > 179;

  const handleFileSelect = (selectedFile, fileDuration) => {
    setFile(selectedFile);
    setDuration(fileDuration);
    if (fileDuration > 179) {
      setCropStart(0);
      setCropEnd(179);
    } else {
      setCropStart(0);
      setCropEnd(-1);
    }
    setStatus('idle');
    setErrorMsg('');
  };

  const handleFileClear = () => {
    setFile(null);
    setDuration(0);
    setCropStart(0);
    setCropEnd(-1);
    setStatus('idle');
    setErrorMsg('');
  };

  const handleCropChange = (start, end) => {
    setCropStart(start);
    setCropEnd(end);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file || !prompt.trim()) return;

    setStatus('loading');
    setErrorMsg('');

    const formData = new FormData();
    formData.append('file', file);
    formData.append('prompt', prompt.trim());
    formData.append('track_name', trackName.trim());
    
    if (needsCrop) {
      formData.append('crop_start', cropStart.toString());
      formData.append('crop_end', cropEnd.toString());
    }

    try {
      const res = await fetch('/api/add', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();

      if (res.ok && data.success) {
        setStatus('success');
        // Clear form after success
        setTrackName('');
        setPrompt('');
        setFile(null);
        setDuration(0);
      } else {
        throw new Error(data.message || 'Kayıt sırasında bir hata oluştu.');
      }
    } catch (err) {
      setStatus('error');
      setErrorMsg(err.message);
    }
  };

  // Automatically reset success status after 4 seconds
  useEffect(() => {
    if (status === 'success') {
      const timer = setTimeout(() => setStatus('idle'), 4000);
      return () => clearTimeout(timer);
    }
  }, [status]);

  const isSubmitDisabled = !file || !prompt.trim() || status === 'loading';

  return (
    <div className="app-container">
      <Link to="/" className="back-link">
        &larr; Ana Ekran
      </Link>

      <div className="glass-card">
        <h2 style={{ marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span>➕</span> Track Ekle
        </h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '20px' }}>
          Bir ses dosyası yükleyin ve stil özelliklerini belirten virgülle ayrılmış tag listesini girin.
        </p>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Ses Dosyası (MP3, WAV, FLAC) *</label>
            <FileDropzone
              selectedFile={file}
              duration={duration}
              onFileSelect={handleFileSelect}
              onFileClear={handleFileClear}
            />
          </div>

          {needsCrop && (
            <CropSlider
              duration={duration}
              cropStart={cropStart}
              cropEnd={cropEnd}
              onChange={handleCropChange}
            />
          )}

          <div className="form-group">
            <label className="form-label" htmlFor="track-name-input">Track Adı (Opsiyonel)</label>
            <input
              id="track-name-input"
              type="text"
              className="form-input"
              placeholder="Örn: Moon"
              value={trackName}
              onChange={(e) => setTrackName(e.target.value)}
              disabled={status === 'loading'}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="prompt-input">Stil Promptu (Virgülle ayrılmış tag'ler) *</label>
            <textarea
              id="prompt-input"
              className="form-textarea"
              placeholder="Örn: 140bpm, male vocals, fast paced, steel like hitting kicks, dark atmospheric"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              disabled={status === 'loading'}
              rows={3}
            />
          </div>

          {status === 'loading' && (
            <div className="status-container status-loading">
              <span className="spinner"></span>
              <span>Dosya yükleniyor ve Gemini Embedding ile vektörleniyor...</span>
            </div>
          )}

          {status === 'error' && (
            <div className="status-container status-error">
              <span>✗</span>
              <span>Hata: {errorMsg}</span>
            </div>
          )}

          {status === 'success' && (
            <div className="status-container status-success">
              <span>✓</span>
              <span>Başarıyla kaydedildi! Vektör veritabanına eklendi.</span>
            </div>
          )}

          <button
            type="submit"
            id="btn-submit-track"
            className="btn btn-primary"
            style={{ width: '100%', marginTop: '10px' }}
            disabled={isSubmitDisabled}
          >
            Kaydet
          </button>
        </form>
      </div>
    </div>
  );
}
