// Talks to the AI models through the app's own server (/api/chat), which holds the API keys.
const HISTORY = 20; // messages of context sent with each question

export class AIError extends Error {}

/**
 * @param {'gemini'|'qamar'} model
 * @param {{text: string, isUser: boolean, error?: boolean}[]} chat  conversation so far, ending with the new question
 * @returns {Promise<string>} the answer (may be empty)
 */
export async function askAI(model, chat) {
  const messages = chat
    .filter((m) => !m.error) // error notices are not part of the conversation
    .slice(-HISTORY)
    .map((m) => ({ role: m.isUser ? 'user' : 'assistant', content: m.text }));
  // Gemini needs the conversation to start with a user turn.
  while (messages.length && messages[0].role !== 'user') messages.shift();

  let res;
  try {
    res = await fetch('api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, messages }),
    });
  } catch {
    throw new AIError('Network error');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new AIError(data.error || `HTTP ${res.status}`);
  return data.text ?? '';
}
