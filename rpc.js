// The backend. The website sends { fn, args } here and one of the functions below runs.
import { createHash, randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto'
import { redis } from '../lib/db.js'

class UserError extends Error {}
const fail = (message) => { throw new UserError(message) }
const clean = (value) => String(value ?? '').trim()

function text(value, min, max, label) {
  const s = clean(value)
  if (s.length < min || s.length > max) fail(`${label} must be ${min} to ${max} characters.`)
  return s
}

function checkUsn(v) {
  const usn = clean(v).toUpperCase()
  if (!/^[A-Z0-9]{5,15}$/.test(usn)) fail('Please enter a valid USN.')
  return usn
}
function checkPhone(v) {
  const phone = clean(v)
  if (!/^[6-9][0-9]{9}$/.test(phone)) fail('Please enter a valid 10-digit mobile number.')
  return phone
}
// The password is the date of birth, written dd/mm/yyyy
function checkDob(v) {
  const m = clean(v).replace(/[-.\s]/g, '/').match(/^(\d{2})\/(\d{2})\/(\d{4})$/)
  if (!m) fail('Date of birth must look like 25/12/2004.')
  const [d, mo, y] = [Number(m[1]), Number(m[2]), Number(m[3])]
  const date = new Date(Date.UTC(y, mo - 1, d))
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== mo - 1 || date.getUTCDate() !== d || y < 1950 || date > new Date()) {
    fail('Please enter a valid date of birth.')
  }
  return `${m[1]}/${m[2]}/${m[3]}`
}

// PINs are never stored as plain text
function hashPin(pin, salt = randomBytes(16).toString('hex')) {
  return `${salt}:${scryptSync(pin, salt, 32).toString('hex')}`
}
function pinMatches(pin, stored) {
  const salt = stored.split(':')[0]
  return timingSafeEqual(Buffer.from(hashPin(pin, salt)), Buffer.from(stored))
}

// Counts events in a time window, used to stop spam and guessing
async function count(key, seconds) {
  const n = await redis('INCR', key)
  if (n === 1) await redis('EXPIRE', key, seconds)
  return n
}

// ---------- Accounts and login sessions ----------
const publicUser = ({ name, usn, phone }) => ({ name, usn, phone })
const sessionKey = (token) => `session:${createHash('sha256').update(clean(token)).digest('hex')}`

async function startSession(user) {
  const token = randomBytes(32).toString('hex')
  await redis('SET', sessionKey(token), user.usn, 'EX', 30 * 24 * 3600)
  return { token, user: publicUser(user) }
}
async function currentUser(token) {
  if (!clean(token)) return null
  const usn = await redis('GET', sessionKey(token))
  const raw = usn && (await redis('HGET', 'users', usn))
  return raw ? JSON.parse(raw) : null
}
async function requireUser(token) {
  const user = await currentUser(token)
  if (!user) fail('Please log in first.')
  return user
}

async function load(id) {
  const raw = await redis('HGET', 'items', clean(id))
  return raw ? JSON.parse(raw) : null
}
const save = (item) => redis('HSET', 'items', item.id, JSON.stringify(item))
const loadAll = async () => (await redis('HVALS', 'items'))
  .map((raw) => JSON.parse(raw))
  .sort((a, b) => b.created_at.localeCompare(a.created_at))

// Stops two people from changing the same report at the same moment
async function locked(id, work) {
  const key = `lock:${id}`
  for (let i = 0; !(await redis('SET', key, '1', 'NX', 'EX', 10)); i++) {
    if (i > 20) fail('The server is busy. Please try again.')
    await new Promise((r) => setTimeout(r, 150))
  }
  try { return await work() } finally { await redis('DEL', key) }
}

// Public details only: no name, USN, phone or PIN
const publicItem = ({ id, type, title, category, description, location, event_date, photo_url, status, created_at }) =>
  ({ id, type, title, category, description, location, event_date, photo_url, status, created_at })

// Runs work(item) only if the PIN is correct. 5 wrong tries = 15 minute wait.
function withPin(id, pin, work) {
  return locked(id, async () => {
    const item = await load(id)
    if (!item) fail('This report no longer exists.')
    const key = `pinfail:${item.id}`
    if ((await count(key, 900)) > 5) fail('Too many wrong tries. Wait 15 minutes.')
    if (!pinMatches(clean(pin), item.pin_hash)) fail('Wrong PIN.')
    await redis('DEL', key)
    return work(item)
  })
}

