const assert = require('node:assert/strict')
const fs = require('node:fs')
const read = path => fs.readFileSync(path, 'utf8')
const sum = values => values.reduce((a,b) => a+b, 0)
const round = value => Number(value.toFixed(2))

function percentiles(values) {
  assert(values.length && values.every(Number.isFinite))
  const sorted = [...values].sort((a,b) => a-b)
  return [50,95,99].map(p => sorted[Math.ceil(sorted.length*p/100)-1])
}

function snapshot() {
  const ticks = read('/proc/stat').split('\n')[0].trim().split(/\s+/).slice(1,9).map(Number)
  const vm = read('/proc/vmstat')
  const mem = read('/proc/meminfo')
  return {
    total: sum(ticks), idle: ticks[3]+ticks[4],
    ram: Number(mem.match(/MemTotal:\s+(\d+)/)[1]), free: Number(mem.match(/MemAvailable:\s+(\d+)/)[1]),
    input: Number(vm.match(/pgpgin (\d+)/)[1]), output: Number(vm.match(/pgpgout (\d+)/)[1]),
    cpu: Number(read('/sys/fs/cgroup/cpu.stat').match(/usage_usec (\d+)/)[1]),
    peak: Number(read('/sys/fs/cgroup/memory.peak'))
  }
}

function results(sent, confirmed, events, before, after, report) {
  const samples = [...sent,...confirmed]
  const end = s => s.start+s.elapsed
  const seconds = (Math.max(...confirmed.map(end))-Math.min(...sent.map(s => s.start)))/1000
  report('Seconds, HTTP/s, completed/s, errors ' + [seconds,round(samples.length/seconds),round(confirmed.length/seconds),0])
  for (const label of ['script','page','submit','preview','confirm','search','export','other']) {
    const http = samples.filter(s => s.label === label)
    const group = events.filter(e => e.label === label)
    if (http.length) report(label + ' ms p50/95/99 ' + percentiles(http.map(s => s.elapsed)))
    if (http.length) assert.equal(group.length,http.length)
    if (!group.length) continue
    const total = key => sum(group.map(row => row[key]))
    report(label + ' CPU us app/shutdown totals ' + [total('appUs'), total('shutdownUs')] +
      ' shutdown p50/95/99 ' + percentiles(group.map(row => row.shutdownUs)))
    const sql = ['reads','writes','begin','commit','rollback','sqlMs'].map(k => round(total(k)/group.length))
    const cache = ['G','g','D','P','E','v','created','invalidated'].map(total)
    const peak = Math.max(...group.map(row => row.peak))
    report(label + ' n ' + group.length + ' SQL/request ' + sql + ' cache ' + cache + ' peak KiB ' + Math.ceil(peak/1024))
  }
  assert(events.some(e => e.reads) && events.some(e => e.writes))
  const post = index => sent.find(s => s.label === 'submit' && s.index === index)
  report('POST end to Mailpit ms p50/95/99 ' + percentiles(confirmed.map(s => s.delivered-end(post(s.index)))))
  report('POST start to confirmation end ms p50/95/99 ' + percentiles(confirmed.map(s => end(s)-post(s.index).start)))
  const busy = 100*(1-(after.idle-before.idle)/(after.total-before.total))
  report('Linux CPU %, used/total MiB, disk in/out KiB ' +
    [round(busy),round((after.ram-after.free)/1024),round(after.ram/1024),after.input-before.input,after.output-before.output])
  report('Generator CPU s and peak MiB ' + [round((after.cpu-before.cpu)/1e6),round(after.peak/2**20)])
}
function reportStorage(before, after, report) {
  assert(before.bytes > 0 && after.bytes > 0)
  report('Schema data and indexes KiB before, after, delta ' +
    [before.bytes, after.bytes, after.bytes - before.bytes].map(n => n / 1024))
}

module.exports = { snapshot, results, percentiles, reportStorage }
