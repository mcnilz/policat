const assert = require('node:assert/strict')
const { confirmations, confirmationLink } = require('./signing-helpers.cjs')

module.exports = async ({ browser, session, create, job, report }) => {
  const recipients = []
  async function reconcile() {
    const response = await fetch('http://127.0.0.1:8025/api/v1/messages', { redirect: 'error' })
    assert(response.ok)
    const { total, messages } = await response.json()
    const actual = messages.flatMap(m => m.To.map(t => t.Address))
    const missing = recipients.slice()
    let extra = 0
    for (const address of actual) {
      const index = missing.indexOf(address)
      if (index < 0) extra++
      else missing.splice(index, 1)
    }
    report('Mailpit messages=' + total + ', missing=' + missing.length + ', extra=' + extra)
    assert.equal(total, recipients.length)
    assert.equal(missing.length, 0)
    assert.equal(extra, 0)
  }
  for (const kind of ['list', 'pledge']) {
    report(kind + ' setup')
    const { petition, embed } = await create(await session(browser), kind)
    const widget = embed.match(/\/api\/js\/widget\/(\d+)/)[1]
    const email = kind + '-supporter@example.test'
    const contacts = await job('wave-fixture', { petition, kind })
    const guest = await session(browser)
    const api = guest.request
    const script = await api.get('/api/js/widget/' + widget)
    const path = (await script.text()).replaceAll('\\/', '/').match(/"url"\s*:\s*"([^"]+)"/)[1]
    assert(path.startsWith('http://127.0.0.1/sign/' + widget + '/'))
    async function sign(target) {
      const fields = { email, fullname: 'Test Supporter', country: 'DE', privacy: '1',
        ...kind === 'pledge' ? { pledges: target } :
          { ts_1: target, email_subject: 'Local request', email_body: 'Please help' } }
      const form = Object.fromEntries(Object.entries(fields).map(([k, v]) => ['petition_signing[' + k + ']', v]))
      const response = await api.post(path, { form, maxRedirects: 0 })
      report(kind + ' HTTP ' + response.status())
      assert.equal(response.status(), 200)
      assert((await response.json()).isValid)
    }
    const read = () => job('wave-state', { petition, widget })
    let initialQuota
    let signing
    async function observe(stage, statuses, cron, sent, queued) {
      const current = await read()
      const count = current.rows.filter(r => r.status === 2).length
      initialQuota ??= current.remaining
      const quota = initialQuota - current.remaining
      report(kind + ' ' + stage + ': counted=' + count + ', quota=' + quota +
        ', queue=' + current.queued + ', contacts=' + current.contacts.length +
        ', wave statuses=' + current.waves.map(w => w[1]).join('/') +
        ', pending/cron/sent=' + current.schedule.flat().join('/'))
      const n = statuses.length
      assert.equal(current.rows.length, n ? 1 : 0)
      assert.equal(quota, 0)
      assert.deepEqual(current.contacts, contacts.slice(0, n).map((id, i) => [i + 1, id]))
      assert.deepEqual(current.waves, statuses.map((status, i) => [i + 1, status, 1]))
      assert.deepEqual(current.schedule, n ? [[n, cron, sent]] : [])
      if (n) {
        const [row] = current.rows
        signing ??= row.id
        assert.equal(row.id, signing)
        assert.equal(row.status, sent || cron ? 2 : 1)
        assert.equal(row.verified, sent || cron ? 1 : 0)
        assert.equal(row.charged, 0)
        assert.equal(row.quota, 0)
      }
      if (queued !== null) assert.equal(current.queued, queued)
      await reconcile()
      return current.queued
    }
    await observe('start', [], 0, 0, 0)
    await sign(contacts[1] + 1)
    await observe('unmatched', [], 0, 0, 0)
    for (const n of [1, 2]) {
      const prior = n === 1 ? [] : [5]
      const before = await confirmations(email)
      await sign(contacts[n - 1])
      await observe('match', [...prior, 1], 0, n - 1, 1)
      console.log('PROCESS_QUEUE')
      recipients.push(email)
      await observe('confirmation worker', [...prior, 1], 0, n - 1, 0)
      const fresh = (await confirmations(email)).filter(m => !before.some(old => old.ID === m.ID))
      assert.equal(fresh.length, 1)
      assert.equal((await guest.goto(await confirmationLink(fresh[0]))).status(), 200)
      await observe('confirmation', [...prior, 2], n, n - 1, 0)
      assert.equal(await job('wave-age', { petition }), 1)
      console.log('PROCESS_WAVES')
      await observe('geo', [...prior, 5], 0, n, 1)
      console.log('PROCESS_QUEUE')
      recipients.push(kind + (n === 1 ? '-first' : '-second') + '@example.test')
      await observe('delivery', [...prior, 5], 0, n, 0)
      await sign(contacts[n - 1])
      const repeated = await observe('repeat', [...prior, 5], 0, n, null)
      console.log('PROCESS_QUEUE')
      // Observe whether repeating an already sent choice asks for confirmation again.
      assert(repeated <= 1)
      if (repeated) recipients.push(email)
      await observe('repeat delivery', [...prior, 5], 0, n, 0)
      const duplicates = (await confirmations(email)).filter(m =>
        !before.some(old => old.ID === m.ID) && m.ID !== fresh[0].ID)
      report(kind + ' repeated confirmation messages=' + duplicates.length)
      assert.equal(duplicates.length, repeated)
      if (duplicates.length) {
        assert.equal((await guest.goto(await confirmationLink(duplicates[0]))).status(), 200)
        await observe('repeat confirmation', [...prior, 5], 0, n, 0)
      }
    }
  }
}
