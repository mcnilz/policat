const assert = require('node:assert/strict')

module.exports = async ({ browser, session, create, publish, serve, job, report }) => {
  const admin = await session(browser)
  const { petition, embed } = await create(admin)
  await admin.goto('/translation/create/' + petition)
  const german = await publish(admin, 'de', 'Park', 'Unser Park')
  await admin.goto('/translation/create/' + petition)
  await admin.locator('[name="translation[language_id]"]').selectOption('fr')
  await admin.getByText('English fallback (fr) — I accept the privacy policy', { exact: true }).waitFor()
  report('Missing catalog entry identified as English fallback.')
  serve(path => path === '/de' ? german : embed)
  for (const [lang, snippet, inherited, custom] of [
    ['en', embed, 'Action _policy_ for #DATA-OFFICER-NAME#', 'Owner _policy_'],
    ['de', german, 'Aktion _Datenschutz_', 'Eigener _Datenschutz_ für #DATA-OFFICER-NAME#']
  ]) {
    const widget = snippet.match(/\/api\/js\/widget\/(\d+)/)[1]
    const owner = await job('privacy-labels', { widget, label: inherited })
    assert(owner)
    for (const [override, expected] of [['', inherited], [custom, custom], ['', inherited]]) {
      await admin.goto('/widget/edit/' + widget)
      const field = admin.locator('[name="edit_widget[privacy_policy_link_text]"]')
      await field.fill(override)
      const source = override ? 'Custom' : 'Action translation (' + lang + ')'
      const label = expected.replaceAll('_', '').replace('#DATA-OFFICER-NAME#', owner)
      await admin.getByText(source + ' — ' + label, { exact: true }).waitFor()
      report('Saving ' + lang + ' ' + source)
      await admin.getByText('Save & view', { exact: true }).click()
      await admin.locator('#widget_view code').waitFor()
      report('Opening anonymous embed.')
      const guest = await session(browser)
      await guest.goto('http://127.0.0.1:18081/' + lang)
      const frame = guest.frameLocator('iframe').first()
      const consent = frame.getByText(label, { exact: true }).first()
      await consent.getByText(expected.split('_')[1], { exact: true }).click()
      report('Opened linked label.')
      await frame.getByText('Synthetic widget privacy terms.', { exact: true }).first().waitFor()
      assert.equal(await frame.locator('input[type=checkbox][name="petition_signing[privacy]"]').isChecked(), false)
      await guest.context().close()
    }
  }
}
