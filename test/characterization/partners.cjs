const assert = require('node:assert/strict')
const { randomUUID } = require('node:crypto')
const { ownership } = require('./ownership.cjs')

module.exports = async helpers => {
  const { job, session, browser, report } = helpers
  const { ids } = await ownership(helpers)
  const action = ids.actions.park
  const tokens = Object.fromEntries(['counter','names','hashes','both','other'].map(key => [key, randomUUID()]))
  await job('partners', { action, other: ids.actions.forest, tokens })
  const { request } = await session(browser)
  const path = '/api/v2/actions/' + action + '/'
  const result = await request.post(path + 'signings', { form: { token: tokens.counter, 'signings[DE]': '7' } })
  report('Partner update HTTP ' + result.status())
  const counts = await result.json()
  assert.equal(counts.signings_via_api, 7)
  assert.equal(counts.signings_total, 10)
  const before = await job('partners')
  const display = await request.get('/signers/display/' + action + '/list-signings/date_desc/1')
  assert.equal((await display.json()).signers.length, 3)
  async function check(key, names, hashes) {
    for (const [endpoint, field, granted] of [['list-signings/date_desc/1','signers',names],['last-signings/1/large','signers',names],['hashes/1','hashes',hashes]]) {
      const headers = key ? { Authorization: 'Token token=' + tokens[key] } : {}
      const response = await request.get(path + endpoint, { headers })
      const body = await response.text()
      assert(!Object.values(tokens).some(value => body.includes(value)))
      assert.equal(response.status(), granted ? 200 : 403)
      assert.match(response.headers()['cache-control'], /no-store/)
      const data = JSON.parse(body)
      if (granted) {
        assert.equal(data[field].length, 3)
        if (field === 'hashes') assert(data.hashes.every(value => typeof value === 'string' && value.length > 10))
        assert(!data[field === 'hashes' ? 'signers' : 'hashes'])
      } else {
        assert(!data.signers && !data.hashes && !body.includes('Fixture'))
      }
    }
  }
  await check(null, false, false)
  await check('counter', false, false)
  await check('other', false, false)
  await check('names', true, false)
  await check('hashes', false, true)
  await check('both', true, true)
  const jsonp = await request.get(path + 'last-signings/1?callback=showNames', {
    headers: { Authorization: 'Token token=' + tokens.names }
  })
  assert((await jsonp.text()).startsWith('/**/showNames('))
  await job('partners', { revoke: true })
  await check('both', false, false)
  assert.equal(await job('partners'), before)
  report('Independent list and hash grants, wrong scope and revocation verified')
}
