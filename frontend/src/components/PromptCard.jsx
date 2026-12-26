import React from 'react';

export default function PromptCard({ prompt, distance, trackName, checked, onChange }) {
  
  // Distance badge color coding
  const getBadgeClass = (dist) => {
    if (dist <= 0.20) return 'badge-green';
    if (dist <= 0.35) return 'badge-yellow';
    return 'badge-red';
  };

  return (
    <div 
      className={`prompt-card ${checked ? 'checked' : ''}`}
      onClick={onChange}
    >
      <div className="prompt-checkbox">
        {checked && '✓'}
      </div>
      
      <div className="prompt-content">
        <div className="prompt-tags">{prompt}</div>
        {trackName && <div className="prompt-track-name">Track: {trackName}</div>}
      </div>

      <div className={`prompt-badge ${getBadgeClass(distance)}`}>
        dist: {distance.toFixed(4)}
      </div>
    </div>
  );
}
