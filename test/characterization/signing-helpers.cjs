const assert = require('node:assert/strict')
const { setTimeout: delay } = require('node:timers/promises')
const mailbox = 'http://127.0.0.1:8025/api/v1/'

async function mail(path) {
  const response = await fetch(mailbox + path, { redirect: 'error', signal: AbortSignal.timeout(3000) })
  assert(response.ok)
  return response.json()
}

async function recipients(email) {
  const { messages, count } = await mail('search?query=to:' + encodeURIComponent(email))
  assert.equal(messages.length, count)
  for (const message of messages) {
    assert.equal(message.To.length, 1)
    assert(message.To[0].Address === email)
    assert(!message.Cc?.length && !message.Bcc?.length)
  }
  return messages
}

async function confirmations(email, minimum = 0) {
  const deadline = Date.now() + 30000
  do {
    const messages = await recipients(email)
    assert(messages.every(message => message.Subject === 'Confirm local signing'))
    if (messages.length >= minimum) return messages
    await delay(500)
  } while (Date.now() < deadline)
  throw Error('Missing confirmation')
}

async function confirmationLink(match) {
  const message = await mail('message/' + encodeURIComponent(match.ID))
  const links = [...message.HTML.matchAll(/href="(http:\/\/127\.0\.0\.1\/validate\/[a-zA-Z0-9_-]+)"/g)]
  assert.equal(links.length, 1)
  return links[0][1]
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
    assert.equal((await cell.innerText()).split(/\s+/)[0], subscribe === 2 ? 'pending' : subscribe ? 'yes' : 'no')
    await cell.getByText(verified ? 'verified' : 'not verified', { exact: true }).waitFor()
  }
}

async function reviewLink(page, link) {
  const preview = await page.goto(link)
  const button = page.locator('form button')
  if (!await button.count()) return preview
  const [response] = await Promise.all([
    page.waitForResponse(r => r.url() === link && r.request().method() === 'POST'),
    button.click()
  ])
  return response
}

function widgetId(embed) {
  const match = embed.match(/\/api\/js\/widget\/(\d+)/)
  assert(match, 'Missing widget ID in the embed script')
  return match[1]
}

module.exports = { reviewLink, mail, recipients, confirmations, confirmationLink, checkParticipation, widgetId }
