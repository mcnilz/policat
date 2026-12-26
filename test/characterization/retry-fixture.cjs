async function retry(guest, frame, email, subscribe = false) {
  const field = key => frame.locator('[name="petition_signing[' + key + ']"]').first()
  await field('fullname').fill('Test Revised')
  await field('email').fill(email)
  await field('country').selectOption('DE')
  await field('subscribe').setChecked(subscribe)
  await field('privacy').check()
  const [response] = await Promise.all([
    guest.waitForResponse(r => r.request().method() === 'POST' && r.url().includes('/sign/')),
    frame.getByText('Sign', { exact: true }).first().click()
  ])
  return response.json()
}

module.exports = { retry }
