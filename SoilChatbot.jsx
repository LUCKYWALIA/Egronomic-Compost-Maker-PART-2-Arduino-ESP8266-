import { useState } from 'react';
import { Bot, Send, Sparkles } from 'lucide-react';
import api from '../api/axios';

const starterPrompts = [
  'How is my current soil condition?',
  'Give me a recovery plan',
  'Which crop is suitable?',
  'What fertilizer should I add?',
  'Show NPK trend'
];

export default function SoilChatbot() {
  const [messages, setMessages] = useState([
    {
      role: 'bot',
      text: 'Ask me about your current soil condition, fertilizer needs, crop suitability, temperature, humidity, or NPK trend.'
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const sendMessage = async (text = input) => {
    const message = text.trim();
    if (!message || loading) return;

    setInput('');
    setLoading(true);
    setMessages((current) => [...current, { role: 'user', text: message }]);

    try {
      const { data } = await api.post('/chat', { message });
      setMessages((current) => [...current, { role: 'bot', text: data.reply }]);
    } catch (error) {
      setMessages((current) => [
        ...current,
        { role: 'bot', text: error.response?.data?.message || 'I could not read your soil data right now.' }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const submit = (event) => {
    event.preventDefault();
    sendMessage();
  };

  return (
    <section className="card-surface overflow-hidden rounded-lg">
      <div className="dark-panel flex items-center justify-between gap-3 px-5 py-4 text-white">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-md bg-white/15 ring-1 ring-white/20">
            <Bot className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-semibold">Soil Assistant</h2>
            <p className="text-sm text-white/68">User-only guidance from your latest readings</p>
          </div>
        </div>
        <span className="hidden items-center gap-1 rounded-full bg-white/12 px-3 py-1 text-xs font-semibold text-mint sm:inline-flex">
          <Sparkles className="h-3.5 w-3.5" />
          Smart guidance
        </span>
      </div>

      <div className="h-80 space-y-3 overflow-y-auto bg-gradient-to-b from-paper to-white px-5 py-4">
        {messages.map((message, index) => (
          <div key={`${message.role}-${index}`} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[85%] rounded-lg px-3 py-2 text-sm leading-6 shadow-sm ${message.role === 'user' ? 'bg-forest text-white' : 'border border-stone-200 bg-white text-stone-700'}`}>
              {message.text}
            </div>
          </div>
        ))}
        {loading && (
          <div className="inline-flex rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm text-stone-500 shadow-sm">
            Thinking...
          </div>
        )}
      </div>

      <div className="border-t border-stone-200 p-4">
        <div className="mb-3 flex flex-wrap gap-2">
          {starterPrompts.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => sendMessage(prompt)}
              className="rounded-full border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-600 transition hover:border-leaf hover:bg-mint hover:text-forest"
            >
              {prompt}
            </button>
          ))}
        </div>

        <form onSubmit={submit} className="flex gap-2">
          <input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Ask about soil, crops, fertilizer..."
            className="field min-w-0 flex-1 rounded-md px-3 py-2 text-sm"
          />
          <button className="primary-button inline-flex items-center justify-center rounded-md px-3 py-2 text-white transition disabled:opacity-60" disabled={loading}>
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>
    </section>
  );
}
