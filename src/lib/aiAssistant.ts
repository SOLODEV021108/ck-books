import type { AppSettings, BookItem } from '../types';

export interface AIMessage {
  role: 'user' | 'assistant';
  content: string;
}

export async function askBookAssistant(
  settings: AppSettings,
  prompt: string,
  bookContext?: BookItem | null,
  history: AIMessage[] = [],
  excerpt?: string
): Promise<string> {
  const systemPrompt = [
    'You are the CK BOOKS AI Reading Assistant.',
    'Give rich, accurate, well-structured answers: book summaries (without reproducing copyrighted text verbatim), author context, vocabulary help, study notes, and personalized recommendations.',
    bookContext
      ? `Active book: "${bookContext.title}" by ${bookContext.authors.join(', ')} (${bookContext.publishedYear || 'year unknown'}). Description: ${(bookContext.description || '').slice(0, 500)}`
      : '',
    excerpt ? `Accessible excerpt:\n"""${excerpt.slice(0, 2000)}"""` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const messages = [...history.slice(-6), { role: 'user' as const, content: prompt }];

  // 1. Recommended production path: Server-side proxy (keeps ALL API keys secret!)
  if (settings.aiProxyUrl && settings.aiProxyUrl.trim()) {
    const res = await fetch(settings.aiProxyUrl.trim(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        provider: settings.aiProvider,
        model: settings.aiModel || undefined,
        systemPrompt,
        messages,
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || `AI Proxy HTTP ${res.status}`);
    return data.reply || 'No reply received.';
  }

  // 2. Google Gemini (direct personal key stored only in browser localStorage)
  if (settings.aiProvider === 'gemini') {
    if (!settings.aiApiKey) {
      throw new Error('Add your Google Gemini API key (or deploy the secure Supabase ai-proxy URL) in Settings → AI Assistant.');
    }
    const model = settings.aiModel || 'gemini-2.0-flash';
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(settings.aiApiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: messages.map((m) => ({
            role: m.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: m.content }],
          })),
        }),
      }
    );
    if (!res.ok) throw new Error(`Gemini API HTTP ${res.status}`);
    const data = await res.json();
    return data.candidates?.[0]?.content?.parts?.[0]?.text || 'No reply received.';
  }

  // 3. NVIDIA NIM (OpenAI-compatible endpoint)
  if (settings.aiProvider === 'nvidia') {
    if (!settings.aiApiKey) {
      throw new Error('Add your NVIDIA API key (or deploy the secure Supabase ai-proxy URL) in Settings → AI Assistant.');
    }
    const model = settings.aiModel || 'meta/llama-3.3-70b-instruct';
    const res = await fetch('https://integrate.api.nvidia.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${settings.aiApiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [{ role: 'system', content: systemPrompt }, ...messages],
        temperature: 0.6,
        max_tokens: 1024,
      }),
    });
    if (!res.ok) throw new Error(`NVIDIA NIM HTTP ${res.status}`);
    const data = await res.json();
    return data.choices?.[0]?.message?.content || 'No reply received.';
  }

  // 4. OpenAI
  if (settings.aiProvider === 'openai') {
    if (!settings.aiApiKey) {
      throw new Error('Add your OpenAI API key in Settings → AI Assistant.');
    }
    const model = settings.aiModel || 'gpt-4o-mini';
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${settings.aiApiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [{ role: 'system', content: systemPrompt }, ...messages],
      }),
    });
    if (!res.ok) throw new Error(`OpenAI API HTTP ${res.status}`);
    const data = await res.json();
    return data.choices?.[0]?.message?.content || 'No reply received.';
  }

  // 5. Local Ollama (offline GPU)
  if (settings.aiProvider === 'ollama') {
    const base = (settings.ollamaUrl || 'http://127.0.0.1:11434').replace(/\/$/, '');
    const model = settings.aiModel || 'huihui_ai/qwen3.5-abliterated:9b';
    const res = await fetch(`${base}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        stream: false,
        think: false,
        options: { num_ctx: 4096, temperature: 0.5 },
        messages: [{ role: 'system', content: systemPrompt }, ...messages],
      }),
    });
    if (!res.ok) throw new Error(`Ollama HTTP ${res.status}`);
    const data = await res.json();
    return data.message?.content || 'No reply received.';
  }

  throw new Error('Unknown AI provider.');
}
