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
    'Help users discover books, explain vocabulary/concepts, create study notes and reading plans, and recommend similar authors.',
    'Respect copyright: never reproduce full copyrighted texts verbatim.',
    bookContext
      ? `Active book context: "${bookContext.title}" by ${bookContext.authors.join(', ')} (${bookContext.publishedYear || 'year unknown'}).`
      : '',
    excerpt ? `Accessible excerpt provided by the user:\n"""${excerpt.slice(0, 2000)}"""` : '',
  ]
    .filter(Boolean)
    .join('\n');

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
        messages: [
          { role: 'system', content: systemPrompt },
          ...history.slice(-6),
          { role: 'user', content: prompt },
        ],
      }),
    });
    if (!res.ok) throw new Error(`Ollama returned HTTP ${res.status}. Make sure Ollama is running at ${base}.`);
    const data = await res.json();
    return data.message?.content || 'No reply received.';
  }

  if (settings.aiProvider === 'gemini') {
    if (!settings.aiApiKey) throw new Error('Add your Google Gemini API key in Settings â†’ AI Assistant.');
    const model = settings.aiModel || 'gemini-2.0-flash';
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(settings.aiApiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [
            ...history.slice(-6).map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] })),
            { role: 'user', parts: [{ text: prompt }] },
          ],
        }),
      }
    );
    if (!res.ok) throw new Error(`Gemini API HTTP ${res.status}`);
    const data = await res.json();
    return data.candidates?.[0]?.content?.parts?.[0]?.text || 'No reply received.';
  }

  if (settings.aiProvider === 'openai') {
    if (!settings.aiApiKey) throw new Error('Add your OpenAI API key in Settings â†’ AI Assistant.');
    const model = settings.aiModel || 'gpt-4o-mini';
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${settings.aiApiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: systemPrompt },
          ...history.slice(-6),
          { role: 'user', content: prompt },
        ],
      }),
    });
    if (!res.ok) throw new Error(`OpenAI API HTTP ${res.status}`);
    const data = await res.json();
    return data.choices?.[0]?.message?.content || 'No reply received.';
  }

  throw new Error('Unknown AI provider.');
}
