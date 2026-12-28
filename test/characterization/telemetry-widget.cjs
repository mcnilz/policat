const assert = require('node:assert/strict')
const fs = require('node:fs')

module.exports = async ({browser, session, create, serve, submit, report}) => {
  const {embed} = await create(await session(browser), 'timing')
  serve(embed)
  const windows = []
  for (const [visitor, cache] of ['MISS', 'HIT'].entries()) {
    const page = await session(browser)
    // Only the synthetic embedding host differs. The iframe posts to its own origin.
    await page.route('http://localhost:18081/**', route => route.continue())
    const script = page.waitForResponse(r => r.url().includes('/api/js/widget/'))
    await page.goto('http://localhost:18081/')
    const response = await script
    assert.equal(response.headers()['x-fastcgi-cache'], cache)
    assert.match(response.headers()['cache-control'], /public/)
    assert.doesNotMatch(JSON.stringify(response.headers()) + await response.text(), /traceparent|tracestate|baggage|trace_id|span_id|policat\.execution/i)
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
    assert.doesNotMatch(JSON.stringify([request.headers(), result.headers()]), /traceparent|tracestate|baggage|trace_id|span_id|timing-allow-origin|access-control-allow-origin/i)
    const {startTime, responseEnd} = request.timing()
    assert.ok(responseEnd > 0)
    windows.push([startTime, startTime + responseEnd])
    report('Synthetic iframe AJAX duration ms ' + responseEnd.toFixed(1) + ', script cache ' + cache)
    const destination = 'http://127.0.0.1/ready'
    const redirect = 'http://localhost:18081/diagnostic-redirect'
    let received = 0
    page.on('request', request => {
      if (request.url() !== destination) return
      assert.doesNotMatch(JSON.stringify(request.headers()), /traceparent|tracestate|baggage|trace_id|span_id/i)
      ++received
    })
    await page.route(redirect, route => route.fulfill({status: 302, headers: {location: destination}}))
    await page.evaluate(async urls => {
      for (const url of urls) await fetch(url, {mode: 'no-cors', credentials: 'omit'})
    }, [destination, redirect])
    assert.equal(received, 2)
  }
  fs.writeFileSync('/exchange/ajax-windows', JSON.stringify(windows))
}
