const fs = require('node:fs')
const { setTimeout: delay } = require('node:timers/promises')
const playwright = require('playwright-core')
const helpers = require('../browser.cjs')

async function job(name, params = {}) {
  fs.writeFileSync('/exchange/request', JSON.stringify([name, params]))
  console.log('JOB')
  for (let n = 0; n < 600; n++) {
    await delay(100)
    if (!fs.existsSync('/exchange/result')) continue
    const result = JSON.parse(fs.readFileSync('/exchange/result'))
    fs.unlinkSync('/exchange/result')
    return result
  }
  throw Error()
}

async function run() {
  const scenario = require('./' + process.argv[2] + '.cjs')
  const engine = process.argv[3] || 'local'
  const browser = engine === 'local'
    ? await playwright.chromium.launch({ executablePath: '/usr/bin/chromium' })
    : await playwright[engine].launch()
  console.log('REPORT ' + browser.browserType().name() + ' ' + browser.version() + ' on ' + new Date().toISOString().slice(0, 10))
  try {
    await scenario({ ...helpers, browser, job, report: message => console.log('REPORT ' + message) })
    helpers.checkNetwork()
    console.log('PASS')
  } finally { await browser.close() }
}
run().catch(error => {
  const location = error.stack?.match(/\/checks\/([a-z0-9-]+\.cjs:\d+:\d+)/)
  if (location) console.log("REPORT Check failed at " + location[1])
  process.exitCode = 1
})
