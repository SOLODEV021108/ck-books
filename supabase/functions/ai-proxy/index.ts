// ============================================================================
// CK BOOKS — Secure Serverless AI Proxy (Supabase Edge Function)
// Keeps GEMINI_API_KEY, NVIDIA_API_KEY, and OPENAI_API_KEY 100% SERVER-SIDE.
// Zero secrets are ever sent to browsers or committed to GitHub.
//
// Deploy with:
//   supabase secrets set GEMINI_API_KEY=... NVIDIA_API_KEY=...
//   supabase functions deploy ai-proxy
// ============================================================================

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS_HEADERS });
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'POST required' }), { status: 405, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } });
  }

  try {
    const { provider = 'nvidia', model, systemPrompt = '', messages = [] } = await req.json();

    if (provider === 'gemini') {
      const apiKey = Deno.env.get('GEMINI_API_KEY');
      if (!apiKey) throw new Error('GEMINI_API_KEY not set in Supabase secrets.');
      const targetModel = model || 'gemini-2.0-flash';
      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(targetModel)}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents: messages.map((m: { role: string; content: string }) => ({
              role: m.role === 'assistant' ? 'model' : 'user',
              parts: [{ text: m.content }],
            })),
          }),
        }
      );
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error?.message || `Gemini HTTP ${resp.status}`);
      return new Response(JSON.stringify({ reply: data.candidates?.[0]?.content?.parts?.[0]?.text || '' }), {
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }

    if (provider === 'nvidia') {
      const apiKey = Deno.env.get('NVIDIA_API_KEY');
      if (!apiKey) throw new Error('NVIDIA_API_KEY not set in Supabase secrets.');
      const resp = await fetch('https://integrate.api.nvidia.com/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({
          model: model || 'meta/llama-3.3-70b-instruct',
          messages: [{ role: 'system', content: systemPrompt }, ...messages],
          temperature: 0.6,
          max_tokens: 1024,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error?.message || `NVIDIA NIM HTTP ${resp.status}`);
      return new Response(JSON.stringify({ reply: data.choices?.[0]?.message?.content || '' }), {
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }

    if (provider === 'openai') {
      const apiKey = Deno.env.get('OPENAI_API_KEY');
      if (!apiKey) throw new Error('OPENAI_API_KEY not set in Supabase secrets.');
      const resp = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({
          model: model || 'gpt-4o-mini',
          messages: [{ role: 'system', content: systemPrompt }, ...messages],
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error?.message || `OpenAI HTTP ${resp.status}`);
      return new Response(JSON.stringify({ reply: data.choices?.[0]?.message?.content || '' }), {
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }

    throw new Error(`Unsupported provider: ${provider}`);
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err?.message || 'Server error' }), {
      status: 500,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    });
  }
});
