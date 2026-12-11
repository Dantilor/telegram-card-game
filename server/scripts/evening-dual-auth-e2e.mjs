#!/usr/bin/env node
/**
 * Isolated dual-auth + full playthrough for evening rooms.
 * Targets local API (default http://127.0.0.1:3001) + gnh_web_local seed users.
 * Never points at production.
 */
import crypto from 'node:crypto'

const API = (process.env.GNH_E2E_API_URL || 'http://127.0.0.1:3001').replace(/\/$/, '')
const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || process.env.BOT_TOKEN || '000000000:LOCAL-E2E-FAKE-TOKEN'
const DEV_SECRET = process.env.WEB_DEV_LOGIN_SECRET || 'local-e2e-dev-secret-not-for-prod'

const USERS = { free: 900001, premium1m: 900002, lifetime: 900003 }

function signInitData(userId) {
  const authDate = Math.floor(Date.now() / 1000)
  const user = JSON.stringify({ id: userId, first_name: 'TgTest' })
  const dataCheckString = [`auth_date=${authDate}`, `user=${user}`].sort().join('\n')
  const secret = crypto.createHmac('sha256', 'WebAppData').update(BOT_TOKEN).digest()
  const hash = crypto.createHmac('sha256', secret).update(dataCheckString).digest('hex')
  return `auth_date=${authDate}&user=${encodeURIComponent(user)}&hash=${hash}`
}

function parseSetCookie(res) {
  const raw = typeof res.headers.getSetCookie === 'function' ? res.headers.getSetCookie() : []
  const list = raw.length ? raw : [res.headers.get('set-cookie')].filter(Boolean)
  const jar = {}
  for (const line of list) {
    const [pair] = String(line).split(';')
    const i = pair.indexOf('=')
    if (i > 0) jar[pair.slice(0, i).trim()] = pair.slice(i + 1).trim()
  }
  return jar
}

async function request(path, { method = 'GET', headers = {}, body, cookieJar } = {}) {
  const hdrs = { ...headers }
  if (cookieJar && Object.keys(cookieJar).length) {
    hdrs.cookie = Object.entries(cookieJar).map(([k, v]) => `${k}=${v}`).join('; ')
  }
  if (body !== undefined) hdrs['content-type'] = 'application/json'
  const res = await fetch(`${API}${path}`, {
    method,
    headers: hdrs,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })
  const text = await res.text()
  let json = null
  try {
    json = text ? JSON.parse(text) : null
  } catch {
    json = { raw: text }
  }
  const set = parseSetCookie(res)
  if (cookieJar) Object.assign(cookieJar, set)
  return { status: res.status, json, jar: cookieJar, set }
}

function assert(cond, msg) {
  if (!cond) throw new Error(msg)
}

async function webLogin(telegramId, name) {
  const jar = {}
  const res = await request('/api/web/auth/dev-login', {
    method: 'POST',
    body: { telegramId, secret: DEV_SECRET, displayName: name },
    cookieJar: jar,
  })
  assert(res.status === 200, `dev-login ${telegramId}: ${res.status} ${JSON.stringify(res.json)}`)
  assert(jar.gnh_csrf, 'missing csrf')
  assert(jar.gnh_sid, 'missing sid')
  return jar
}

async function mystery(action, body, opts = {}) {
  return request('/api/games/new-year-mystery', {
    method: 'POST',
    body: { action, ...body },
    headers: opts.headers || {},
    cookieJar: opts.jar,
  })
}

async function snowflake(op, body, opts = {}) {
  return request(`/api/games/last-snowflake/${op}`, {
    method: 'POST',
    body,
    headers: opts.headers || {},
    cookieJar: opts.jar,
  })
}

async function section(title, fn) {
  process.stdout.write(`• ${title} ... `)
  await fn()
  console.log('OK')
}

const MYSTERY_ANSWERS = {
  1: [1],
  2: [0],
  3: [0, 2, 1],
}
const FINAL_VOTE = [3, 1, 3]

