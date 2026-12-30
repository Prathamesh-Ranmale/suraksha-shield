import { useState } from 'react';
import { chatbotApi } from '../../services/endpoints';
import { getApiErrorMessage } from '../../services/api';

const STARTERS = [
  'What is a waiting period?',
  'What is a deductible?',
  'How does the backtracking recommendation algorithm work?',
  'What is the difference between third-party and comprehensive?',
];

export function AssistantPage() {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: 'Hello! I answer strictly using verified policy records and standard insurance definitions. Ask me about waiting periods, deductibles, benefits, exclusions, or recommendation rejections.',
      disclaimer: '',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const send = async (text) => {
    const q = (text ?? input).trim();
    if (!q) return;
    setMessages((prev) => [...prev, { role: 'user', text: q }]);
    setInput('');
    setLoading(true);
    try {
      const res = await chatbotApi.ask({ question: q });
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: res.data.data.answer,
          disclaimer: res.data.data.disclaimer,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [...prev, { role: 'assistant', text: getApiErrorMessage(err) }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container py-5">
      <div className="row justify-content-center">
        <div className="col-lg-8">
          <h2 className="fw-bold mb-1">Insurance Assistance Chatbot</h2>
          <p className="text-secondary mb-3">Grounded strictly in verified database records and glossary definitions.</p>

          <div className="d-flex flex-wrap gap-2 mb-3">
            {STARTERS.map((s) => (
              <button key={s} type="button" className="btn btn-sm btn-outline-secondary rounded-pill" onClick={() => send(s)}>
                {s}
              </button>
            ))}
          </div>

          <div className="ss-card p-4 mb-3" style={{ minHeight: '340px', maxHeight: '460px', overflowY: 'auto' }}>
            {messages.map((m, idx) => (
              <div key={idx} className={`mb-3 d-flex ${m.role === 'user' ? 'justify-content-end' : 'justify-content-start'}`}>
                <div className={`p-3 rounded-3 small ${m.role === 'user' ? 'bg-ss-primary text-white' : 'bg-light border'}`} style={{ maxWidth: '85%', whiteSpace: 'pre-line' }}>
                  {m.text}
                  {m.disclaimer && <div className="mt-2 pt-2 border-top text-muted" style={{ fontSize: '0.72rem' }}>{m.disclaimer}</div>}
                </div>
              </div>
            ))}
            {loading && <div className="small text-secondary">Checking verified records...</div>}
          </div>

          <form
            className="d-flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
          >
            <input className="form-control" placeholder="Ask a question..." value={input} onChange={(e) => setInput(e.target.value)} />
            <button type="submit" className="btn btn-ss-primary px-4" disabled={loading}>Send</button>
          </form>
        </div>
      </div>
    </div>
  );
}
