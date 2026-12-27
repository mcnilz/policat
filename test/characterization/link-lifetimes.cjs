const assert = require('node:assert/strict')

module.exports = async context => {
  const { browser, session, create } = context
  const admin = await session(browser)
  await create(admin)
  const path = '/admin/store/link_lifetimes'
  const fields = ['confirmation_days', 'unsubscribe_days', 'deletion_days']
  const inputs = fields.map(key => admin.locator('#store_' + key))
  const save = admin.getByRole('button', { name: 'Save', exact: true })
  async function check(values) {
    assert.equal((await admin.goto(path)).status(), 200)
    const deadlines = Object.values(await context.job('link-deadlines'))
    assert.equal(deadlines.length, 3)
    for (const [i, { seconds, ...checks }] of deadlines.entries()) {
      context.report('Effective lifetime in days for ' + fields[i] + ' = ' + Math.round(seconds / 86400))
      assert(Math.abs(seconds - Number(values[i]) * 86400) <= 1)
      assert.deepEqual(checks, {
        valid: true, otherRequest: false, otherPurpose: false, queued: false,
        otherSigning: false, extended: false, expired: false
      })
    }
    assert.deepEqual(await Promise.all(inputs.map(field => field.inputValue())), values)
  }
  await check(['14', '90', '90'])
  for (const [i, value] of ['0', '-1', '1.5'].entries()) await inputs[i].fill(value)
  await save.click()
  for (const key of fields) await admin.locator('#store_' + key + '.is-invalid').waitFor()
  await check(['14', '90', '90'])
  const days = ['7', '120', '365']
  for (const [i, value] of days.entries()) await inputs[i].fill(value)
  await save.click()
  await admin.waitForURL('**/admin/store')
  await require('./denied-settings.cjs')(context, await session(browser), [
    [path, Object.fromEntries(fields.map(key => ['store[' + key + ']', '2']))]
  ])
  await check(days)
}
