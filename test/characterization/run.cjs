const fs = require('node:fs')
const { setTimeout: delay } = require('node:timers/promises')
const { chromium } = require('playwright-core')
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
  const browser = await chromium.launch({ executablePath: '/usr/bin/chromium' })
  try {
    await scenario({ ...helpers, browser, job, report: message => console.log('REPORT ' + message) })
    helpers.checkNetwork()
    console.log('PASS')
  } finally { await browser.close() }
}
run().catch(() => { process.exitCode = 1 })
