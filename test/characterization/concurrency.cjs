const assert = require('node:assert/strict')
const { confirmations, confirmationLink } = require('./signing-helpers.cjs')
const { download, checkExport } = require('./export-helpers.cjs')
const { search } = require('./search-helpers.cjs')

async function pair(request, parallel, job, report, confirming = false) {
  const results = parallel ? await Promise.all([request(), request()]) : [await request(), await request()]
  report('Pair responses: ' + results.join(', '))
  const intervals = await job('intervals')
  assert.equal(intervals.length, 2)
  const [[a, b], [c, d]] = intervals
  const overlap = Math.min(b, d) - Math.max(a, c)
  report('PHP overlap (negative means gap) ms=' + (overlap / 1e6).toFixed(3))
  assert.equal(overlap > 0, parallel)
  assert.deepEqual(results.sort(), ['200 accepted', confirming ? '200 rejected' : '200 accepted'])
}

module.exports = async ({ browser, session, create, publish, publicForm, serve, job, report, waitForCount }) => {
  const embeds = new Map()
  serve(path => embeds.get(path) || '')
  const counters = []
  for (const kind of ['confirm', 'submit', 'resend']) for (let round = 0; round <= 3; round++) {
    const name = kind + '-' + round
    report(name + (round > (kind === 'resend' ? 1 : 0) ? ' simultaneous' : ' sequential'))
    const path = '/' + name
    const admin = await session(browser)
    const guest = await session(browser)
    const { petition, embed } = await create(admin, name)
    embeds.set(path, embed)
    const frame = await publicForm(guest, 0, path)
    const url = await frame.locator('body').evaluate(() => location.href)
    assert(url.startsWith('http://127.0.0.1/sign/'))
    const email = name + '@example.test'
    const form = await frame.locator('[name="petition_signing[email]"]').first().evaluate(field =>
      Object.fromEntries(new FormData(field.form)))
    for (const [key, value] of Object.entries({
      fullname: 'Test Supporter', email, country: 'DE', subscribe: '1', privacy: '1'
    })) form['petition_signing[' + key + ']'] = value
    const timed = { headers: { 'X-Timed-Pair': '1' }, maxRedirects: 0 }
    async function submit(options = timed, destination = url) {
      const response = await guest.request.post(destination, { form, ...options, maxRedirects: 0 })
      const data = await response.json().catch(() => null)
      return response.status() + (data?.isValid ? ' accepted' : ' rejected')
    }
    const widget = embed.match(/\/api\/js\/widget\/(\d+)/)[1]
    const state = () => job('retry-state', { petition, widget, allWidgets: true, terms: ['test', 'supporter', email] })
    const start = await state()
    assert.deepEqual(start.rows, [])
    assert.equal(start.queued, 0)
    assert.equal((await confirmations(email)).length, 0)
    const confirming = kind !== 'submit'
    const resend = kind === 'resend'
    const expectedMail = resend || (!confirming && !round) ? 2 : 1
    let initial
    if (confirming) {
      assert.equal(await submit({}), '200 accepted')
      console.log('PROCESS_QUEUE')
      initial = await state()
      assert.equal(initial.rows.length, 1)
      assert.equal(initial.rows[0].status, 1)
      const messages = await confirmations(email, 1)
      assert.equal(messages.length, 1)
      const links = [await confirmationLink(messages[0])]
      if (resend) {
        assert.equal(await submit({}), '200 accepted')
        console.log('PROCESS_QUEUE')
        const second = (await confirmations(email, 2)).find(message => message.ID !== messages[0].ID)
        links.push(await confirmationLink(second))
        assert(links[0] !== links[1])
        if (round === 1) links.reverse()
      }
      const reviews = []
      for (const link of links) {
        await guest.goto(link)
        reviews.push({ link, approval: await guest.locator('input[name=approval]').inputValue() })
      }
      if (!resend) reviews.push(reviews[0])
      await pair(async () => {
        const { link, approval } = reviews.shift()
        const response = await guest.request.post(link, { ...timed, form: { approval } })
        return response.status() + ((await response.text()).includes('/api/js/widget_no_redirect/' + widget) ? ' accepted' : ' rejected')
      }, round > (resend ? 1 : 0), job, report, true)
    } else {
      let otherUrl = url
      if (round === 2) {
        await admin.goto('/translation/create/' + petition)
        const language = admin.getByRole('searchbox', { name: /Filter.*language/i })
        await language.fill('Deutsch')
        await language.press('Enter')
        embeds.set('/de', await publish(admin, 'de', 'Unser Stadtpark', 'Schützt unseren Stadtpark'))
        await guest.goto('http://127.0.0.1:18081/de')
        const german = guest.frameLocator('iframe').first()
        await german.locator('[name="petition_signing[email]"]').first().waitFor()
        otherUrl = await german.locator('body').evaluate(() => location.href)
        assert(!otherUrl.startsWith('http://127.0.0.1/sign/' + widget + '/'))
      }
      const urls = [url, otherUrl]
      const delayed = { ...timed, headers: { 'X-Timed-Pair': 'delayed' } }
      await pair(() => submit(round === 3 && urls.length === 2 ? delayed : timed, urls.shift()), round > 0, job, report)
    }
    const before = await state()
    console.log('PROCESS_QUEUE')
    const final = await state()
    const { rows, queued, orphans } = final
    const delivered = (await confirmations(email, expectedMail)).length
    const counted = rows.filter(row => row.status === 2).length
    const pending = rows.filter(row => row.status === 1).length
    const quota = start.remaining - final.remaining
    const result = await search(admin, { type: 'action', id: petition }, { s: email })
    report(name + ' rows=' + rows.length + ', pending=' + pending + ', counted=' + counted +
      ', verified=' + rows.filter(row => row.verified).length + ', subscribed=' + rows.filter(row => row.subscribe).length +
      ', search pending=' + result.pending + ', visible=' + result.count + ', orphan terms=' + orphans +
      ', quota used=' + quota + ', queue=' + before.queued + ' -> ' + queued + ', delivered=' + delivered)
    if (rows.length !== 1) report(name + (rows.length ? ' duplicate signing' : ' missing signing'))
    if (initial) assert.equal(rows[0].id, initial.rows[0].id)
    assert.deepEqual(rows, before.rows)
    assert.equal(queued, 0)
    assert.equal(delivered, expectedMail)
    assert.equal(before.queued, confirming ? 0 : round ? 1 : 2)
    assert.equal(quota, 0)
    assert.equal(orphans, 0)
    assert.equal(result.pending, pending)
    assert.equal(result.count, counted)
    assert.equal(result.names.length, counted)
    assert.equal(rows.length, 1)
    for (const row of rows) {
      assert.equal(row.status, confirming ? 2 : 1)
      assert.equal(row.verified, Number(confirming))
      assert.equal(row.subscribe, 1)
      assert.equal(row.charged + row.quota, 0)
      assert.equal(row.matched, 3)
      assert.equal(row.terms, 3)
    }
    if (resend) {
      await job('withdrawal', { petition, exportOnly: true })
      const file = await download(admin, { type: 'action', id: petition, requested: true })
      const fixtures = { ids: { widgets: { local: widget } } }
      checkExport(file.body, fixtures, true, [{ name: 'Test Supporter', email, widget: 'local', verified: true }])
    }
    await admin.context().close()
    counters.push(waitForCount(guest, counted, path).then(() => {
      report(name + ' public count=' + counted)
      return true
    }, () => false))
  }
  assert((await Promise.all(counters)).every(Boolean))
}
