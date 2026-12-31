import 'server-only'
import { createClient } from '@supabase/supabase-js'
import { readOnlyPilotFetch } from './pilot'

// This client is only for public catalogue reads, even in the full site.
// The fetch guard rejects every mutation and every private table; the
// public database role remains subject to RLS and no user session is attached.
export function createPublicCatalogueClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !key) throw new Error('Missing public catalogue configuration')
  return createClient(url, key, {
    global: { fetch: readOnlyPilotFetch },
    auth: { autoRefreshToken: false, persistSession: false },
  })
}