async function playMysteryToFinale(hostOpts, guestOpts) {
  const create = await mystery('create', { name: 'Host' }, hostOpts)
  assert(create.status === 200, `create ${create.status} ${JSON.stringify(create.json)}`)
  const code = create.json.code
  const hostToken = create.json.token

  const join = await mystery('join', { code, name: 'Guest' }, guestOpts)
  assert(join.status === 200, `join ${join.status} ${JSON.stringify(join.json)}`)
  const guestToken = join.json.token

  let host = await mystery('start', { code, token: hostToken, stage: -1 }, hostOpts)
  assert(host.status === 200, `start ${host.status}`)
  assert(host.json.stage === 0, `expected stage 0 got ${host.json.stage}`)

  for (let stage = 0; stage <= 3; stage += 1) {
    const hostBody =
      stage === 0
        ? { code, token: hostToken, stage, first: 0 }
        : { code, token: hostToken, stage, answers: MYSTERY_ANSWERS[stage] }
    const guestBody =
      stage === 0
        ? { code, token: guestToken, stage, first: 1 }
        : { code, token: guestToken, stage, answers: MYSTERY_ANSWERS[stage] }
    host = await mystery('ready', hostBody, hostOpts)
    assert(host.status === 200, `host ready stage ${stage}: ${host.status} ${JSON.stringify(host.json)}`)
    const g = await mystery('ready', guestBody, guestOpts)
    assert(g.status === 200, `guest ready stage ${stage}: ${g.status} ${JSON.stringify(g.json)}`)
    host = await mystery('state', { code, token: hostToken }, hostOpts)
    assert(host.json.stage === stage + 1, `after stage ${stage} expected ${stage + 1} got ${host.json.stage}`)
  }

  assert(host.json.stage === 4, 'expected verdict stage 4')
  host = await mystery('vote', { code, token: hostToken, stage: 4, answers: FINAL_VOTE }, hostOpts)
  assert(host.status === 200, `host vote ${host.status}`)
  const gVote = await mystery('vote', { code, token: guestToken, stage: 4, answers: FINAL_VOTE }, guestOpts)
  assert(gVote.status === 200, `guest vote ${gVote.status}`)
  assert(gVote.json.stage === 5, `finale stage expected 5 got ${gVote.json.stage}`)

  // reconnect / state after finale
  const again = await mystery('state', { code, token: guestToken }, guestOpts)
  assert(again.status === 200 && again.json.stage === 5, 'reconnect finale state')
  return { code, hostToken, guestToken }
}

function lsfView(res) {
  // create wraps { token, view }; other ops return the view object directly
  return res.json?.view ?? res.json
}

async function playSnowflakeToFinale(hostOpts, guestAOpts, guestBOpts) {
  const create = await snowflake('create', { name: 'Host', avatar: 'fox' }, hostOpts)
  assert(create.status === 200, `lsf create ${create.status} ${JSON.stringify(create.json)}`)
  const created = lsfView(create)
  const code = created.code
  const hostToken = create.json.token

  const a = await snowflake('join', { code, name: 'A', avatar: 'owl' }, guestAOpts)
  assert(a.status === 200, `lsf join A ${a.status} ${JSON.stringify(a.json)}`)
  const aToken = a.json.token
  const b = await snowflake('join', { code, name: 'B', avatar: 'bear' }, guestBOpts)
  assert(b.status === 200, `lsf join B ${b.status} ${JSON.stringify(b.json)}`)
  const bToken = b.json.token

  let host = await snowflake('start', { code, token: hostToken }, hostOpts)
  assert(host.status === 200, `lsf start ${host.status} ${JSON.stringify(host.json)}`)
  assert(lsfView(host).stage === 'round', `expected round got ${lsfView(host).stage}`)

  // Drive rounds until finished. Moves use action save|defend|attack (not amount).
  for (let i = 0; i < 80; i += 1) {
    const state = await snowflake('state', { code, token: hostToken }, hostOpts)
    assert(state.status === 200, `lsf state ${state.status}`)
    const view = lsfView(state)
    if (view.stage === 'finished') {
      const again = await snowflake('state', { code, token: aToken }, guestAOpts)
      assert(again.status === 200 && lsfView(again).stage === 'finished', 'lsf reconnect finale')
      return { code, hostToken }
    }
    if (view.stage === 'round') {
      for (const [token, opts] of [
        [hostToken, hostOpts],
        [aToken, guestAOpts],
        [bToken, guestBOpts],
      ]) {
        const st = await snowflake('state', { code, token }, opts)
        const v = lsfView(st)
        if (v.stage !== 'round') continue
        if (v.submitted) continue
        if (!(v.balance > 0)) continue
        const move = await snowflake('move', { code, token, action: 'save', round: v.round }, opts)
        assert(move.status === 200, `move ${move.status} ${JSON.stringify(move.json)}`)
      }
      continue
    }
    if (view.stage === 'results') {
      host = await snowflake('next', { code, token: hostToken }, hostOpts)
      assert(host.status === 200, `next ${host.status} ${JSON.stringify(host.json)}`)
      continue
    }
    throw new Error(`unexpected lsf stage ${view.stage}`)
  }
  throw new Error('snowflake did not finish in time')
}

