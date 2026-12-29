export interface DictionaryResult {
  word: string;
  phonetic?: string;
  audioUrl?: string;
  meanings: { partOfSpeech: string; definitions: string[]; example?: string }[];
}

export async function lookupWord(word: string): Promise<DictionaryResult> {
  const clean = word.trim().toLowerCase().replace(/[^a-z'-]/g, '');
  if (!clean) throw new Error('Select a single word to look up.');
  const res = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(clean)}`);
  if (!res.ok) throw new Error(`No dictionary entry found for "${clean}".`);
  const data = await res.json();
  const entry = data[0];
  const phoneticObj = (entry.phonetics || []).find((p: any) => p.audio) || (entry.phonetics || [])[0];
  return {
    word: entry.word || clean,
    phonetic: entry.phonetic || phoneticObj?.text || '',
    audioUrl: phoneticObj?.audio || '',
    meanings: (entry.meanings || []).slice(0, 3).map((m: any) => ({
      partOfSpeech: m.partOfSpeech,
      definitions: (m.definitions || []).slice(0, 2).map((d: any) => d.definition),
      example: (m.definitions || []).find((d: any) => d.example)?.example,
    })),
  };
}
