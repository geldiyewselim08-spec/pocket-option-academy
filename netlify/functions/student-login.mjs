import { createClient } from '@supabase/supabase-js';

const headers = {
  'Content-Type': 'application/json',
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
};
const reply = (statusCode, body) => ({ statusCode, headers, body: JSON.stringify(body) });

export async function handler(event) {
  if (event.httpMethod === 'OPTIONS') return { statusCode: 204, headers, body: '' };
  if (event.httpMethod !== 'POST') return reply(405, { error: 'Method not allowed' });

  const { SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY } = process.env;
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY || !SUPABASE_SERVICE_ROLE_KEY) {
    return reply(500, { error: 'Giriş hyzmatynyň serwer sazlamasy doly däl.' });
  }

  let input;
  try { input = JSON.parse(event.body || '{}'); } catch { return reply(400, { error: 'Maglumat nädogry.' }); }
  const username = String(input.username || '').trim().toLowerCase();
  const password = String(input.password || '');
  if (!/^[a-z0-9._-]{3,24}$/.test(username) || !password) {
    return reply(401, { error: 'Login ýa-da parol nädogry, ýa-da hasap işjeň däl.' });
  }

  try {
    const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
      auth: { autoRefreshToken: false, persistSession: false }
    });
    const auth = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { autoRefreshToken: false, persistSession: false }
    });
    const { data: profile, error: profileError } = await admin
      .from('profiles').select('id, active').eq('username', username).maybeSingle();
    if (profileError || !profile || !profile.active) {
      return reply(401, { error: 'Login ýa-da parol nädogry, ýa-da hasap işjeň däl.' });
    }
    const { data: userData, error: userError } = await admin.auth.admin.getUserById(profile.id);
    const email = userData?.user?.email;
    if (userError || !email) return reply(401, { error: 'Login ýa-da parol nädogry, ýa-da hasap işjeň däl.' });

    const { data, error } = await auth.auth.signInWithPassword({ email, password });
    if (error || !data.session) return reply(401, { error: 'Login ýa-da parol nädogry, ýa-da hasap işjeň däl.' });
    return reply(200, { session: {
      access_token: data.session.access_token,
      refresh_token: data.session.refresh_token
    }});
  } catch {
    return reply(500, { error: 'Giriş wagtynda serwer ýalňyşlygy boldy.' });
  }
}
