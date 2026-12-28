const assert = require('node:assert/strict')
const interval = require('../characterization/jmeter/statement-window.cjs')

const start = [['4', '9007199254740993'], ['6', '123']]
assert.equal(interval(null, start), null)
assert.equal(interval(start, null), null)
assert.equal(interval([], []), null)
assert.equal(interval(start, [start[0]]), null)
assert.equal(interval(start, [start[0], ['5', '123']]), null)
assert.equal(interval(start, [start[0], ['7', '122']]), null)
assert.deepEqual(interval(start, start), {calls: 0, ms: 0})
assert.deepEqual(interval(start, [['5', '9007200254740992'], ['9', '124']]), {calls: 4, ms: 1})