async function main() {
  console.log(`Evening dual-auth E2E → ${API}`)
  const health = await request('/health')
  assert(health.status === 200 && health.json?.ok, 'API health')

  const webPremium = await webLogin(USERS.premium1m, 'WebPrem')
  const webFree = await webLogin(USERS.free, 'WebFree')
  const tgPremiumHeaders = { 'x-telegram-init-data': signInitData(USERS.lifetime) }
  const tgFreeHeaders = { 'x-telegram-init-data': signInitData(USERS.free) }

  await section('WEB Premium create OK', async () => {
    const res = await mystery(
      'create',
      { name: 'W' },
      { jar: webPremium, headers: { 'X-CSRF-Token': webPremium.gnh_csrf } },
    )
    assert(res.status === 200, JSON.stringify(res.json))
  })

  await section('Telegram Premium create OK (initData)', async () => {
    const res = await mystery('create', { name: 'T' }, { headers: tgPremiumHeaders })
    assert(res.status === 200, JSON.stringify(res.json))
  })

  await section('WEB free create blocked', async () => {
    const res = await mystery(
      'create',
      { name: 'F' },
      { jar: webFree, headers: { 'X-CSRF-Token': webFree.gnh_csrf } },
    )
    assert(res.status === 403, `expected 403 got ${res.status}`)
  })

  await section('Telegram free create blocked', async () => {
    const res = await mystery('create', { name: 'TF' }, { headers: tgFreeHeaders })
    assert(res.status === 403, `expected 403 got ${res.status}`)
  })

  await section('WEB create with wrong CSRF header blocked', async () => {
    const res = await mystery(
      'create',
      { name: 'BadCsrf' },
      { jar: webPremium, headers: { 'X-CSRF-Token': 'not-the-real-csrf-token' } },
    )
    assert(res.status === 403, `expected 403 got ${res.status} ${JSON.stringify(res.json)}`)
  })

  await section('WEB create without session cookies blocked', async () => {
    const res = await mystery('create', { name: 'NoSession' }, {})
    assert(res.status === 403, `expected 403 got ${res.status} ${JSON.stringify(res.json)}`)
  })

  await section('forged body telegram_id ignored; invalid initData does not unlock cookies', async () => {
    const bad = await mystery(
      'create',
      { name: 'Forge', telegram_id: USERS.lifetime, initData: 'auth_date=1&hash=deadbeef' },
      { jar: webFree, headers: { 'X-CSRF-Token': webFree.gnh_csrf, 'x-telegram-init-data': 'auth_date=1&hash=deadbeef' } },
    )
    // invalid initData → resolveAuth null → not premium
    assert(bad.status === 403, `expected 403 got ${bad.status}`)
  })

  await section('client-type spoof headers do not grant Premium', async () => {
    const res = await mystery(
      'create',
      { name: 'Spoof' },
      {
        jar: webFree,
        headers: {
          'X-CSRF-Token': webFree.gnh_csrf,
          'x-gnh-client': 'telegram',
          'x-telegram-init-data': '',
          'x-platform': 'miniapp',
        },
      },
    )
    assert(res.status === 403, `expected 403 got ${res.status}`)
  })

  await section('Mystery full playthrough WEB host → anon guest', async () => {
    await playMysteryToFinale(
      { jar: webPremium, headers: { 'X-CSRF-Token': webPremium.gnh_csrf } },
      {},
    )
  })

  await section('Mystery full playthrough Telegram host → WEB guest', async () => {
    await playMysteryToFinale(
      { headers: tgPremiumHeaders },
      { jar: webFree, headers: { 'X-CSRF-Token': webFree.gnh_csrf } },
    )
  })

  await section('Mystery full playthrough WEB host → Telegram guest', async () => {
    await playMysteryToFinale(
      { jar: webPremium, headers: { 'X-CSRF-Token': webPremium.gnh_csrf } },
      { headers: tgFreeHeaders },
    )
  })

  await section('Snowflake full playthrough WEB host + Telegram guest + anon guest', async () => {
    await playSnowflakeToFinale(
      { jar: webPremium, headers: { 'X-CSRF-Token': webPremium.gnh_csrf } },
      { headers: tgFreeHeaders },
      {},
    )
  })

  await section('Snowflake Telegram host → WEB + anon guests', async () => {
    await playSnowflakeToFinale(
      { headers: tgPremiumHeaders },
      { jar: webFree, headers: { 'X-CSRF-Token': webFree.gnh_csrf } },
      {},
    )
  })

  await section('Infected regression: WEB Premium create still works', async () => {
    const res = await request('/api/games/infected', {
      method: 'POST',
      body: { mode: 'create', name: 'InfHost' },
      cookieJar: webPremium,
      headers: { 'X-CSRF-Token': webPremium.gnh_csrf },
    })
    assert(
      (res.status === 200 || res.status === 201) && res.json?.session?.code,
      `infected create ${res.status} ${JSON.stringify(res.json)}`,
    )
  })

  await section('bad/missing room code', async () => {
    const res = await mystery('join', { code: 'ZZZZZZ', name: 'Nope' }, {})
    assert(res.status >= 400, `expected error got ${res.status}`)
  })

  console.log('\nALL PASSED')
}

main().catch((err) => {
  console.error('\nFAILED:', err instanceof Error ? err.message : err)
  process.exit(1)
})
