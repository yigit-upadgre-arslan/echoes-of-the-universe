import React, { useState } from 'react';

export default function CopyButton({ text }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async (e) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy text: ', err);
    }
  };

  return (
    <button
      type="button"
      className={`btn ${copied ? 'btn-secondary' : 'btn-primary'}`}
      onClick={handleCopy}
      style={{
        transition: 'all 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.275)',
        transform: copied ? 'scale(1.05)' : 'scale(1)',
        borderColor: copied ? 'var(--success)' : '',
        color: copied ? 'var(--success)' : ''
      }}
    >
      {copied ? '✓ Kopyalandı' : '📋 Kopyala'}
    </button>
  );
}
