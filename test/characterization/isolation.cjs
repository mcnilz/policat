const assert = require('node:assert/strict')
module.exports = async helpers => {
  const { browser, session, create, report } = helpers
  const admin = await session(browser)
  const { petition, embed } = await create(admin, 'baseline')
  await admin.goto('/translation/create/' + petition)
  const search = admin.getByRole('searchbox', { name: /Filter.*language/i })
  await search.fill('Deutsch')
  await search.press('Enter')
  const german = await helpers.publish(admin, 'de', 'Unser Stadtpark', 'Schützt unseren Stadtpark')
  const translated = german.match(/\/api\/js\/widget\/\d+/)[0]
  const guest = await session(browser)
  const route = embed.match(/\/api\/js\/widget\/\d+/)[0]
  for (const page of [guest, admin, guest]) {
    const response = await page.request.get('/admin/store/link_lifetimes', { maxRedirects: 0 })
    assert.match(response.headers()['cache-control'], /no-store/)
    assert.equal((await response.text()).includes('store_confirmation_days'), page === admin)
    for (const method of ['GET','HEAD','POST']) {
      const result = await page.request.fetch('/forgotten/1/IsolationCanary', { method, maxRedirects: 0 })
      assert.match(result.headers()['cache-control'], /no-store/)
      assert.equal(result.headers()['referrer-policy'], 'no-referrer')
      assert.doesNotMatch(await result.text(), /IsolationCanary|Stack trace|\/app\/lib\//)
    }
  }
  report('Private dashboard and invalid links isolated across sessions and methods')
  for (const path of ['/frontend_dev.php','/widget_dev.php','/widget_stress.php','/frontend_stress.php']) {
    assert.equal((await guest.request.get(path)).status(), 404)
  }
  for (const [host, expected] of [['one.example.test','MISS'],['two.example.test','MISS'],['one.example.test','HIT']]) {
    const response = await guest.request.get(route, { headers: { Host: host } })
    assert.equal(response.status(), 200)
    report('Public script cache ' + response.headers()['x-fastcgi-cache'])
    assert.equal(response.headers()['x-fastcgi-cache'], expected)
    const script = await response.text()
    assert(script.includes(host))
    assert(!script.includes(host === 'one.example.test' ? 'two.example.test' : 'one.example.test'))
    assert.match(response.headers()['cache-control'], /public/)
  }
  assert.notEqual(route, translated)
  for (const [url, expected] of [[translated,'MISS'],[route,'HIT'],[translated,'HIT']]) {
    const script = await guest.request.get(url, { headers: { Host: 'one.example.test' } })
    assert.equal(script.headers()['x-fastcgi-cache'], expected)
    const source = await script.text()
    assert.equal(source.includes('Unser Stadtpark'), url === translated)
  }
  const cookie = await admin.request.get(route)
  assert.equal(cookie.headers()['x-fastcgi-cache'], 'BYPASS')
  assert.match(cookie.headers()['cache-control'], /no-store/)
  const query = await guest.request.get(route + '?marker=IsolationCanary')
  assert.equal(query.headers()['x-fastcgi-cache'], 'BYPASS')
  assert.match(query.headers()['cache-control'], /no-store/)
  assert(!(await guest.request.get(route).then(response => response.text())).includes('IsolationCanary'))
  report('Host-specific widget script and cookie/query bypass verified')
}
