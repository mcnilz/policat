// A restart or truncated summary invalidates the interval.
module.exports = (before, after) => {
  if (!before?.length || before.length !== after?.length) return null
  let calls = 0n, picoseconds = 0n
  for (let i = 0; i < before.length; ++i) {
    const [oldCalls, oldTime] = before[i].map(BigInt)
    const [newCalls, newTime] = after[i].map(BigInt)
    if (newCalls < oldCalls || newTime < oldTime) return null
    calls += newCalls - oldCalls
    picoseconds += newTime - oldTime
  }
  return {calls: Number(calls), ms: Number(picoseconds / 1000000n) / 1000}
}