async function remove(item) {
  await redis('HDEL', 'items', item.id)
  await redis('DEL', `photo:${item.id}`)
  for (const claim of item.claims) await redis('HDEL', 'claims', claim.id)
}

async function checkAdmin(password, ip) {
  if (!process.env.ADMIN_PASSWORD) fail('Admin is not set up. Add ADMIN_PASSWORD in Vercel.')
  const key = `adminfail:${ip}`
  if (Number(await redis('GET', key)) >= 5) fail('Too many wrong tries. Wait 15 minutes.')
  if (password !== process.env.ADMIN_PASSWORD) {
    await count(key, 900)
    fail('Wrong admin password.')
  }
}

const functions = {
  async list_items() {
    return (await loadAll()).slice(0, 500).map(publicItem)
  },

  async get_item({ p_id, token }) {
    const item = await load(p_id)
    if (!item) return null
    const user = await currentUser(token)
    return { ...publicItem(item), mine: Boolean(user && user.usn === item.usn) }
  },

  async register({ p }, ip) {
    if ((await count(`reg:${ip}`, 3600)) > 10) fail('Too many sign-ups from this network. Try again later.')
    const usn = checkUsn(p.usn)
    const phone = checkPhone(p.phone)
    const dob = checkDob(p.dob)
    const user = { usn, phone, name: text(p.name, 2, 60, 'Name'), pass_hash: hashPin(dob), created_at: new Date().toISOString() }
    if (!(await redis('HSETNX', 'users', usn, JSON.stringify(user)))) fail('This USN is already registered. Please log in.')
    if (!(await redis('HSETNX', 'phones', phone, usn))) {
      await redis('HDEL', 'users', usn)
      fail('This mobile number is already linked to another account.')
    }
    return startSession(user)
  },

  async login({ p }, ip) {
    const usn = checkUsn(p.usn)
    const phone = checkPhone(p.phone)
    const dob = checkDob(p.dob)
    const userKey = `loginfail:${usn}`
    const ipKey = `loginip:${ip}`
    if (Number(await redis('GET', userKey)) >= 5 || Number(await redis('GET', ipKey)) >= 30) fail('Too many wrong tries. Wait 15 minutes.')
    const raw = await redis('HGET', 'users', usn)
    const user = raw ? JSON.parse(raw) : null
    const passwordOk = pinMatches(dob, user ? user.pass_hash : hashPin('00/00/0000')) // same work either way
    if (!user || !passwordOk || user.phone !== phone) {
      await count(userKey, 900)
      await count(ipKey, 900)
      fail('USN, mobile number or date of birth is incorrect.')
    }
    await redis('DEL', userKey)
    return startSession(user)
  },

  async me({ token }) {
    const user = await currentUser(token)
    return user && publicUser(user)
  },

  async logout({ token }) {
    if (clean(token)) await redis('DEL', sessionKey(token))
    return { ok: true }
  },

  // Everything the logged-in user has reported or requested
  async my_activity({ token }) {
    const user = await requireUser(token)
    const items = await loadAll()
    const reports = items.filter((i) => i.usn === user.usn).map(publicItem)
    const claims = items.flatMap((i) => i.claims.filter((c) => c.usn === user.usn).map((c) => ({
      id: c.id, item_id: i.id, title: i.title, status: c.status,
      contact_name: c.status === 'approved' ? i.reporter_name : null,
      contact_phone: c.status === 'approved' ? i.phone : null,
    })))
    return { user: publicUser(user), reports, claims }
  },

  async create_item({ p, token }) {
    const user = await requireUser(token)
    const pin = clean(p.pin)
    if (!/^[0-9]{6}$/.test(pin)) fail('PIN must be exactly 6 digits.')
    if (!['lost', 'found'].includes(p.type)) fail('Choose lost or found.')
    const todayInIndia = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
    if (!/^\d{4}-\d{2}-\d{2}$/.test(p.event_date) || p.event_date > todayInIndia) fail('Please enter a valid date.')

    const photo = clean(p.photo_url)
    if (photo && (!photo.startsWith('data:image/jpeg;base64,') || photo.length > 600000)) fail('Photo is too large or not supported.')

    const id = randomUUID()
    const item = {
      id,
      type: p.type,
      title: text(p.title, 3, 80, 'Title'),
      category: text(p.category, 2, 40, 'Category'),
      description: text(p.description, 0, 600, 'Description'),
      location: text(p.location, 2, 80, 'Place'),
      event_date: p.event_date,
      photo_url: photo ? `/api/photo?id=${id}` : '',
      status: 'open',
      reporter_name: user.name,
      usn: user.usn,
      phone: user.phone,
      pin_hash: hashPin(pin),
      claims: [],
      created_at: new Date().toISOString(),
    }
    if ((await count(`rate:${user.usn}`, 3600)) > 5) fail('Too many reports from your account. Try again in an hour.')
    if (photo) await redis('SET', `photo:${id}`, photo.split(',')[1])
    await save(item)
    return { id }
  },

  manage_item({ p_id, p_pin }) {
    return withPin(p_id, p_pin, (item) => ({ item: publicItem(item), claims: item.claims }))
  },

  update_item({ p_id, p_pin, p }) {
    return withPin(p_id, p_pin, async (item) => {
      if (p.title !== undefined) item.title = text(p.title, 3, 80, 'Title')
      if (p.location !== undefined) item.location = text(p.location, 2, 80, 'Place')
      if (p.description !== undefined) item.description = text(p.description, 0, 600, 'Description')
      if (['open', 'returned'].includes(p.status)) item.status = p.status
      await save(item)
      return { ok: true }
    })
  },

  delete_item({ p_id, p_pin }) {
    return withPin(p_id, p_pin, async (item) => {
      await remove(item)
      return { ok: true }
    })
  },

  set_claim_status({ p_id, p_pin, p_claim, p_status }) {
    return withPin(p_id, p_pin, async (item) => {
      const claim = item.claims.find((c) => c.id === p_claim)
      if (!claim || !['approved', 'rejected'].includes(p_status)) fail('Request not found.')
      claim.status = p_status
      await save(item)
      return { ok: true }
    })
  },

  async create_claim({ p_item, p, token }) {
    const user = await requireUser(token)
    return locked(p_item, async () => {
      const item = await load(p_item)
      if (!item || item.status !== 'open') fail('This item is no longer open.')
      if (item.usn === user.usn) fail('You cannot send a request on your own report.')
      const claim = {
        id: randomUUID(),
        name: user.name,
        usn: user.usn,
        phone: user.phone,
        message: text(p.message, 5, 500, 'Message'),
        status: 'pending',
        created_at: new Date().toISOString(),
      }
      if (item.claims.filter((c) => c.usn === claim.usn).length >= 3) fail('You have already sent 3 requests for this item.')
      item.claims.unshift(claim)
      await save(item)
      await redis('HSET', 'claims', claim.id, item.id)
      return { id: claim.id }
    })
  },

  // The reporter's contact is revealed only after approval
  async get_claim({ p_claim }) {
    const itemId = await redis('HGET', 'claims', clean(p_claim))
    const item = itemId && (await load(itemId))
    const claim = item?.claims.find((c) => c.id === p_claim)
    if (!claim) return null
    const approved = claim.status === 'approved'
    return {
      status: claim.status, item_id: item.id, title: item.title,
      contact_name: approved ? item.reporter_name : null,
      contact_phone: approved ? item.phone : null,
    }
  },

  async admin_list({ p_password }, ip) {
    await checkAdmin(p_password, ip)
    const items = await loadAll()
    const users = (await redis('HVALS', 'users')).map((raw) => publicUser(JSON.parse(raw)))
    return { items: items.map((i) => ({ ...publicItem(i), reporter_name: i.reporter_name, usn: i.usn, phone: i.phone })), users }
  },

  // Lets a student start again, for example after typing a wrong date of birth
  async admin_delete_user({ p_password, p_usn }, ip) {
    await checkAdmin(p_password, ip)
    const usn = checkUsn(p_usn)
    const raw = await redis('HGET', 'users', usn)
    if (raw) {
      await redis('HDEL', 'users', usn)
      await redis('HDEL', 'phones', JSON.parse(raw).phone)
    }
    return { ok: true }
  },

  async admin_delete({ p_password, p_id }, ip) {
    await checkAdmin(p_password, ip)
    const item = await load(p_id)
    if (item) await remove(item)
    return { ok: true }
  },
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Use POST.' })
  try {
    const { fn, args = {} } = req.body || {}
    if (!Object.hasOwn(functions, fn)) return res.status(400).json({ error: 'Unknown request.' })
    const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0]
    res.status(200).json({ data: (await functions[fn](args, ip)) ?? null })
  } catch (err) {
    if (err instanceof UserError) return res.status(200).json({ error: err.message })
    console.error(err)
    res.status(500).json({
      error: err.message === 'NOT_CONNECTED'
        ? 'Database not connected yet. Connect it in Vercel > Storage, then Redeploy.'
        : 'Something went wrong on the server. Please try again.',
    })
  }
}
