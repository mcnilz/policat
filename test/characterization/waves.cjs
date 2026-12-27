const assert = require('node:assert/strict')
const { mail, confirmations, reviewLink, confirmationLink } = require('./signing-helpers.cjs')

module.exports = async ({ browser, session, create, job, report }) => {
  const recipients = []
  async function reconcile() {
    const { total, messages } = await mail('messages')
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
    let email = kind + '-supporter@example.test'
    const contacts = await job('wave-fixture', { petition, kind })
    const guest = await session(browser)
    const api = guest.request
    const script = await api.get('/api/js/widget/' + widget)
    const path = (await script.text()).replaceAll('\\/', '/').match(/"url"\s*:\s*"([^"]+)"/)[1]
    assert(path.startsWith('http://127.0.0.1/sign/' + widget + '/'))
    async function sign(target, subscribe = false, secondary = null) {
      const fields = { email, ...(subscribe ? { subscribe: '1' } : {}), fullname: 'Test Supporter', country: 'DE', privacy: '1',
        ...kind === 'pledge' ? { pledges: target } :
          { ts_1: target, email_subject: 'Local request', email_body: 'Please help' } }
      if (secondary) fields.ts_2 = secondary
      const form = Object.fromEntries(Object.entries(fields).map(([k, v]) => ['petition_signing[' + k + ']', v]))
      const response = await api.post(path, { form, maxRedirects: 0 })
      report(kind + ' HTTP ' + response.status())
      assert.equal(response.status(), 200)
      const result = await response.json()
      assert(result.isValid)
      assert.equal(result.errors.extra.code, 'confirmation')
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
    await sign('invalid')
    await observe('invalid selector', [], 0, 0, 0)
    if (kind === 'pledge') await sign(contacts[0] + ',' + (contacts[1] + 1))
    else await sign(contacts[0], false, 'invalid')
    await observe('partially invalid', [], 0, 0, 0)
    let previous
    for (const n of [1, 2]) {
      const prior = n === 1 ? [] : [5]
      const before = await confirmations(email)
      // The list widget encodes its all-contacts choice as an empty first selector.
      await sign(n === 1 ? contacts[0] : kind === 'pledge' ? contacts.join(',') : '', n === 2 && kind === 'list')
      await observe('match', [...prior, 1], 0, n - 1, 1)
      console.log('PROCESS_QUEUE')
      recipients.push(email)
      await observe('confirmation worker', [...prior, 1], 0, n - 1, 0)
      const fresh = (await confirmations(email)).filter(m => !before.some(old => old.ID === m.ID))
      assert.equal(fresh.length, 1)
      const link = await confirmationLink(fresh[0])
      if (previous) {
        const beforeReplay = await read()
        assert.equal(beforeReplay.rows[0].subscribe, kind === 'list' ? 2 : 0)
        await reviewLink(guest, previous)
        assert.deepEqual(await read(), beforeReplay)
      }
      previous = link
      await guest.goto(link)
      const approval = await guest.locator('input[name=approval]').inputValue()
      const approve = async () => (await api.post(link, { form: { approval } })).text()
      const results = await Promise.all([approve(), approve()])
      assert.equal(results.filter(body => body.includes('/api/js/widget_no_redirect/')).length, 1)
      assert(!(await approve()).includes('/api/js/widget_no_redirect/'))
      assert.equal((await read()).rows[0].subscribe, Number(n === 2 && kind === 'list'))
      await observe('confirmation', [...prior, 2], n, n - 1, 0)
      assert.equal(await job('wave-age', { petition }), 1)
      console.log('PROCESS_WAVES')
      await observe('geo', [...prior, 5], 0, n, 1)
      console.log('PROCESS_QUEUE')
      recipients.push(kind + (n === 1 ? '-first' : '-second') + '@example.test')
      await observe('delivery', [...prior, 5], 0, n, 0)
      await sign(contacts[n - 1])
      await observe('repeat', [...prior, 5], 0, n, 0)
      console.log('PROCESS_QUEUE')
      await observe('repeat delivery', [...prior, 5], 0, n, 0)
    }
    if (kind === 'pledge') {
      const before = await confirmations(email)
      await sign(contacts[1], true)
      await observe('separate choice', [5, 5], 0, 2, 1)
      console.log('PROCESS_QUEUE')
      recipients.push(email)
      await observe('choice delivered', [5, 5], 0, 2, 0)
      const choice = (await confirmations(email)).find(item => !before.some(old => old.ID === item.ID))
      await reviewLink(guest, previous)
      assert.equal((await read()).rows[0].subscribe, 2)
      await reviewLink(guest, await confirmationLink(choice))
      assert.equal((await read()).rows[0].subscribe, 1)
      await observe('choice confirmed', [5, 5], 0, 2, 0)
      email = 'reverse@example.test'
      await sign(contacts[0], true)
      console.log('PROCESS_QUEUE')
      await read()
      const [first] = await confirmations(email, 1)
      await sign(contacts[1])
      console.log('PROCESS_QUEUE')
      await read()
      const second = (await confirmations(email, 2)).find(item => item.ID !== first.ID)
      await reviewLink(guest, await confirmationLink(second))
      const separate = (await read()).rows[1]
      assert.equal(separate.verified, 1)
      assert.equal(separate.subscribe, 2)
      await reviewLink(guest, await confirmationLink(first))
      assert.equal((await read()).rows[1].subscribe, 1)
      report('A later wave could not approve the first wave’s newsletter choice')
    }
  }
}
