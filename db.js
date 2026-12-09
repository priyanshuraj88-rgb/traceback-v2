// Talks to the Upstash Redis database that you connect in Vercel (Storage tab).
// Vercel adds the URL and token automatically; nothing to copy.
const env = (...endings) => {
  const name = Object.keys(process.env).find((k) => endings.some((e) => k.endsWith(e)))
  return name && process.env[name]
}

export async function redis(...command) {
  const url = env('KV_REST_API_URL', 'UPSTASH_REDIS_REST_URL')
  const token = env('KV_REST_API_TOKEN', 'UPSTASH_REDIS_REST_TOKEN')
  if (!url || !token) throw new Error('NOT_CONNECTED')
  const res = await fetch(url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(command),
  })
  const data = await res.json()
  if (data.error) throw new Error(data.error)
  return data.result
}
