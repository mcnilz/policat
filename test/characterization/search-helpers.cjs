const assert = require('node:assert/strict')

async function search(page, { type, id, requested = false }, filters, number = 1) {
  const params = { s: Number(requested) }
  for (const [field, value] of Object.entries(filters)) params['_[' + field + ']'] = value
  const response = await page.request.get('/' + type + '/data/' + id + '/' + number, {
    headers: { 'X-Requested-With': 'XMLHttpRequest' }, params
  })
  assert.equal(response.status(), 200)
  const commands = await response.json()
  await response.dispose()
  const markup = commands.find(command => command.data.selector === '#data').data.args[0]
  return page.evaluate(html => {
    const data = new DOMParser().parseFromString(html, 'text/html').querySelector('#data')
    const headers = Array.from(data.querySelectorAll('th'), th => th.textContent.trim())
    const name = headers.indexOf('Name')
    return {
      count: Number(data.textContent.match(/Count:\s*(\d+)/)[1]),
      pending: Number(data.textContent.match(/pending (?:verification|subscription) .*?:\s*(\d+)/)[1]),
      names: Array.from(data.querySelectorAll('tr[id]'), row => row.cells[name].textContent.trim()),
      subscriber: headers.includes('E-mail')
    }
  }, markup)
}

// One authenticated request against the static export fixtures for concurrent measurements.
async function filteredSearch(page, { ids, records }) {
  const scope = { type: 'campaign', id: ids.campaigns.north }
  const expected = records.filter(row => row.action === 'park' && row.counted)
  const result = await search(page, scope, { s: 'FÍXTURE', p: ids.actions.park })
  assert.equal(result.count, expected.length)
  assert.deepEqual(result.names.sort(), expected.map(row => row.name).sort())
  return result.count
}

module.exports = { search, filteredSearch }
