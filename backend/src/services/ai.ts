import { faqReply } from './faq';

const LANG: Record<string, string> = { en: 'English', kn: 'Kannada', hi: 'Hindi' };

export async function answer(message: string, lang: string, user: any, history: { role: string; text: string }[]) {
  const key = process.env.ANTHROPIC_API_KEY;
  if (key) {
    try {
      const system = `You are Citris Assistant, a helpful assistant inside the Citris Banking customer app. Reply in ${LANG[lang] || 'English'}, briefly (under 120 words). Cover balances, UPI, NEFT, RTGS, IMPS, FD, RD, loans, cards, statements, security and support. The user's account balance is INR ${user.account.balance}. Never ask for OTPs, PINs, CVVs or passwords; warn users never to share them. Do not give personalised investment or legal advice.`;
      const messages = [...history.slice(-8), { role: 'user', text: message }].map(m => ({ role: m.role === 'ai' ? 'assistant' : 'user', content: m.text }));
      const r = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
        body: JSON.stringify({ model: process.env.CLAUDE_MODEL || 'claude-sonnet-4-5', max_tokens: 500, system, messages }),
      });
      if (!r.ok) throw new Error('AI API status ' + r.status);
      const j: any = await r.json();
      const text = (j.content || []).filter((c: any) => c.type === 'text').map((c: any) => c.text).join('\n').trim();
      if (text) return { reply: text, source: 'ai' };
    } catch (e) { console.warn('AI API failed, using local FAQ:', (e as Error).message); }
  }
  return { reply: faqReply(message, lang, user.account.balance), source: 'faq' };
}
