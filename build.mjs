// Build script for Vercel. All project files sit in one place on GitHub, so this first
// arranges them into folders, builds the React site, and then packages the backend.
// It uses Vercel's "Build Output API" (the .vercel/output folder).
import { execSync } from 'node:child_process'
import { copyFileSync, cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'

const layout = {
  'src': ['main.jsx', 'App.jsx', 'auth.jsx', 'api.js', 'components.jsx', 'utils.js', 'styles.css'],
  'src/pages': ['Home.jsx', 'Report.jsx', 'Item.jsx', 'Manage.jsx', 'Mine.jsx', 'Admin.jsx', 'Poster.jsx', 'Login.jsx'],
  'public': ['favicon.svg'],
  'api': ['rpc.js', 'photo.js'],
  'lib': ['db.js'],
  '.': ['index.html', 'vite.config.js'],
}

function copy(from, to) {
  mkdirSync(dirname(to), { recursive: true })
  copyFileSync(from, to)
}

// 1. Arrange the files
rmSync('.work', { recursive: true, force: true })
for (const [folder, files] of Object.entries(layout)) {
  for (const file of files) {
    if (!existsSync(file)) throw new Error(`Missing file on GitHub: ${file}`)
    copy(file, `.work/${folder}/${file}`)
  }
}

// 2. Build the React website
execSync('npx vite build .work --config .work/vite.config.js', { stdio: 'inherit' })

// 3. Put the website and the two backend functions where Vercel expects them
const out = '.vercel/output'
rmSync(out, { recursive: true, force: true })
cpSync('.work/dist', `${out}/static`, { recursive: true })

for (const name of ['rpc', 'photo']) {
  const dir = `${out}/functions/api/${name}.func`
  copy(`.work/api/${name}.js`, `${dir}/api/${name}.js`)
  copy('.work/lib/db.js', `${dir}/lib/db.js`)
  writeFileSync(`${dir}/package.json`, JSON.stringify({ type: 'module' }))
  writeFileSync(`${dir}/.vc-config.json`, JSON.stringify({
    runtime: 'nodejs22.x', handler: `api/${name}.js`, launcherType: 'Nodejs', shouldAddHelpers: true,
  }))
}

writeFileSync(`${out}/config.json`, JSON.stringify({
  version: 3,
  routes: [{ handle: 'filesystem' }, { src: '/.*', dest: '/index.html' }],
}))
