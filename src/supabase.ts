import { createClient } from '@supabase/supabase-js';

const supabaseUrl = (import.meta as any).env.VITE_SUPABASE_URL;
const supabaseAnonKey = (import.meta as any).env.VITE_SUPABASE_ANON_KEY;

// Per-key in-memory async mutex queue to serialize concurrent auth/token operations
// within the tab without triggering NavigatorLockAcquireTimeoutError inside iframes.
const inProcessLocks = new Map<string, Promise<unknown>>();

async function inProcessLock<R>(
  name: string,
  _acquireTimeout: number,
  fn: () => Promise<R>
): Promise<R> {
  const previous = inProcessLocks.get(name) ?? Promise.resolve();
  let release!: () => void;
  const current = new Promise<void>((resolve) => {
    release = resolve;
  });
  const chained = previous.then(() => current);
  inProcessLocks.set(name, chained);

  await previous;
  try {
    return await fn();
  } finally {
    release();
    if (inProcessLocks.get(name) === chained) {
      inProcessLocks.delete(name);
    }
  }
}

export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder-key',
  {
    auth: {
      flowType: 'implicit',
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      lock: inProcessLock,
    },
  }
);
