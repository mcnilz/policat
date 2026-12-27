const assert = require('node:assert/strict')
const { ownership, login } = require('./ownership.cjs')

module.exports = async (context, guest, updates) => {
  const manager = await login(context, 'manager', await ownership(context))
  for (const [path, form] of updates) {
    const request = { form, maxRedirects: 0 }
    const anonymous = await guest.request.post(path, request)
    context.report('Anonymous settings POST returned ' + anonymous.status())
    assert([200, 401, 403].includes(anonymous.status()))
    if (anonymous.status() === 200) assert.match(await anonymous.text(), /signin\[username\]/)
    const denied = await manager.request.post(path, request)
    assert.equal(denied.status(), 403)
  }
  await manager.context().close()
}
