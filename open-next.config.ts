import { defineCloudflareConfig } from '@opennextjs/cloudflare'

// No paid bindings or cross-request data cache. Supabase remains authoritative;
// checkout and inventory cannot depend on stale cache entries.
export default defineCloudflareConfig({})
