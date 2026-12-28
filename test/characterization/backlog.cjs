const assert = require('node:assert/strict')
const { confirmations, confirmationLink, reviewLink, mail } = require('./signing-helpers.cjs')

module.exports = async ({ browser, session, create, serve, publicForm, submit, job, report }) => {
  const { petition, embed } = await create(await session(browser), 'backlog')
  const widget = embed.match(/\/api\/js\/widget\/(\d+)/)[1]
  serve(embed)
  const guest = await session(browser)
  const email = 'tail@example.test'
  assert.deepEqual(await job('backlog', { seed: true }), [210,5,0])
  await submit(guest, await publicForm(guest, 0), email)
  const start = Date.now()
  assert.deepEqual(await job('backlog'), [211,5,1])
  let remaining = 211
  for (let batch = 0; batch < 10 && remaining > 5; batch++) {
    const before = Date.now()
    console.log('PROCESS_QUEUE')
    const state = await job('backlog')
    report('Worker and probe ms, remaining, future, linked ' + [Date.now()-before,...state])
    assert(remaining > state[0] && remaining - state[0] <= 100)
    remaining = state[0]
    assert.deepEqual(state, [remaining,5,Number(remaining > 5)])
    if (remaining > 5) assert.equal((await confirmations(email)).length, 0)
  }
  assert.equal(remaining, 5)
  const [message] = await confirmations(email, 1)
  report('Submission response to sink ms ' + (Date.parse(message.Created)-start))
  const inbox = await mail('search?query=to:batch%40example.test&limit=250')
  report('Backlog deliveries ' + inbox.messages.length)
  assert.equal(inbox.messages.length, 205)
  const link = await confirmationLink(message)
  assert.equal((await reviewLink(guest, link)).status(), 200)
  assert.deepEqual((await job('counts', { petition, widget })).counts, [0,1,1])
  assert.equal((await confirmations(email)).length, 1)
}
