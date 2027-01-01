// The only gameplay authority is the compiled Blood function.
function instantiateGame(bytes) {
  const module = new WebAssembly.Module(bytes)
  if (WebAssembly.Module.imports(module).length) throw Error('Unexpected host dependency')
  const core = new WebAssembly.Instance(module).exports
  core.__wasm_call_ctors?.()
  return core
}

export function createSimulation(bytes) {
  const core = instantiateGame(bytes)
  if (typeof core.nile_replay !== 'function') throw Error('Missing nile_replay')
  const errors = ['count', 'route', 'closed', 'silver']

  function replay(orders) {
    if (!Array.isArray(orders) || orders.length > 3) return {error: 'count'}
    for (const id of orders) {
      if (!Number.isInteger(id) || id < 0 || id > 2) return {error: 'route'}
    }
    const word = core.nile_replay(orders.length, orders[0] ?? 0, orders[1] ?? 0, orders[2] ?? 0)
    if (word < 0) {
      if (word < -4) throw Error('Unknown rejection')
      return {error: errors[-word - 1]}
    }
    const turn = (word >>> 13) & 3
    const outcome = word >>> 15
    if (turn !== orders.length || outcome > 2) throw Error('Unexpected state word')
    return {
      turn, grain: (word & 127) - 16, silver: (word >>> 7) & 7,
      used: (word >>> 10) & 7, outcome: ['marching','supplied','stranded'][outcome]
    }
  }
  return replay
}

export function createCampaign(bytes) {
  const core = instantiateGame(bytes)
  if (typeof core.partition_replay !== 'function') throw Error('Missing partition_replay')
  return function replayCampaign(orders) {
    if (!Array.isArray(orders) || orders.length > 6) return {error:'count'}
    let book = 0
    for (const [index, id] of orders.entries()) {
      if (!Number.isInteger(id) || id < 0 || id > 15) return {error:'route'}
      book |= id << (4 * index)
    }
    const word = core.partition_replay(orders.length,book)
    if (word < 0) {
      const error = ['count','route','road','silver','finished'][-word-1]
      if (!error) throw Error('Unknown campaign rejection')
      return {error}
    }
    const turn = word >>> 21 & 7
    const city = word >>> 18 & 7
    if (turn !== orders.length || city > 5) throw Error('Invalid campaign state')
    return {
      turn, city, grain:(word & 127)-16, silver:word >>> 7 & 31, seals:word >>> 12 & 63,
      outcome:['marching','united','starved','expired'][word >>> 24 & 3], cost:word >>> 26
    }
  }
}

export function campaignCode(orders) {
  return JSON.stringify({scenario:'DIA-001',version:1,orders})
}

export function recoverCampaign(text, replay) {
  if (typeof text !== 'string' || text.length > 256) throw Error('Invalid code length')
  const data = JSON.parse(text)
  if (data?.scenario !== 'DIA-001' || data.version !== 1 ||
      Object.keys(data).length !== 3 || replay(data.orders).error)
    throw Error('Invalid campaign')
  return data.orders
}
