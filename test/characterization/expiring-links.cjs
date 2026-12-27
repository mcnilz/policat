const assert = require('node:assert/strict')
const { mail, recipients } = require('./signing-helpers.cjs')

module.exports = async ({ browser, session, create, job, report }) => {
  const { petition, embed } = await create(await session(browser), 'expiry')
  const widget = embed.match(/\/api\/js\/widget\/(\d+)/)[1]
  const visitor = await session(browser)
  const deadline = await job('expiring-links', { widget })
  console.log('PROCESS_QUEUE')
  const state = () => job('signing-state', { petition, widget })
  const before = await state()
  const [delivery] = await recipients('expiry@example.test')
  const message = await mail('message/' + encodeURIComponent(delivery.ID))
  const links = message.Text.trim().split(/\s+/)
  assert.equal(links.length, 3)
  let exposed = false
  visitor.on('request', request => {
    if (links.some(link => (request.headers().referer || '').includes(link))) exposed = true
  })
  const labels = ['Teilnahme bestätigen', 'Newsletter abbestellen', 'Meine Unterschrift löschen']
  const approvals = []
  for (const link of links) {
    assert(/^\/(validate|unsubscribe|delete)\/[0-9a-f-]+$/.test(link))
    const preview = await visitor.goto(link)
    assert.equal(preview.status(), 200)
    assert(!preview.headers().location)
    assert.equal(await visitor.locator('html').getAttribute('lang'), 'de')
    assert.equal(await visitor.locator('form button').innerText(), labels[approvals.length])
    approvals.push(await visitor.locator('input[name=approval]').inputValue())
    await visitor.goto(link.replace(/\/\d+-/, '/999999-'))
    assert.equal(await visitor.locator('form').count(), 0)
  }
  await visitor.waitForTimeout(Math.max(0, deadline * 1000 - Date.now() + 1000))
  for (const [i, link] of links.entries()) {
    const response = await visitor.request.post(link, { form: { approval: approvals[i] }, maxRedirects: 0 })
    assert.equal(response.status(), 200)
    assert.match(await response.text(), /couldn't find your data/)
    await visitor.goto(link)
    assert.equal(await visitor.locator('form').count(), 0)
  }
  assert.equal(exposed, false)
  assert.deepEqual(await state(), before)
  report('All three protected POSTs failed after expiry before cleanup')
}
