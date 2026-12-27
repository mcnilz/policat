const { chromium } = require('playwright-core')
const assert = require('node:assert/strict')
const http = require('node:http')
const fs = require('node:fs')
const { randomUUID } = require('node:crypto')
const app = 'http://127.0.0.1'
const host = app + ':18081'
const mailbox = app + ':8025'
const delay = ms => new Promise(resolve => setTimeout(resolve, ms))
let stage = 'launch'
let blocked = false

async function session(browser, options = {}) {
  const context = await browser.newContext({ ...options, baseURL: app, serviceWorkers: 'block' })
  context.setDefaultTimeout(10000)
  await context.route('**/*', route => {
    if ([app, host].includes(new URL(route.request().url()).origin)) return route.continue()
    blocked = true
    return route.abort()
  })
  context.on('response', response => {
    if (response.status() >= 400 && ['script','stylesheet','image'].includes(response.request().resourceType())) blocked = true
  })
  return context.newPage()
}

async function create(page, id = Date.now(), verification = '1') {
  stage = 'login'
  await page.goto('/login')
  const login = page.locator('form[action="/guard/login"]')
  await login.locator('[name="signin[username]"]').fill('admin@example.test')
  await login.locator('[name="signin[password]"]').fill(fs.readFileSync('/run/admin','utf8'))
  await Promise.all([page.waitForNavigation(), login.locator('button[type=submit]').click()])
  await page.goto('/admin')
  await page.locator('a[href="/admin/user"]').first().waitFor({state:'attached'})
  stage = 'campaign'
  const field = name => page.locator('[name="' + name + '"]')
  const click = text => page.getByText(text, {exact:true}).first().click()
  await page.goto('/action/new')
  await field('new_petition[name]').fill('Local action ' + id)
  await field('new_petition[new_campaign]').fill('Local campaign ' + id)
  await click('Save & go to actions texts and translations')
  await page.waitForURL('**/translation/create/*')
  const petition = new URL(page.url()).pathname.split('/').pop()
  const embed = await publish(page, 'en', 'Local petition', 'Protect our local park')
  stage = 'verification setting'
  await page.goto('/action/edit/' + petition)
  await field('edit_petition[validation_required]').selectOption(verification, {force:true})
  await click('Save')
  await page.waitForURL('**/action/' + petition)
  return { petition, embed }
}

async function publish(page, language, title, body) {
  const field = name => page.locator('[name="' + name + '"]')
  const click = text => page.getByText(text, {exact:true}).first().click()
  stage = 'translation'
  await field('translation[language_id]').selectOption(language, {force:true})
  const fields = {
    title, body,
    email_validation_subject: 'Confirm local signing',
    email_validation_body: '[Confirm](#VALIDATION-URL#)',
    email_tellyour_subject: 'Share', email_tellyour_body: 'Share this petition',
    privacy_policy_body: 'Synthetic test data only.'
  }
  for (const [key,value] of Object.entries(fields)) await field('translation[' + key + ']').fill(value)
  await field('translation[status]').selectOption('4', {force:true})
  await click('Save & and create new widget from this translation')
  await page.waitForURL('**/widget/new/*')
  stage = 'widget'
  await click('Save & view')
  const embed = (await page.locator('#widget_view code').innerText()).trim()
  assert.match(embed, /\/api\/js\/widget\/\d+/)
  return embed
}

async function publicForm(page, count, path = '') {
  await page.goto(host + path)
  const frame = page.frameLocator('iframe').first()
  await frame.getByText('Protect our local park').first().waitFor()
  await frame.getByText('Sign the petition', {exact:true}).first().waitFor()
  await frame.getByText(new RegExp('^' + count + ' participants?$','i')).first().waitFor({timeout:3000})
  return frame
}

async function checkAdmin(page, petition, confirmed) {
  await page.goto('/action/data/' + petition)
  const data = page.locator('#data')
  const text = await data.innerText()
  assert.match(text, new RegExp('pending verification .*?:\\s*' + (confirmed ? 0 : 1)))
  assert.match(text, new RegExp('Count:\\s*' + (confirmed ? 1 : 0)))
  if (confirmed) await data.getByText('verified',{exact:true}).first().waitFor()
}

