import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { isReadOnlyPilot, readOnlyPilotFetch } from './pilot'

export async function createClient() {
  const cookieStore = await cookies()

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      ...(isReadOnlyPilot() ? { global: { fetch: readOnlyPilotFetch } } : {}),
      cookies: {
        getAll() {
          return isReadOnlyPilot() ? [] : cookieStore.getAll()
        },
        setAll(cookiesToSet: Array<{ name: string; value: string; options?: CookieOptions }>) {
          if (isReadOnlyPilot()) return
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            )
          } catch {
            // Server Component — read-only context
          }
        },
      },
    }
  )
}
