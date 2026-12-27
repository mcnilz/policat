const assert = require('node:assert/strict')
const { ownership, login } = require('./ownership.cjs')

module.exports = async helpers => {
  const fixtures = await ownership(helpers)
  const { park, forest } = fixtures.ids.actions
  const page = await login(helpers, 'member', fixtures)
  const headers = { 'X-Requested-With': 'XMLHttpRequest' }
  const text = '**Grüße** [Info](https://example.test/faq?a=1&b=2) <object>test</object> <script>test</script>'
  const preview = await page.request.post('/action/markdown-preview', { headers, form: { text } })
  const { html } = await preview.json()
  assert.match(html, /<strong>Grüße<\/strong>/)
  assert.match(html, /https:\/\/example.test\/faq/)
  assert.doesNotMatch(html, /<(object|script)/i)
  assert.deepEqual(await helpers.job('media', { links: true }), [true, false, false])
  const source = await page.request.get('/action/files/' + park)
  const { form, field, image } = await page.evaluate(html => {
    const doc = new DOMParser().parseFromString(html, 'text/html')
    const file = doc.querySelector('input[type=file]')
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 4
    return { form: Object.fromEntries(new FormData(file.form)), field: file.name, image: canvas.toDataURL().split(',')[1] }
  }, await source.text())
  const upload = (id, name, data, mime = 'image/png') => page.request.post('/action/files_upload/' + id, {
    headers, form: { ...form, [field]: 'data:' + mime + ';name=' + name + ';base64,' + data }
  })
  const before = await helpers.job('media')
  await upload(forest, 'other.png', image)
  await upload(park, 'bad.png', Buffer.from('not an image').toString('base64'))
  await upload(park, 'wrong.jpg', image, 'image/jpeg')
  await upload(park, 'invalid.png', image.slice(0, 40))
  assert.deepEqual(await helpers.job('media'), before)
  helpers.report('Foreign action and malformed or mislabeled media rejected')
  const accepted = await upload(park, 'sample.png', image)
  helpers.report('Upload response ' + accepted.status())
  assert.equal(accepted.status(), 200)
  const result = await helpers.job('media')
  assert.equal(result.files, before.files + 1)
  assert.equal(result.media.length, 1)
  assert.match(result.media[0].filename, /^[a-z0-9_-]+\.png$/i)
  const picture = await page.request.get('/media/' + park + '/sample.png')
  assert.equal(picture.headers()['content-type'].split(';')[0], 'image/png')
  assert.equal(picture.headers()['x-content-type-options'], 'nosniff')
  assert.equal((await picture.body()).toString('base64'), image)
}