async function confirm(page, email) {
  stage = 'mail capture'
  console.log('PROCESS_QUEUE')
  for (let attempt = 0; attempt < 30; attempt++) {
    await delay(1000)
    const result = await fetch(mailbox + '/api/v1/search?query=to:' + encodeURIComponent(email))
    const { messages } = await result.json()
    const match = messages.find(m => m.To.some(t => t.Address === email) && m.Subject === 'Confirm local signing')
    if (!match) continue
    stage = 'message link'
    const message = await (await fetch(mailbox + '/api/v1/message/' + match.ID)).json()
    const link = message.HTML.match(/href="(http:\/\/127\.0\.0\.1\/validate\/[^"]+)"/)[1]
    assert.equal((await page.goto(link)).status(), 200)
    await page.locator("form button").click()
    return
  }
  throw Error()
}

function serve(embed) {
  const server = http.createServer((req,res) => {
    res.setHeader('Content-Type','text/html')
    const widget = typeof embed === 'function' ? embed(req.url) : embed
    res.end('<!doctype html><body>' + widget + '</body>')
  })
  server.listen(18081,'127.0.0.1').unref()
}

async function submit(guest, frame, email, subscribe, button = 'Sign') {
  const field = key => frame.locator('[name="petition_signing[' + key + ']"]').first()
  await field('fullname').fill('Test Supporter')
  await field('email').fill(email)
  await field('country').selectOption('DE')
  if (subscribe !== undefined) {
    await frame.locator('input[type=checkbox][name="petition_signing[subscribe]"]').setChecked(subscribe)
  }
  await frame.locator('input[type=checkbox][name="petition_signing[privacy]"]').check()
  await Promise.all([
    guest.waitForResponse(r => r.request().method() === 'POST' && r.url().includes('/sign/')),
    frame.getByText(button,{exact:true}).first().click()
  ])
}

async function waitForCount(guest, count, path) {
  const limit = Date.now() + 90000
  while (true) {
    try { await publicForm(guest,count,path); break }
    catch (error) { if (Date.now() > limit) throw error }
    await delay(3000)
  }
}

async function run() {
  const browser = await chromium.launch({executablePath:'/usr/bin/chromium'})
  try {
    const admin = await session(browser)
    stage = 'shared dashboard and pledge assets'
    for (const asset of ['js/jquery-dashboard.min.js','js/popper.min.js',
      'js/bootstrap4.min.js','js/frontend.js','css/bootstrap4.min.css','css/bootstrap-custom.css',
      'css/frontend4.css','css/frontend_print.css','js/jquery-widget.min.js','js/policat_widget.js',
      'css/policat_widget.css']) {
      const response = await admin.request.get('/' + asset.replace('/', '/dist/'))
      assert.equal(response.status(), 200)
      assert((await response.body()).length > 0)
    }
    const { petition, embed } = await create(admin)
    stage = 'embed'
    serve(embed)
    const guest = await session(browser)
    const frame = await publicForm(guest, 0)
    console.log('English widget ready, count 0')
    stage = 'signing'
    const email = randomUUID() + '@example.test'
    await submit(guest, frame, email)
    stage = 'pending'
    await checkAdmin(admin,petition,false)
    await publicForm(guest,0)
    console.log('Pending signing excluded')
    await confirm(guest,email)
    stage = 'verified'
    await checkAdmin(admin,petition,true)
    stage = 'counter refresh'
    await waitForCount(guest, 1)
    stage = 'network and assets'
    assert(!blocked)
    console.log('Verified in administration, public count 1')
  } finally { await browser.close() }
}
module.exports = { session, publish, create, publicForm, checkAdmin, confirm, serve, submit, waitForCount, checkNetwork: () => assert(!blocked) }

if (require.main === module) run().catch(() => {
  console.error('Browser check failed during ' + stage)
  process.exitCode = 1
})
