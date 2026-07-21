/**
 * CoachPage.jsx
 * AI chat interface + quick questions + stats context panel.
 * Maps to lines 1081–1163 of the original index.html.
 */
import { useState, useRef, useEffect } from 'react';
import { sendChatMessage } from '../api/client';
import { useMetrics } from '../hooks/useMetrics';

const QUICK_QUESTIONS = [
  { icon: '🍌', text: 'What should I eat before my workout today?', label: 'Pre-workout nutrition tips' },
  { icon: '💤', text: 'How can I improve muscle recovery between sessions?', label: 'Recovery strategies' },
  { icon: '🔥', text: 'Design a 20-minute HIIT routine for fat loss at home', label: 'Home HIIT for fat loss' },
  { icon: '⚠️', text: 'What are the signs of overtraining and how do I avoid it?', label: 'Overtraining signs' },
  { icon: '💊', text: 'What supplements are worth considering for my fitness goals?', label: 'Supplement guidance' },
  { icon: '📉', text: 'How do I break through a weight loss plateau?', label: 'Break a plateau' },
];

export default function CoachPage() {
  const { currentMetrics } = useMetrics();

  const [messages, setMessages] = useState([
    {
      role: 'ai',
      text: "Hey! I'm your AI fitness coach. I have access to all your body metrics and workout data.\nAsk me anything — training advice, nutrition tips, recovery strategies, or motivation! 💪",
    },
  ]);
  const [inputText, setInputText] = useState('');
  const [sending, setSending]     = useState(false);
  const chatEndRef = useRef(null);

  // Auto-scroll to bottom when new message arrives
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // ── Send message ────────────────────────────────────────────────────────────
  async function handleSend() {
    const msg = inputText.trim();
    if (!msg) return;
    setMessages(prev => [...prev, { role: 'user', text: msg }]);
    setInputText('');
    setSending(true);
    try {
      const data = await sendChatMessage(msg, currentMetrics);
      setMessages(prev => [...prev, { role: 'ai', text: data.reply ?? "Sorry, I couldn't process that." }]);
    } catch {
      setMessages(prev => [...prev, { role: 'ai', text: 'Unable to connect to AI coach. Please check the server is running.' }]);
    } finally {
      setSending(false);
    }
  }

  function handleQuickQ(question) {
    setInputText(question);
    // Small delay so state updates before send
    setTimeout(handleSend, 0);
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter') handleSend();
  }

  // ── Derived stats for context panel ────────────────────────────────────────
  const m = currentMetrics;
  const goalLabel = m.goal === 'cut' ? 'Lose Fat' : m.goal === 'bulk' ? 'Gain Muscle' : 'Maintain';

  return (
    <>
      <div className="page-title">AI Coach</div>
      <div className="page-sub">Your personal AI fitness coach — powered by Claude</div>

      <div className="two-col">

        {/* ── Chat Panel ── */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column' }}>
          <div className="card-title">Chat with Your Coach</div>

          {/* Message list */}
          <div className="chat-container">
            {messages.map((msg, i) => (
              <div key={i} className={`chat-msg ${msg.role}`}>
                <div className={`chat-avatar ${msg.role}`}>{msg.role === 'ai' ? 'AI' : 'Me'}</div>
                <div className="chat-bubble">
                  {msg.text.split('\n').map((line, j) => (
                    <span key={j}>{line}{j < msg.text.split('\n').length - 1 && <br />}</span>
                  ))}
                </div>
              </div>
            ))}
            {sending && (
              <div className="chat-msg ai">
                <div className="chat-avatar ai">AI</div>
                <div className="chat-bubble" style={{ color: 'var(--text2)' }}>
                  <span className="spinner" style={{ marginRight: '6px' }} />Thinking…
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Input row */}
          <div className="chat-input-row">
            <input
              className="chat-input"
              placeholder="Ask your coach anything..."
              value={inputText}
              onChange={e => setInputText(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={sending}
            />
            <button className="btn btn-primary btn-sm" onClick={handleSend} disabled={sending}>
              {sending ? <span className="spinner" /> : 'Send'}
            </button>
          </div>
        </div>

        {/* ── Right Panel ── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>

          {/* Quick Questions */}
          <div className="card">
            <div className="card-title">Quick Questions</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {QUICK_QUESTIONS.map(({ icon, text, label }) => (
                <button
                  key={text}
                  className="btn btn-secondary btn-sm"
                  style={{ textAlign: 'left', justifyContent: 'flex-start' }}
                  onClick={() => handleQuickQ(text)}
                  disabled={sending}
                >
                  {icon} {label}
                </button>
              ))}
            </div>
          </div>

          {/* Stats Context */}
          <div className="card">
            <div className="card-title">Your Stats (Coach Context)</div>
            <div style={{ fontSize: '0.82rem', display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
              {[
                { label: 'BMI',          val: m.bmi != null ? (+m.bmi).toFixed(1)           : '—' },
                { label: 'Body Fat',     val: m.body_fat != null ? (+m.body_fat).toFixed(1) + '%' : '—' },
                { label: 'BMR',          val: Math.round(m.bmr  ?? 0) + ' kcal' },
                { label: 'TDEE',         val: Math.round(m.tdee ?? 0) + ' kcal' },
                { label: 'Goal',         val: goalLabel },
                { label: 'Fitness Level',val: m.fitness_level ?? 'Intermediate' },
              ].map(({ label, val }) => (
                <div key={label} style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text2)' }}>{label}</span>
                  <span>{val}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
