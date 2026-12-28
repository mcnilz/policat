const assert = require('node:assert/strict')

module.exports = async ({ browser, session, create, job, serve, publicForm, report }) => {
  const { petition, embed } = await create(await session(browser), 'open-form')
  const widget = embed.match(/\/api\/js\/widget\/(\d+)/)[1]
  serve(embed)
  const guest = await session(browser)
  const capture = async phase => {
    const { events } = await job('load-data')
    const reads = events.filter(e => ['script','page'].includes(e.label))
    const totals = ['reads','G','g','P','invalidated'].map(key => reads.reduce((n,e) => n + e[key], 0))
    report(phase + ' PHP reads, SQL, hits, misses, tag writes, advances ' + [reads.length,...totals])
    assert.equal(reads.length, 2)
  }
  const frame = await publicForm(guest, 0)
  const path = await frame.locator('body').evaluate(() => location.href)
  const form = await frame.locator('[name="petition_signing[email]"]').first().evaluate(field =>
    Object.fromEntries(new FormData(field.form)))
  for (const [key, value] of Object.entries({
    fullname: 'Test Supporter', email: 'open@example.test', country: 'DE', privacy: '1'
  })) form['petition_signing[' + key + ']'] = value
  const edit = change => job('open-form', { petition, widget, edit: change })
  const post = async values => (await guest.request.post(path, { form: values })).json()
  const state = () => job('signing-state', { petition, widget })
  const start = await state()
  const load = async () => {
    const script = await guest.request.get('/api/js/widget/' + widget)
    const url = (await script.text()).replaceAll('\\/', '/').match(/"url"\s*:\s*"http:\/\/127\.0\.0\.1(\/sign\/\d+\/[0-9a-f]+)"/)[1]
    return { url, html: await (await guest.request.get(url)).text() }
  }
  await job('load-data', { reset: true })
  const cold = await load()
  await capture('Cold')
  const warm = await load()
  assert.equal(cold.url, warm.url)
  await capture('Warm')
  assert.equal(warm.url, new URL(path).pathname)
  assert(!warm.html.includes('Updated privacy policy'))
  const tags = await edit('wording')
  report('Edit tag writes and advances ' + [tags.P, tags.invalidated])
  const edited = await load()
  await capture('Edited')
  assert.notEqual(edited.url, warm.url)
  assert(edited.html.includes('Updated privacy policy'))
  report('Fresh embed served the revised text and a new signing URL')
  await edit('close')
  assert.equal((await post(form)).over, true)
  report('Open form respected the new closing date')
  await edit('require-address')
  assert.equal((await post(form)).isValid, false)
  report('New required fields enforced')
  await edit('wording')
  const withoutConsent = { ...form }
  delete withoutConsent['petition_signing[privacy]']
  assert.equal((await post(withoutConsent)).isValid, false)
  assert.deepEqual(await state(), start)
  assert.equal((await post(form)).isValid, true)
  assert.equal((await state()).queued, 1)
  report('Earlier form accepted after wording edit with consent present')
}
