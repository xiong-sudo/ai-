import { createClient } from '@supabase/supabase-js';

let cachedClient = null;

export function getSupabase() {
  const url = process.env.SUPABASE_URL || '';
  const anonKey = process.env.SUPABASE_ANON_KEY || '';

  if (!url || !anonKey) return null;

  if (!cachedClient) {
    cachedClient = createClient(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }

  return cachedClient;
}

/**
 * 保存起名历史。历史写入失败不应该中断本次起名结果返回，
 * 所以这里只返回 saved/error，由接口通过 done 事件告知前端。
 */
export async function saveHistory({ requirement, result, modelName }) {
  const supabase = getSupabase();

  if (!supabase) {
    return { saved: false, error: '缺少 SUPABASE_URL 或 SUPABASE_ANON_KEY，本次结果未写入历史记录' };
  }

  const { error } = await supabase.from('name_history').insert({
    user_requirement: requirement,
    name_result: result,
    model_name: modelName,
  });

  if (error) return { saved: false, error: error.message };
  return { saved: true, error: null };
}
