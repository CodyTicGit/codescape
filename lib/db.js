import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

const supabase =
  supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;

export async function getPlayerSave(username) {
  if (!supabase) throw new Error('Supabase env vars not configured');

  const { data, error } = await supabase
    .from('saves')
    .select('username, state_json, code, updated_at')
    .eq('username', username)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) return null;

  return {
    username: data.username,
    state: data.state_json,
    code: data.code,
    updatedAt: data.updated_at,
  };
}

export async function upsertPlayerSave({ username, state, code, totalLevel, gp }) {
  if (!supabase) throw new Error('Supabase env vars not configured');

  const { error: saveErr } = await supabase.from('saves').upsert(
    {
      username,
      state_json: state,
      code,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'username' }
  );
  if (saveErr) throw new Error(saveErr.message);

  // Keep highest total_level and gp on the leaderboard
  const { data: existing } = await supabase
    .from('leaderboard')
    .select('total_level, gp')
    .eq('username', username)
    .maybeSingle();

  const bestLevel = Math.max(existing?.total_level || 0, totalLevel);
  const bestGp = Math.max(existing?.gp || 0, gp);

  const { error: lbErr } = await supabase.from('leaderboard').upsert(
    {
      username,
      total_level: bestLevel,
      gp: bestGp,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'username' }
  );
  if (lbErr) throw new Error(lbErr.message);
}

export async function getTopLeaderboard(limit = 15) {
  if (!supabase) return [];

  const { data, error } = await supabase
    .from('leaderboard')
    .select('username, total_level, gp, updated_at')
    .order('total_level', { ascending: false })
    .order('gp', { ascending: false })
    .limit(limit);

  if (error) throw new Error(error.message);
  return data || [];
}