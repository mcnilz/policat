const { randomUUID } = require('node:crypto')
const actors = ['manager', 'director', 'member', 'first', 'second', 'outsider']

const widgets = {
  fern: { campaign: 'north', action: 'park', owner: null },
  pine: { campaign: 'north', action: 'park', owner: 'first' },
  rose: { campaign: 'north', action: 'park', owner: 'second' },
  reed: { campaign: 'north', action: 'lake', owner: null },
  oak:  { campaign: 'south', action: 'forest', owner: null }
}
for (const [label, widget] of Object.entries(widgets)) {
  widget.name = 'Fixture' + label
  widget.email = label + '@example.test'
}

// Explicit grants. Unlisted actors have no access to the resource.
const resources = [
  ['campaign', 'north', ['manager'], ['fern', 'pine', 'rose', 'reed'], ['fern', 'reed']],
  ['campaign', 'south', ['director'], ['oak'], ['oak']],
  ['action', 'park', ['manager', 'member'], ['fern', 'pine', 'rose'], ['fern']],
  ['action', 'lake', ['manager'], ['reed'], ['reed']],
  ['action', 'forest', ['director'], ['oak'], ['oak']],
  ['widget', 'pine', ['first'], ['pine'], ['pine']],
  ['widget', 'rose', ['second'], ['rose'], ['rose']]
]

async function ownership({ job }) {
  const accounts = Object.fromEntries(actors.map(actor => [actor, randomUUID()]))
  const ids = await job('ownership', { accounts, widgets })
  return { ids, accounts, widgets }
}

async function login({ session, browser }, actor, { accounts }) {
  const page = await session(browser)
  await page.goto('/login')
  const form = page.locator('form[action="/guard/login"]')
  await form.locator('[name="signin[username]"]').fill(actor + '@example.test')
  await form.locator('[name="signin[password]"]').fill(accounts[actor])
  await Promise.all([page.waitForNavigation(), form.locator('button[type=submit]').click()])
  return page
}

function* cases({ ids }) {
  for (const [type, key, grants, people, subscribers] of resources) {
    const id = ids[type + 's'][key]
    for (const requested of [false, true]) {
      for (const actor of actors) {
        const subscriber = requested && actor !== 'member'
        const rows = grants.includes(actor) && (!requested || subscriber) ? (subscriber ? subscribers : people) : []
        const path = '/' + type + (requested ? '/data_email/' : '/data/') + id
        yield { actor, type, key, id, requested, subscriber, rows, path }
      }
    }
  }
}

module.exports = { actors, ownership, login, cases }
