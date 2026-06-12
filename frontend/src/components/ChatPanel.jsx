// ABOUTME: Conversational chat panel — the primary input surface
// ABOUTME: Messages stream in; input sends to Gemini assistant

import { useEffect, useRef, useState } from 'react';

export default function ChatPanel({ trip, messages, sending, onSend, onBack }) {
  const [input, setInput] = useState('');
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  function handleSubmit(e) {
    e.preventDefault();
    const text = input.trim();
    if (!text || sending) return;
    setInput('');
    onSend(text);
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      handleSubmit(e);
    }
  }

  return (
    <div className="chat-panel">
      <div className="chat-header">
        <button className="btn-back" onClick={onBack}>← Trips</button>
        <h2>{trip?.title || 'Trip'}</h2>
      </div>

      <div className="messages">
        {messages.length === 0 && (
          <div className="welcome-message">
            <p>👋 Tell me where you want to go, when, and any constraints — I'll find you flights and help plan the trip.</p>
            <p className="hint">Try: "I want to go to Vegas for a long weekend in August, ideally under $100 RT from SFO"</p>
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={`message message-${m.role}`}>
            <div className="message-content">{m.content}</div>
          </div>
        ))}
        {sending && (
          <div className="message message-assistant">
            <div className="message-content typing">
              <span />
              <span />
              <span />
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <form className="chat-input-form" onSubmit={handleSubmit}>
        <textarea
          className="chat-input"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Message your travel planner…"
          rows={2}
          disabled={sending}
        />
        <button className="btn-send" type="submit" disabled={!input.trim() || sending}>
          Send
        </button>
      </form>
    </div>
  );
}
