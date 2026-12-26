const assert = require('node:assert/strict')
const fs = require('node:fs/promises')
const { promisify } = require('node:util')
const execFile = promisify(require('node:child_process').execFile)
const { setTimeout: delay } = require('node:timers/promises')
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
    await execFile('/opt/jmeter/bin/jmeter', ['-n', '-t', 'plan.jmx', '-j', '/dev/null', '-l', 'samples.csv',
      '-Jsample_variables=index', ...omit.map(key => '-Jjmeter.save.saveservice.' + key + '=false')], { cwd, timeout: 120000 })
    const [header, ...lines] = (await fs.readFile(cwd + '/samples.csv', 'utf8')).trim().split(/\r?\n/)
    assert.match(header, /^timeStamp,elapsed,label,responseCode,success,(?:"index"|index)$/)
    const failures = lines.filter(line => !/^\d+,\d+,(script|page|submit|confirm),200,true,/.test(line))
    if (failures.length) report('JMeter ' + phase + ' batch HTTP samples, errors: ' + lines.length + ', ' + failures.length)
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

async function mailbox(path) {
  const response = await fetch('http://127.0.0.1:8025/api/v1/' + path,
    { redirect: 'error', signal: AbortSignal.timeout(3000) })
  assert(response.ok)
  return response.json()
}

async function confirmationPath(email) {
  for (let attempt = 0; attempt < 30; attempt++) {
    const { messages } = await mailbox('search?query=to:' + encodeURIComponent(email))
    const matches = messages.filter(m => m.To.some(t => t.Address === email) && m.Subject === 'Confirm local signing')
    if (!matches.length) { await delay(1000); continue }
    assert.equal(matches.length, 1)
    const message = await mailbox('message/' + encodeURIComponent(matches[0].ID))
    return { delivered: Date.parse(matches[0].Created), path: message.HTML.match(/href="http:\/\/127\.0\.0\.1(\/validate\/[a-zA-Z0-9_-]+)"/)[1] }
  }
  throw Error('Missing confirmation')
}

async function confirm(rows, threads, report) {
  const paths = []
  for (const { email } of rows) paths.push(await confirmationPath(email))
  const samples = await batch('confirm', paths.map(item => item.path), threads, report)
  return samples.map(sample => ({ ...sample, delivered: paths[sample.index].delivered }))
}

module.exports = { submit, confirm }
