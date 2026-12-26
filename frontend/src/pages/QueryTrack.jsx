import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import FileDropzone from '../components/FileDropzone';
import CropSlider from '../components/CropSlider';
import PromptCard from '../components/PromptCard';
import CopyButton from '../components/CopyButton';

export default function QueryTrack() {
  const [file, setFile] = useState(null);
  const [duration, setDuration] = useState(0);
  const [cropStart, setCropStart] = useState(0);
  const [cropEnd, setCropEnd] = useState(179);
  const [status, setStatus] = useState('idle'); // idle | analyzing | results | synthesizing | done | error
  const [results, setResults] = useState([]);    // [{id, prompt, distance, track_name}]
  const [selected, setSelected] = useState([]);  // Indices of selected prompts
  const [finalPrompt, setFinalPrompt] = useState('');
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
    // Reset query states
    setStatus('idle');
    setResults([]);
    setSelected([]);
    setFinalPrompt('');
    setErrorMsg('');
  };

  const handleFileClear = () => {
    setFile(null);
    setDuration(0);
    setCropStart(0);
    setCropEnd(-1);
    setStatus('idle');
    setResults([]);
    setSelected([]);
    setFinalPrompt('');
    setErrorMsg('');
  };

  const handleCropChange = (start, end) => {
    setCropStart(start);
    setCropEnd(end);
  };

  const handleAnalyze = async (e) => {
    e.preventDefault();
    if (!file) return;

    setStatus('analyzing');
    setErrorMsg('');
    setResults([]);
    setSelected([]);
    setFinalPrompt('');

    const formData = new FormData();
    formData.append('file', file);
    if (needsCrop) {
      formData.append('crop_start', cropStart.toString());
      formData.append('crop_end', cropEnd.toString());
    }

    try {
      const res = await fetch('/api/query', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();

      if (data.error === 'insufficient_data') {
        setStatus('error');
        setErrorMsg('Yeterince veri yok. Önce Sayfa 1\'den en az 5 şarkı ekleyin.');
        return;
      }

      if (!res.ok) {
        throw new Error(data.message || 'Analiz sırasında hata oluştu.');
      }

      setResults(data.results || []);
      
      // Auto-select prompts with distance < 0.25
      const defaultSelected = (data.results || [])
        .map((r, i) => r.distance < 0.25 ? i : null)
        .filter(i => i !== null);
      
      // Fallback: select index 0 if nothing matched < 0.25
      setSelected(defaultSelected.length > 0 ? defaultSelected : [0]);
      setStatus('results');
    } catch (err) {
      setStatus('error');
      setErrorMsg(err.message);
    }
  };

  const handleToggleSelect = (index) => {
    if (selected.includes(index)) {
      setSelected(selected.filter(i => i !== index));
    } else {
      setSelected([...selected, index]);
    }
  };

  const handleSynthesize = async () => {
    if (selected.length === 0) return;

    setStatus('synthesizing');
    setErrorMsg('');
    setFinalPrompt('');

    const selectedPrompts = selected.map(i => results[i].prompt);

    try {
      const res = await fetch('/api/synthesize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ selected_prompts: selectedPrompts })
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || 'Sentezleme sırasında bir hata oluştu.');
      }

      setFinalPrompt(data.prompt);
      setStatus('done');
    } catch (err) {
      setStatus('error');
      setErrorMsg(err.message);
    }
  };

  return (
    <div className="app-container">
      <Link to="/" className="back-link">
        &larr; Ana Ekran
      </Link>

      <div className="glass-card">
        <h2 style={{ marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span>◈</span> Prompt Üret
        </h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '20px' }}>
          Yeni bir ses dosyası yükleyin. Akustik özelliklerini analiz ederek veritabanındaki en yakın stil referanslarını bulalım ve sizin için harmanlanmış yeni bir prompt sentezleyelim.
        </p>

        <form onSubmit={handleAnalyze}>
          <div className="form-group">
            <label className="form-label">Yeni Ses Dosyası *</label>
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

          {status === 'analyzing' && (
            <div className="status-container status-loading">
              <span className="spinner"></span>
              <span>Şarkı analiz ediliyor ve akustik benzerlikler aranıyor...</span>
            </div>
          )}

          {status === 'error' && (
            <div className="status-container status-error">
              <span>✗</span>
              <span>Hata: {errorMsg}</span>
            </div>
          )}

          {status === 'idle' && (
            <button
              type="submit"
              id="btn-analyze-track"
              className="btn btn-primary"
              style={{ width: '100%', marginTop: '10px' }}
              disabled={!file}
            >
              Analiz Et
            </button>
          )}
        </form>

        {/* Results list */}
        {(status === 'results' || status === 'synthesizing' || status === 'done' || (status === 'error' && results.length > 0)) && (
          <div style={{ marginTop: '30px', borderTop: '1px solid var(--border)', paddingTop: '25px' }}>
            <h3 style={{ fontSize: '1.1rem', marginBottom: '15px', color: 'var(--accent-2)' }}>
              Referans Stil Promptları (Uyumlu olanları işaretleyin):
            </h3>
            
            <div className="results-grid">
              {results.map((result, idx) => (
                <PromptCard
                  key={result.id}
                  prompt={result.prompt}
                  distance={result.distance}
                  trackName={result.track_name}
                  checked={selected.includes(idx)}
                  onChange={() => handleToggleSelect(idx)}
                />
              ))}
            </div>

            <div style={{ marginTop: '20px' }}>
              {status === 'synthesizing' ? (
                <div className="status-container status-loading">
                  <span className="spinner"></span>
                  <span>Gemini Flash-Lite ile yeni prompt sentezleniyor...</span>
                </div>
              ) : (
                <button
                  type="button"
                  id="btn-synthesize"
                  className="btn btn-primary"
                  style={{ width: '100%' }}
                  onClick={handleSynthesize}
                  disabled={selected.length === 0}
                >
                  Sentezlemeyi Başlat ({selected.length} seçili)
                </button>
              )}
            </div>
          </div>
        )}

        {/* Final Synthesized Prompt */}
        {status === 'done' && finalPrompt && (
          <div className="final-prompt-container">
            <div className="final-prompt-title">Sentezlenen Stil Promptu:</div>
            <div className="final-prompt-box">{finalPrompt}</div>
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <CopyButton text={finalPrompt} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
