import { createClient } from '@supabase/supabase-js';

const headers = { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const reply = (statusCode, body) => ({ statusCode, headers, body: JSON.stringify(body) });
const domain = 'academy.local';

export async function handler(event) {
  if (event.httpMethod === 'OPTIONS') return { statusCode: 204, headers, body: '' };
  if (event.httpMethod !== 'POST') return reply(405, { error: 'Method not allowed' });
  const url = process.env.SUPABASE_URL;
  const anon = process.env.SUPABASE_ANON_KEY;
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !anon || !service) return reply(500, { error: 'Supabase server sazlamalary doly däl.' });
  const auth = event.headers.authorization || event.headers.Authorization || '';
  if (!auth.startsWith('Bearer ')) return reply(401, { error: 'Giriş tassyklamasy ýok.' });
  const adminClient = createClient(url, service);
  const userClient = createClient(url, anon, { global: { headers: { Authorization: auth } } });
  const { data: { user }, error: authError } = await userClient.auth.getUser();
  if (authError || !user) return reply(401, { error: 'Giriş tassyklamasy nädogry.' });
  const { data: actor } = await adminClient.from('profiles').select('role, active').eq('id', user.id).single();
  if (!actor || actor.role !== 'admin' || !actor.active) return reply(403, { error: 'Diňe admin okuwçy döredip biler.' });
  let input;
  try { input = JSON.parse(event.body || '{}'); } catch { return reply(400, { error: 'Maglumat görnüşi nädogry.' }); }
  const username = String(input.username || '').trim().toLowerCase();
  const password = String(input.password || '');
  const display_name = String(input.display_name || '').trim();
  if (!/^[a-z0-9._-]{3,24}$/.test(username)) return reply(400, { error: 'Login 3–24 nyşan bolmaly; latyn harplary we sanlar ulanyň.' });
  if (password.length < 8) return reply(400, { error: 'Parol azyndan 8 nyşan bolmaly.' });
  if (!display_name) return reply(400, { error: 'Okuwçynyň adyny giriziň.' });
  const { data, error } = await adminClient.auth.admin.createUser({ email: `${username}@${domain}`, password, email_confirm: true, user_metadata: { username, display_name } });
  if (error) return reply(400, { error: error.message.includes('already') ? 'Bu login eýýäm ulanylýar.' : error.message });
  const { error: profileError } = await adminClient.from('profiles').upsert({ id: data.user.id, username, display_name, role: 'student', active: true });
  if (profileError) {
    await adminClient.auth.admin.deleteUser(data.user.id);
    return reply(500, { error: 'Okuwçy profili döredilmedi.' });
  }
  return reply(200, { ok: true, username });
}
