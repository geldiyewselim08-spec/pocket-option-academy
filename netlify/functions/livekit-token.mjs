import { createClient } from '@supabase/supabase-js';
import { AccessToken } from 'livekit-server-sdk';

const headers = { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const reply = (statusCode, body) => ({ statusCode, headers, body: JSON.stringify(body) });

export async function handler(event) {
  if (event.httpMethod === 'OPTIONS') return { statusCode: 204, headers, body: '' };
  if (event.httpMethod !== 'POST') return reply(405, { error: 'Method not allowed' });
  const { SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, LIVEKIT_URL, LIVEKIT_API_KEY, LIVEKIT_API_SECRET } = process.env;
  if (![SUPABASE_URL,SUPABASE_ANON_KEY,SUPABASE_SERVICE_ROLE_KEY,LIVEKIT_URL,LIVEKIT_API_KEY,LIVEKIT_API_SECRET].every(Boolean)) return reply(500, { error: 'LIVE hyzmatynyň açarlary sazlanmady.' });
  const auth = event.headers.authorization || event.headers.Authorization || '';
  if (!auth.startsWith('Bearer ')) return reply(401, { error: 'Giriş tassyklamasy ýok.' });
  const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
  const userClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { global: { headers: { Authorization: auth } } });
  const { data: { user }, error } = await userClient.auth.getUser();
  if (error || !user) return reply(401, { error: 'Hasabyňyza täzeden giriň.' });
  const { data: profile } = await admin.from('profiles').select('username, display_name, role, active').eq('id',user.id).single();
  if (!profile || !profile.active) return reply(403, { error: 'Bu hasap işjeň däl.' });
  const token = new AccessToken(LIVEKIT_API_KEY, LIVEKIT_API_SECRET, { identity: profile.username, name: profile.display_name || profile.username, ttl: '2h' });
  token.addGrant({ roomJoin: true, room: 'pocket-option-academy-live', canPublish: true, canSubscribe: true, canPublishData: true });
  return reply(200, { token: await token.toJwt(), url: LIVEKIT_URL });
}
