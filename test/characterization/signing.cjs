const assert = require('node:assert/strict')

module.exports = async ({ browser, session, create, publicForm, checkAdmin, confirm, submit, waitForCount, serve, job, report }) => {
  report('Actor: organizer. Action: create an English petition with required verification.')
  const admin = await session(browser)
  const { petition, embed } = await create(admin, 'baseline')
  const widget = embed.match(/\/api\/js\/widget\/(\d+)/)[1]
  const observe = async expected => {
    const { campaign, counts } = await job('counts', { petition, widget })
    assert(campaign > 0)
    report('Observed in database (pending, counted, verified): ' + counts.join(', '))
    assert.deepEqual(counts, expected)
  }
  await observe([0,0,0])
  serve(embed)
  const guest = await session(browser)
  const errors = []
  guest.on('pageerror', error => errors.push(error.name))
  report('Actor: supporter. Action: submit. Expect one pending and zero public participants.')
  const email = 'supporter@example.test'
  const frame = await publicForm(guest, 0)
  report('Loaded public form.')
  assert.equal(await guest.evaluate(() => typeof window.jQuery), 'undefined')
  const input = frame.locator('[name="petition_signing[email]"]').first()
  const border = () => input.evaluate(field => getComputedStyle(field).borderColor)
  const before = await border()
  await frame.getByText('Sign', { exact: true }).first().click()
  await input.evaluate(async field => {
    await Promise.all(field.getAnimations().map(animation => animation.finished))
  })
  assert.notEqual(await border(), before)
  await observe([0,0,0])
  assert.equal(await job('rename-campaign', { widget }), true)
  report('Empty submission rejected. Signing the open form after a campaign rename.')
  await submit(guest, frame, email)
  await checkAdmin(admin, petition, false)
  await publicForm(guest, 0)
  await observe([1,0,0])
  report('Observed: one pending in administration, public count zero.')
  report('Action: process queue and follow matching message. Expect one verified participant.')
  const start = Date.now()
  await confirm(guest, email)
  await checkAdmin(admin, petition, true)
  await observe([0,1,1])
  await waitForCount(guest, 1)
  report('Confirmation flow start to visible count in ms ' + (Date.now() - start))
  assert.deepEqual(errors, [])
  report('Observed: Mailpit confirmation, verified in administration, public count one.')
}
