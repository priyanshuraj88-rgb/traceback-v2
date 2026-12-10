export function getToken() {
  try { return localStorage.getItem('token') || '' } catch { return '' }
}
export function setToken(token) {
  try { token ? localStorage.setItem('token', token) : localStorage.removeItem('token') } catch { /* storage blocked */ }
}

// Calls a backend function from api/rpc.js. The login token is sent with every call.
export async function call(fn, args) {
  let result
  try {
    const res = await fetch('/api/rpc', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fn, args: { ...args, token: getToken() } }),
    })
    result = await res.json()
  } catch {
    throw new Error('Could not reach the server. Check your internet and try again.')
  }
  if (result.error) throw new Error(result.error)
  return result.data
}

// Resizes phone photos (often 5 MB+) to a small JPEG, sent along with the report
export async function uploadPhoto(file) {
  const img = await createImageBitmap(file).catch(() => {
    throw new Error('This image type is not supported. Please use a JPG or PNG.')
  })
  const scale = Math.min(1, 900 / Math.max(img.width, img.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(img.width * scale)
  canvas.height = Math.round(img.height * scale)
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL('image/jpeg', 0.7)
}
