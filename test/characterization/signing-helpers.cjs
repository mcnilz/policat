const assert = require('node:assert/strict')
const mailbox = 'http://127.0.0.1:8025/api/v1/'

async function mail(path) {
  const response = await fetch(mailbox + path, { redirect: 'error' })
  assert(response.ok)
  return response.json()
}

async function confirmations(email) {
  const { messages, count } = await mail('search?query=to:' + encodeURIComponent(email))
  const matches = messages.filter(message =>
    message.To.length === 1 && message.To[0].Address === email && message.Subject === 'Confirm local signing')
  assert.equal(matches.length, count)
  return matches
}

async function confirmationLink(match) {
  const message = await mail('message/' + encodeURIComponent(match.ID))
  return message.HTML.match(/href="(http:\/\/127\.0\.0\.1\/validate\/[^"]+)"/)[1]
}

async function checkParticipation(page, petition, { pending, counted, verified, subscribe }) {
  await page.goto('/action/data/' + petition)
  const data = page.locator('#data')
  const text = await data.innerText()
  assert.equal(Number(text.match(/pending verification .*?:\s*(\d+)/)[1]), pending)
  assert.equal(Number(text.match(/Count:\s*(\d+)/)[1]), counted)
  const rows = data.locator('tbody tr')
  assert.equal(await rows.count(), counted)
  if (counted) {
    const column = (await data.locator('th').allInnerTexts()).indexOf('Subscriber')
    assert(column >= 0)
    const cell = rows.locator('td').nth(column)
    assert.equal((await cell.innerText()).split(/\s+/)[0], subscribe ? 'yes' : 'no')
    await cell.getByText(verified ? 'verified' : 'not verified', { exact: true }).waitFor()
  }
}

module.exports = { confirmations, confirmationLink, checkParticipation }
