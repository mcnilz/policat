const assert = require('node:assert/strict')

module.exports = async ({ browser, session, create, job, report }) => {
  const admin = await session(browser)
  const errors = []
  admin.on('pageerror', error => errors.push(error.name))
  const { petition } = await create(admin)
  const [contact] = await job('wave-fixture', { petition, kind: 'pledge' })
  const path = await job('pledge-response', { petition, contact })
  const page = await session(browser)
  page.on('pageerror', error => errors.push(error.name))
  report('Opening pledge response as a synthetic contact.')
  assert.equal((await page.goto(path)).status(), 200)
  await page.getByText('Protect the park', { exact: true }).waitFor()
  await page.getByRole('radio', { name: 'Yes' }).check()
  report('Submitting affirmative pledge.')
  await Promise.all([
    page.waitForResponse(response => response.request().method() === 'POST'),
    page.getByRole('button', { name: 'Save & submit my pledges' }).click()
  ])
  await page.goto(path)
  await page.getByText(/I pledged on/).first().waitFor()
  assert.equal(await page.getByRole('radio', { name: 'Yes' }).count(), 0)
  assert.deepEqual(errors, [])
  report('Affirmative pledge persisted after reload.')
}
