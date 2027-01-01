// Stands in for the AI provider during end-to-end tests, which never call the real one.
import { createServer } from 'node:http';

const empty = { emergency: false, medicalQuestion: false, aboutSomeoneElse: false, title: null, dose: null, times: [], date: null, time: null, place: null, count: null, amountPesos: null, weekly: false };

createServer((request, response) => {
  if (request.method === 'GET') return response.end('ok');
  let body = '';
  request.on('data', (chunk) => (body += chunk));
  request.on('end', () => {
    const message = JSON.stringify(JSON.parse(body).messages);
    const meals = { meals: [
      { name: 'Tinola', ingredients: ['chicken', 'ginger'], estimatedPesos: 180, steps: 'Simmer.' },
      { name: 'Kare-kare', ingredients: ['peanut butter'], estimatedPesos: 250, steps: 'Simmer.' },
    ] };
    const reading = message.includes('dailyBudgetPesos') ? meals : /double/i.test(message)
      ? { ...empty, kind: 'none', medicalQuestion: true }
      : { ...empty, kind: 'errand', title: 'Sundo kay Miguel', date: '2027-03-05' };
    const slow = /slow/i.test(message) ? 3000 : 0;
    setTimeout(() => {
      response.setHeader('content-type', 'application/json');
      response.end(JSON.stringify({
        id: 'msg_fake', type: 'message', role: 'assistant', model: 'claude-opus-5-6',
        content: [{ type: 'text', text: JSON.stringify(reading) }], stop_reason: 'end_turn',
        usage: { input_tokens: 1, output_tokens: 1 },
      }));
    }, slow);
  });
}).listen(3199);
