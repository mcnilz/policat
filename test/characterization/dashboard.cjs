const assert = require('node:assert/strict')
const { ownership, login } = require('./ownership.cjs')

module.exports = async helpers => {
  const { job, report } = helpers
  const fixtures = await ownership(helpers)
  const { campaigns, widgets, translations } = fixtures.ids
  const target = await job('dashboard', { campaign: campaigns.north })
  const alternate = {
    campaign: campaigns.south,
    mailing_list: await job('dashboard', { campaign: campaigns.south }),
    petition_text: translations.forest,
    widget: widgets.oak
  }
  const sessions = {}
  for (const actor of ['manager','member','first','outsider','director']) sessions[actor] = await login(helpers, actor, fixtures)
  const headers = { 'X-Requested-With': 'XMLHttpRequest' }
  for (const [table, path, key, field, actor, limited] of [
    ['campaign','/campaign/name/' + campaigns.north,'campaign_name','name','manager','member'],
    ['mailing_list','/target/edit/' + target,'target_list','name','manager','member'],
    ['petition_text','/translation/edit/' + translations.park,'translation','title','member','first'],
    ['widget','/widget/edit/' + widgets.pine,'edit_widget','title','first','director']
  ]) {
    report('Checking ' + table)
    const page = sessions[actor]
    const readForm = async (client, route) => {
      const response = await client.request.get(route, { headers })
      let html = await response.text()
      if (table === 'campaign') html = JSON.parse(html).flatMap(item => item.data?.args || []).find(str => String(str).includes('campaign_name['))
      const form = await client.evaluate(({ html, key }) => {
        const doc = new DOMParser().parseFromString(html, 'text/html')
        const input = doc.querySelector('[name="' + key + '[_csrf_token]"]')
        return input && Object.fromEntries(new FormData(input.form))
      }, { html, key })
      assert(form)
      return form
    }
    const form = await readForm(page, path)
    const name = 'Überörtliche Grüße ' + table
    form[key + '[' + field + ']'] = name
    if (table === 'petition_text') Object.assign(form, {
      'translation[email_validation_body]': 'Confirm #VALIDATION-URL#',
      'translation[body]': '**Grüße** [Info](https://example.test/faq?a=1&b=2)',
      'translation[email_tellyour_body]': 'Please share #REFERER-URL#'
    })
    if (table === 'widget') Object.assign(form, {
      'edit_widget[from_name]': 'Example',
      'edit_widget[from_email]': 'first@example.test'
    })
    const before = await job('dashboard')
    const submit = async (client, data) => {
      const result = await client.request.post(path, { headers, form: data, maxRedirects: 0 })
      assert(result.status() < 500)
      return result.text()
    }
    const token = key + '[_csrf_token]'
    const missing = { ...form }
    delete missing[token]
    await submit(page, missing)
    await submit(page, { ...form, [token]: 'invalid' })
    await submit(await login(helpers, actor, fixtures), form)
    for (const denied of [limited, 'outsider']) await submit(sessions[denied], form)
    const director = sessions.director
    const own = await readForm(director, path.replace(/[0-9]+$/, alternate[table]))
    assert(own[token] && own[token] !== form[token])
    await submit(director, { ...form, [token]: own[token] })
    assert.deepEqual(await job('dashboard'), before)
    const body = await submit(page, form)
    const after = await job('dashboard')
    if (!after.values[table].includes(name)) report('Validation fields ' + Object.keys(JSON.parse(body)[0].data.form_errors).join(','))
    assert(after.values[table].includes(name))
  }
}
