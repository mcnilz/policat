const assert = require('node:assert/strict')
const { mail, confirmations, reviewLink, confirmationLink, recipients } = require('./signing-helpers.cjs')

module.exports = async ({ browser, session, create, job, report }) => {
  const { petition, embed } = await create(await session(browser), 'cancel')
  const widget = embed.match(/\/api\/js\/widget\/(\d+)/)[1]
  const [target] = await job('wave-fixture', { petition, kind: 'list', deletion: true })
  const guest = await session(browser)
  const script = await guest.request.get('/api/js/widget/' + widget)
  const path = (await script.text()).replaceAll('\\/', '/').match(/"url"\s*:\s*"([^"]+)"/)[1]
  assert(path.startsWith('http://127.0.0.1/sign/'))
  const read = () => job('wave-state', { petition, widget })
  for (const stage of ['pending', 'scheduled', 'queued', 'delayed', 'claimed', 'control']) {
    const email = stage + '@example.test'
    const fields = { email, fullname: 'Test Supporter', country: 'DE', privacy: '1',
      ts_1: target, email_subject: 'Local request', email_body: 'Please help' }
    const form = Object.fromEntries(Object.entries(fields).map(([k, v]) => ['petition_signing[' + k + ']', v]))
    assert((await (await guest.request.post(path, { form })).json()).isValid)
    console.log('PROCESS_QUEUE')
    await read()
    const [item] = await confirmations(email, 1)
    const message = await confirmationLink(item)
    const deletion = (await mail('message/' + encodeURIComponent(item.ID))).HTML.match(/href="(http:\/\/127\.0\.0\.1\/delete\/[^"]+)"/)[1]
    if (stage !== 'pending') {
      await reviewLink(guest, message)
      assert.equal(await job('wave-age', { petition }), 1)
    }
    if (['queued','delayed','claimed','control'].includes(stage)) {
      console.log('PROCESS_WAVES')
      // The claimed row survives without its payload when the control is queued.
      assert.equal((await read()).queued, stage === 'control' ? 2 : 1)
      if (stage === 'claimed') assert.equal(await job('delay-mail', { claim: true }), 1)
      if (stage === 'delayed') assert.equal(await job('delay-mail'), 1)
    }
    if (stage !== 'control') {
      await reviewLink(guest, deletion)
      await reviewLink(guest, deletion)
      assert.equal((await read()).rows.length, 0)
      if (stage === 'claimed') assert.equal(await job('delay-mail', { redacted: true }), 1)
    }
    assert.equal(await job('delay-mail', { release: true }), 0)
    console.log('PROCESS_WAVES')
    console.log('PROCESS_QUEUE')
    await read()
    assert.equal((await recipients('list-first@example.test')).length, Number(stage === 'control'))
    report(stage + ' matched expected target deliveries')
  }
}
