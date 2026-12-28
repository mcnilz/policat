const assert = require('node:assert/strict')
const { download, parseCsv } = require('./export-helpers.cjs')
const { search } = require('./search-helpers.cjs')
const { confirmations, confirmationLink, reviewLink } = require('./signing-helpers.cjs')

module.exports = async ({ browser, session, create, serve, publicForm, submit, job, report }) => {
  const admin = await session(browser)
  const { petition, embed } = await create(admin, 'resumed')
  const widget = embed.match(/\/api\/js\/widget\/(\d+)/)[1]
  const scope = { type: 'action', id: petition, requested: true }
  await job('withdrawal', { petition, exportOnly: true })
  serve(embed)
  const guest = await session(browser)
  const form = await publicForm(guest, 0)
  assert.equal(await job('resumed', { widget }), 10002)
  const email = 'late@example.test'
  const visible = async () => (await search(admin, scope, { s: 'SÜPPORTER' })).names
  const headers = { 'X-Requested-With': 'XMLHttpRequest' }
  const resume = async ({ url, path }) => {
    report('First page prepared')
    assert.equal(await (await admin.request.post(path)).text(), 'error')
    await Promise.all([submit(guest, form, email, true), visible()])
    assert.deepEqual(await visible(), [])
    console.log('PROCESS_QUEUE')
    const [message] = await confirmations(email, 1)
    const link = await confirmationLink(message)
    const [response] = await Promise.all([reviewLink(guest, link), visible()])
    assert.equal(response.status(), 200)
    assert.deepEqual(await visible(), ['Test Supporter'])
    const resumed = await admin.request.post(url, { headers, form: { page: 1 } })
    assert.equal((await resumed.json()).status, 'ok')
    report('Confirmed participant visible during resume')
  }
  const start = Date.now()
  const prepare = () => download(admin, scope, { pause: true, language: 'en' })
  const file = await prepare()
  if (file.error) report('Download failed during ' + file.error)
  assert(!file.error)
  await resume(file)
  const response = await admin.request.post(file.path)
  assert.equal(response.status(), 200)
  const { rows } = parseCsv(await response.text())
  report('Resumed rows and workflow ms ' + [rows.length, Date.now()-start])
  assert.equal(rows.length, 10002)
  for (const [i,row] of rows.slice(0,-1).entries()) {
    assert.equal(row.fullname, 'Batch' + (i+1))
    assert.equal(row.email, 'batch' + (i+1) + '@example.test')
    assert.equal(row.bounce_error, 'Temporary failure')
    assert.equal(row.bounce_related_to, 'newsletter')
  }
  assert.equal(rows.at(-1).email, email)
  const partial = await prepare()
  await job('resumed', { widget, withdraw: true })
  assert.equal((await admin.request.post(partial.url, { headers, form: { page: 1 } })).status(), 403)
  for (const { path } of [partial, file]) assert.equal((await admin.request.post(path)).status(), 403)
  report('Withdrawal blocked the partial and previously completed files')
}
