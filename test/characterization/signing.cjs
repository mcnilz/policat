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
  report('Actor: supporter. Action: submit. Expect one pending and zero public participants.')
  const email = 'supporter@example.test'
  await submit(guest, await publicForm(guest, 0), email)
  await checkAdmin(admin, petition, false)
  await publicForm(guest, 0)
  await observe([1,0,0])
  report('Observed: one pending in administration, public count zero.')
  report('Action: process queue and follow matching message. Expect one verified participant.')
  await confirm(guest, email)
  await checkAdmin(admin, petition, true)
  await observe([0,1,1])
  await waitForCount(guest, 1)
  report('Observed: Mailpit confirmation, verified in administration, public count one.')
}
