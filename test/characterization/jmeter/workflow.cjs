const assert = require('node:assert/strict')
const fs = require('node:fs/promises')
const { promisify } = require('node:util')
const execFile = promisify(require('node:child_process').execFile)
const { confirmations, confirmationLink } = require('../signing-helpers.cjs')
const plan = require('./plan.cjs')

async function batch(phase, input, threads, report) {
  assert(Number.isInteger(threads) && threads >= 1 && threads <= 16)
  assert(input.length && input.length <= 1000)
  const cwd = await fs.mkdtemp('/tmp/jmeter-')
  try {
    await fs.writeFile(cwd + '/widgets.csv', input.map((line, i) => line + ',' + i).join('\n') + '\n')
    await fs.writeFile(cwd + '/plan.jmx', plan(phase, threads))
    const omit = ['url', 'response_message', 'assertion_results_failure_message', 'thread_name',
      'data_type', 'bytes', 'sent_bytes', 'thread_counts', 'latency', 'idle_time', 'connect_time']
    report('Running JMeter ' + phase + ' batch.')
    let processFailed = false
    await execFile('/opt/jmeter/bin/jmeter', ['-n', '-t', 'plan.jmx', '-j', '/dev/null', '-l', 'samples.csv',
      '-Jsample_variables=index', ...omit.map(key => '-Jjmeter.save.saveservice.' + key + '=false')], { cwd, timeout: 120000 }).catch(() => { processFailed = true })
    const csv = await fs.readFile(cwd + '/samples.csv', 'utf8').catch(() => '')
    if (!csv.trim()) report('No readable samples for ' + phase + ', planned inputs ' + input.length)
    const [header, ...lines] = csv.trim().split(/\r?\n/)
    assert.match(header, /^timeStamp,elapsed,label,responseCode,success,(?:"index"|index)$/)
    const failures = lines.filter(line => !/^\d+,\d+,(script|page|submit|confirm),200,true,/.test(line))
    if (failures.length) report('JMeter ' + phase + ' batch HTTP samples, errors: ' + lines.length + ', ' + failures.length)
    const attempts = lines.filter(line => line.split(',')[2] === phase)
    report(phase + ' planned, attempted, failed ' +
      [input.length, attempts.length, failures.filter(line => line.split(',')[2] === phase).length])
    assert(!processFailed)
    const samples = lines.map(line => {
      const [start, elapsed, label, status, success, index] = line.split(',')
      assert(['script', 'page', 'submit', 'confirm'].includes(label))
      if (success !== 'true') report('Failed JMeter operation: ' + label + (/^\d{3}$/.test(status) ? ' HTTP ' + status : ' transport error'))
      assert.equal(success, 'true')
      assert.equal(status, '200')
      assert.match(index, /^(?:"\d+"|\d+)$/)
      return { index: Number(index.replaceAll('"','')), start: Number(start), elapsed: Number(elapsed), label }
    })
    for (const label of phase === 'submit' ? ['script', 'page', 'submit'] : ['confirm']) {
      const count = samples.filter(sample => sample.label === label).length
      report('Successful JMeter ' + label + ' requests: ' + count)
      assert.equal(count, input.length)
      assert.deepEqual(samples.filter(s => s.label === label).map(s => s.index).sort((a,b) => a-b), input.map((_,i) => i))
    }
    return samples
  } finally { await fs.rm(cwd, { recursive: true, force: true }) }
}

function submit(rows, threads, report) {
  return batch('submit', rows.map(({ widget, email, fields = {}, duplicate = false }) => {
    assert.match(String(widget), /^[1-9]\d*$/)
    assert.match(email, /^[a-z0-9._+-]+@example\.test$/)
    const form = new URLSearchParams()
    const values = { fullname: 'Test Supporter', country: 'DE', privacy: '1', ...fields, email }
    for (const [field, value] of Object.entries(values)) if (value !== null) form.set('petition_signing[' + field + ']', value)
    return widget + ',' + form + ',' + (duplicate ? 'duplicate' : 'valid')
  }), threads, report)
}

async function confirmationPath(email) {
  const messages = await confirmations(email, 1)
  assert.equal(messages.length, 1)
  const [message] = messages
  const link = await confirmationLink(message)
  const preview = await fetch(link, { redirect: 'error' })
  assert.equal(preview.status, 200)
  const cookie = preview.headers.getSetCookie().find(value => value.startsWith('review_')).split(';')[0]
  const approval = (await preview.text()).match(/name="approval" value="([a-f0-9]+)"/)[1]
  return { delivered: Date.parse(message.Created), path: [new URL(link).pathname, cookie, 'approval=' + approval].join(',') }
}

async function confirm(rows, threads, report) {
  const paths = []
  for (const { email } of rows) paths.push(await confirmationPath(email))
  const samples = await batch('confirm', paths.map(item => item.path), threads, report)
  return samples.map(sample => ({ ...sample, delivered: paths[sample.index].delivered }))
}

module.exports = { submit, confirm }
