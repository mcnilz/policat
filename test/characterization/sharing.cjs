const assert = require('node:assert/strict')

module.exports = async context => {
  const { browser, session, create, publish, serve, report } = context
  const admin = await session(browser)
  const first = await create(admin)
  const second = await create(await session(browser))
  await admin.goto('/translation/create/' + second.petition)
  second.embed = await publish(admin, 'de', 'Unser Stadtpark', 'Mehr Bäume')
  serve(path => path.startsWith('/de') ? second.embed : first.embed)
  const central = '/admin/store/sharing'
  const action = item => '/action/edit/' + item.petition
  const guest = await session(browser)
  const all = ['facebook', 'whatsapp', 'twitter', 'mailto']
  const choices = admin.locator('input[type="checkbox"][name*="[channels]"]')
  async function verify(item, chosen) {
    await admin.goto(item ? action(item) : central)
    assert.deepEqual(await choices.evaluateAll(boxes => boxes.filter(box => box.checked).map(box => box.value)), chosen)
  }
  async function configure(item, chosen, available = all) {
    await admin.goto(item ? action(item) : central)
    if (item) await admin.locator('a[href="#sec6"]').click()
    assert.equal(await choices.count(), available.length)
    for (const box of await choices.all()) await box.setChecked(chosen.includes(await box.inputValue()))
    if (item && !chosen.length && available.length) {
      await admin.locator('[name="edit_petition[show_embed]"]').selectOption('1')
      await admin.locator('a[href="#sec4"]').click()
      await admin.locator('[name="edit_petition[donate_url]"]').fill('https://example.test/donate')
    }
    await admin.getByRole('button', { name: 'Save', exact: true }).click()
    await admin.waitForURL(item ? '**/action/' + item.petition : '**/admin/store')
    report('Saved ' + chosen.join(', '))
    await verify(item, chosen)
  }
  async function check(lang, expected) {
    const url = 'http://127.0.0.1:18081/' + lang + '?a=1&b=2'
    const frame = guest.frameLocator('iframe').first()
    const deadline = Date.now() + 90000
    for (;;) {
      await guest.goto(url)
      await frame.locator('input[name="petition_signing[email]"]').first().waitFor({ state: 'attached' })
      const actual = await frame.locator('.share-icons a[title]:is(.facebook,.whatsapp,.twitter,.mailto)').evaluateAll(
        links => links.map(link => link.classList.item(link.classList.length - 1)))
      if (actual.join() === expected.join()) break
      report('Waiting for refresh, found ' + actual.join())
      if (Date.now() > deadline) assert.deepEqual(actual, expected)
      await guest.waitForTimeout(5000)
    }
    report('Checking destinations for ' + lang)
    if (!expected.length) {
      assert.equal(await frame.locator('#a-embed-this').count(), 1)
      assert.equal(await frame.locator('.donate-btn').getAttribute('href'), 'https://example.test/donate')
    }
    for (const channel of expected) {
      const link = frame.locator('.share-icons .' + channel)
      const href = new URL(await link.getAttribute('href'))
      const params = href.searchParams
      if (channel === 'mailto') {
        assert.equal(params.get('subject'), 'Share')
        assert.equal(params.get('body'), 'Share this petition')
      } else if (channel === 'whatsapp') assert(params.get('text').endsWith(url))
      else assert.equal(params.get(channel === 'twitter' ? 'url' : 'u'), url)
      if (channel === 'twitter') assert(params.get('text').includes(lang === 'de' ? 'Unser Stadtpark' : 'Local petition'))
    }
  }
  await check('en', all)
  await configure(first, ['facebook', 'twitter'])
  await configure(second, ['twitter', 'mailto'])
  await check('en', ['facebook', 'twitter'])
  await check('de', ['twitter', 'mailto'])
  await require('./denied-settings.cjs')(context, guest, [
    [central, { 'store[channels][]': 'whatsapp' }],
    [action(first), { 'edit_petition[channels][]': 'whatsapp' }]
  ])
  await verify(null, all)
  await verify(first, ['facebook', 'twitter'])
  await configure(null, ['facebook', 'whatsapp', 'mailto'])
  await check('en', ['facebook'])
  await check('de', ['mailto'])
  await configure(first, ['facebook'], ['facebook', 'whatsapp', 'mailto'])
  await configure(null, [])
  await configure(second, [], [])
  await configure(null, all)
  await verify(first, ['facebook', 'twitter'])
  await verify(second, ['twitter', 'mailto'])
  await configure(first, [])
  await check('en', [])
}
