const assert = require('node:assert/strict')
const fs = require('node:fs')
const privateHeaders = /traceparent|tracestate|baggage|trace_id|span_id|policat\.execution/i

module.exports = async ({browser, session, create, serve, submit, report}) => {
  const {embed} = await create(await session(browser), 'timing')
  serve(embed)
  const windows = []
  for (const [visitor, cache] of ['MISS', 'HIT'].entries()) {
    // Exercise both the default CSP and a browser without that extra guard.
    const page = await session(browser, {bypassCSP: !!visitor})
    const external = []
    page.on('request', request => {
      if (new URL(request.url()).origin === 'http://localhost:18081') external.push(request)
    })
    // Only the synthetic embedding host differs. The iframe posts to its own origin.
    await page.route('http://localhost:18081/**', route => route.continue())
    const script = page.waitForResponse(r => r.url().includes('/api/js/widget/'))
    const html = page.waitForResponse(r => r.request().resourceType() === 'document' && r.url().includes('/sign/'))
    await page.goto('http://localhost:18081/')
    const response = await script
    assert.equal(response.headers()['x-fastcgi-cache'], cache)
    assert.match(response.headers()['cache-control'], /public/)
    for (const resource of [response, await html]) {
      assert.doesNotMatch(JSON.stringify(resource.headers()) + await resource.text(), privateHeaders)
    }
    const frame = page.frameLocator('iframe').first()
    const field = frame.locator('[name="petition_signing[email]"]').first()
    await field.waitFor()
    if (visitor) {
      await field.evaluate(() => { performance.getEntriesByType = () => { throw Error('unavailable') } })
    }
    const pending = page.waitForResponse(r => r.request().method() === 'POST' && r.url().includes('/sign/'))
    await submit(page, frame, 'synthetic-' + visitor + '@example.test')
    const result = await pending
    assert.equal(result.status(), 200)
    assert.ok((await result.json()).isValid)
    const request = result.request()
    assert.equal(request.headers().origin, new URL(result.url()).origin)
    assert.notEqual(new URL(page.url()).origin, request.headers().origin)
    const headers = JSON.stringify([request.headers(), result.headers()])
    assert.doesNotMatch(headers, privateHeaders)
    assert.doesNotMatch(headers, /timing-allow-origin|access-control-allow-origin/i)
    const {startTime, responseEnd} = request.timing()
    assert.ok(responseEnd > 0)
    windows.push([startTime, startTime + responseEnd])
    report('Synthetic iframe AJAX duration ms ' + responseEnd.toFixed(1) + ', script cache ' + cache)
    await page.reload()
    await field.waitFor()
    const destination = 'http://localhost:18081/diagnostic-redirect'
    const direct = await field.evaluate((_, url) => fetch(url, {mode: 'no-cors', credentials: 'omit'}).then(() => true, () => false), destination)
    assert.equal(direct, !!visitor)
    await page.route('**/sign/**', route => route.request().method() === 'POST'
      ? route.fulfill({status: 303, headers: {location: destination}}) : route.continue())
    const redirected = visitor ? page.waitForRequest(r => r.url() === destination && !!r.redirectedFrom())
      : field.evaluate(el => new Promise(resolve => {
          setTimeout(() => resolve('timeout'), 8000)
          el.ownerDocument.addEventListener('securitypolicyviolation', e => resolve(e.effectiveDirective), {once: true})
        }))
    // The blocked redirect has no final response for the normal submit helper.
    await frame.locator('[name="petition_signing[fullname]"]').first().fill('Test Supporter')
    await field.fill('redirect@example.test')
    await frame.locator('[name="petition_signing[country]"]').first().selectOption('DE')
    await frame.locator('input[type=checkbox][name="petition_signing[privacy]"]').check()
    await frame.getByText('Sign', {exact:true}).first().click()
    if (visitor) assert.equal((await redirected).method(), 'GET')
    else assert.equal(await redirected, 'connect-src')
    if (visitor) assert.equal(external.filter(r => r.url() === destination).length, 2)
    for (const outgoing of external) assert.doesNotMatch(JSON.stringify(await outgoing.allHeaders()), privateHeaders)
  }
  fs.writeFileSync('/exchange/ajax-windows', JSON.stringify(windows))
}
