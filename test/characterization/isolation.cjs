const assert = require('node:assert/strict')
module.exports = async helpers => {
  const { browser, session, create, report } = helpers
  const admin = await session(browser)
  const { embed } = await create(admin, 'baseline')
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
  for (const host of ['one.example.test','two.example.test','one.example.test']) {
    const response = await guest.request.get(route, { headers: { Host: host } })
    assert.equal(response.status(), 200)
    const script = await response.text()
    assert(script.includes(host))
    assert(!script.includes(host === 'one.example.test' ? 'two.example.test' : 'one.example.test'))
    assert.match(response.headers()['cache-control'], /public/)
  }
  const cookie = await admin.request.get(route)
  assert.match(cookie.headers()['cache-control'], /no-store/)
  const query = await guest.request.get(route + '?marker=IsolationCanary')
  assert.match(query.headers()['cache-control'], /no-store/)
  assert(!(await guest.request.get(route).then(response => response.text())).includes('IsolationCanary'))
  report('Host-specific widget script and cookie/query bypass verified')
}
