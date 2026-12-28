const assert = require('node:assert/strict')
const { ownership } = require('./ownership.cjs')

module.exports = async context => {
  const { ids } = await ownership(context)
  const { actions, widgets } = ids
  const fixture = { action: actions.park, first: widgets.fern, second: widgets.pine }
  const indexes = await context.job('daily-counts', { ...fixture, seed: true })
  context.report('Daily indexes ' + indexes)
  console.log('DAILY_COUNTS')
  const result = await context.job('daily-counts', fixture)
  context.report('Daily action, first, second and public action totals ' + result)
  assert.deepEqual(result, [2503, 2501, 1, 7508])
  const { terms, elapsed, plans, storage } = await context.job('query-plans', fixture)
  assert.equal(terms, 20002)
  context.report('Search terms and bulk insertion ms ' + [terms, elapsed])
  context.report('Search data and secondary indexes KiB ' + storage)
  assert.equal(plans['data update'][0][3], 15004)
  assert.equal(plans['subscriber update'][0][3], 5003)
  for (const [label, steps] of Object.entries(plans)) {
    context.report(label + ' ' + steps.map(step => step.join('/')).join(' '))
  }
}
