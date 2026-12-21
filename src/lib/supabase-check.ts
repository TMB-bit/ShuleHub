export async function checkSupabaseConnection(): Promise<boolean> {
  const url = import.meta.env.VITE_SUPABASE_URL?.trim()
  const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim()

  // Supabase haijawekwa: ruka Intro.
  if (!url || !key) return false

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 8000)

  try {
    const response = await fetch(
      `${url.replace(/\/$/, '')}/auth/v1/health`,
      {
        method: 'GET',
        headers: {
          apikey: key,
        },
        signal: controller.signal,
      },
    )

    return response.ok
  } catch {
    return false
  } finally {
    clearTimeout(timeout)
  }
}
