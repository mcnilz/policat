const assert = require('node:assert/strict')
module.exports = async ({ browser, session, job }) => {
  const guest = await session(browser)
  const before = await job('bounces')
  const result = await guest.request.post('/api/v2/incomming/bounce', { data: { hard: true } })
  assert.equal(result.status(), 403)
  assert.deepEqual(await job('bounces'), before)
}
