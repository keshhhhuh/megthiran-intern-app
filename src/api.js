import AsyncStorage from '@react-native-async-storage/async-storage';
const URL = process.env.EXPO_PUBLIC_API_URL, KEY = process.env.EXPO_PUBLIC_API_KEY;
const H = { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' };
const day = n => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
const seed = {
  tasks: [
    { id: 1, title: 'Set up project repo', description: 'Create a GitHub repo and push the starter code.', deadline: day(2), status: 'pending' },
    { id: 2, title: 'Build login screen', description: 'Email + password with validation.', deadline: day(5), status: 'pending' },
    { id: 3, title: 'Weekly report', description: 'Summarise your progress in 5 lines.', deadline: day(7), status: 'pending' },
  ],
  announcements: [{ id: 1, title: 'Welcome interns', body: 'Daily standup at 10:00. Share blockers early.', created_at: new Date().toISOString() }],
};
const get = async k => JSON.parse((await AsyncStorage.getItem(k)) || 'null');
const set = (k, v) => AsyncStorage.setItem(k, JSON.stringify(v));

// GET with offline cache. Returns {data, offline}
export async function load(table) {
  if (!URL) {
    let d = await get(table);
    if (!d) { d = seed[table] || []; await set(table, d); }
    return { data: d, offline: false };
  }
  try {
    const r = await fetch(`${URL}/${table}?select=*&order=created_at.desc`, { headers: H });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const data = await r.json(); await set(table, data);
    return { data, offline: false };
  } catch (e) {
    const c = await get(table);
    if (c) return { data: c, offline: true };
    throw e;
  }
}

async function apply({ m, table, id, body }) {
  if (!URL) {
    const l = (await get(table)) || seed[table] || [];
    return set(table, m === 'POST' ? [{ id: Date.now(), created_at: new Date().toISOString(), ...body }, ...l]
      : l.map(x => (x.id === id ? { ...x, ...body } : x)));
  }
  const r = await fetch(`${URL}/${table}${id ? `?id=eq.${id}` : ''}`, { method: m, headers: H, body: JSON.stringify(body) });
  if (!r.ok) throw new Error('HTTP ' + r.status);
}
// Write; if it fails (offline) it is queued. Returns true when sent now.
export async function send(op) {
  try { await apply(op); return true; }
  catch { await set('queue', [...((await get('queue')) || []), op]); return false; }
}
// Flush queued writes (called when internet returns)
export async function sync() {
  const q = (await get('queue')) || [], left = [];
  for (const op of q) { try { await apply(op); } catch { left.push(op); } }
  await set('queue', left); return q.length - left.length;
}
export const getUsers = async () => (await get('users')) || [];
export const saveUsers = u => set('users', u);

// AI: calls your LLM endpoint if set, otherwise a local planner.
export async function aiPlan(tasks) {
  const todo = tasks.filter(t => t.status !== 'submitted').sort((a, b) => a.deadline.localeCompare(b.deadline));
  if (process.env.EXPO_PUBLIC_AI_URL) {
    const r = await fetch(process.env.EXPO_PUBLIC_AI_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ tasks: todo }) });
    if (!r.ok) throw new Error('AI service error');
    return (await r.json()).plan;
  }
  if (!todo.length) return 'All tasks are submitted. Nice work!';
  return todo.map((t, i) => `Day ${i + 1}: ${t.title}\n   Due ${t.deadline}. Start with: ${(t.description || '').split('.')[0]}.`).join('\n\n');
}
