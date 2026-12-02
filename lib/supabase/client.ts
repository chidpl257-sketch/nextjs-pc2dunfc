import { createBrowserClient } from '@supabase/ssr';

/** Browser-side Supabase client. Uses only the public/publishable key. */
export function createClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    throw new Error(
      'Thiếu NEXT_PUBLIC_SUPABASE_URL hoặc NEXT_PUBLIC_SUPABASE_ANON_KEY trong .env.local. ' +
        'Hãy kiểm tra tên biến và khởi động lại Next.js.'
    );
  }

  return createBrowserClient(url, key);
}
