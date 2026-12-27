const assert = require('node:assert/strict')

module.exports = async ({ browser, session, create, serve, publicForm, report }) => {
  const admin = await session(browser)
  const { petition, embed } = await create(admin)
  const open = async () => {
    await admin.goto('/action/edit/' + petition)
    await admin.locator('a[href="#sec6"]').click()
    report('Opened widget style settings.')
  }
  await open()
  const color = admin.locator('[name="edit_petition[style_button_primary_color]"]')
  assert.equal(await color.getAttribute('type'), 'color')
  await color.fill('#184f73')
  await admin.getByRole('button', { name: 'Save', exact: true }).click()
  await admin.waitForURL('**/action/' + petition)
  await open()
  assert.equal(await color.inputValue(), '#184f73')
  report('Native sign-button swatch retained the saved color.')
  const widget = embed.match(/\/api\/js\/widget\/(\d+)/)[1]
  await admin.goto('/widget/edit/' + widget)
  const override = admin.locator('[name="edit_widget[styling_button_primary_color]"]')
  await override.fill('#194f73')
  await admin.getByText('Save & view', { exact: true }).click()
  await admin.locator('#widget_view code').waitFor()
  report('Saved the widget override.')
  serve(embed)
  const frame = await publicForm(await session(browser), 0)
  const button = frame.getByRole('button', { name: 'Sign', exact: true }).first()
  const background = await button.evaluate(el => getComputedStyle(el).backgroundColor)
  report('Rendered color ' + background)
  assert.equal(background, 'rgb(25, 79, 115)')
  report('Anonymous signing button matches.')
}
