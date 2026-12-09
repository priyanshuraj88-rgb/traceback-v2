// Sends the photo of one report
import { redis } from '../lib/db.js'

export default async function handler(req, res) {
  const photo = await redis('GET', `photo:${req.query.id}`).catch(() => null)
  if (!photo) return res.status(404).end()
  res.setHeader('Content-Type', 'image/jpeg')
  res.setHeader('Cache-Control', 'public, max-age=3600')
  res.status(200).send(Buffer.from(photo, 'base64'))
}
