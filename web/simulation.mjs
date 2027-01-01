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
  return function replayCampaign(orders, cargo=null) {
    if (!Array.isArray(orders) || orders.length > 6) return {error:'count'}
    let book = 0
    for (const [index, id] of orders.entries()) {
      if (!Number.isInteger(id) || id < 0 || id > 15) return {error:'route'}
      book |= id << (4 * index)
    }
    if (cargo && (cargo.id !== 'babylon-0' || !Number.isInteger(cargo.grain) ||
        !Number.isInteger(cargo.recruits) || cargo.grain < 0 || cargo.grain > 6 ||
        cargo.recruits < 0 || cargo.recruits > 3)) return {error:'levy'}
    const word = cargo
      ? core.partition_march(orders.length,book,cargo.grain,cargo.recruits)
      : core.partition_replay(orders.length,book)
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

// A town has one visit, before order zero. An issue is a terminal event in
// that visit. Every march is recomputed from the same opening balance.
export function createPolis(bytes) {
  const {polis_step:step} = instantiateGame(bytes)
  if (typeof step !== 'function') throw Error('Missing polis_step')

  function apply(state, action) {
    if (!Number.isInteger(action) || action < 0 || action > 49) return {error:'order'}
    const old = state?.stock ?? -1
    const layout = state?.plots ?? -1
    const stock = step(old,layout,action,0)
    if (stock < 0) {
      return {error:['order','closed','occupied','timber','full','empty','clear','reserve','capacity'][-stock-1]}
    }
    const plots = step(old,layout,action,1)
    const detail = step(old,layout,action,2)
    if (plots < 0 || detail < 0) throw Error('Inconsistent town transition')
    const cells = Array.from({length:6},(_,i)=>{
      const cell = plots >>> (5*i)
      return {kind:cell & 7,workers:cell >>> 3 & 3}
    })
    const issued = stock >>> 16 & 7
    return {
      stock, plots, cells, grain:stock & 31, timber:stock >>> 5 & 31,
      recruits:stock >>> 10 & 3, tick:stock >>> 12 & 15,
      capacity:detail & 31, idle:detail >>> 5,
      cargo:issued ? {id:'babylon-0',grain:issued-1,recruits:stock >>> 19 & 3} : null
    }
  }
  function town(actions) {
    if (!Array.isArray(actions) || actions.length > 256) throw Error('Invalid town history')
    let state = apply(null,0)
    for (const command of actions) {
      state = apply(state,command)
      if (state.error) throw Error('Invalid settlement order')
    }
    if (!state.cargo && actions.length + 12 - state.tick + 1 > 256)
      throw Error('Not enough space to finish the town')
    return state
  }
  return {apply,town}
}

export function expeditionCode(orders,actions) {
  if (!actions.length) return campaignCode(orders)
  // 256 two-digit commands and six two-digit marches fit in the code field.
  const text = JSON.stringify({scenario:'DIA-002',version:2,orders,actions})
  if (text.length > 1024) throw Error('Campaign code exceeds the save field')
  return text
}

export function restoreExpedition(text,unprovisionedMarch,polis) {
  if (typeof text !== 'string' || text.length > 1024) throw Error('Invalid save size')
  const data = JSON.parse(text)
  if (data?.scenario === 'DIA-001') return {orders:recoverCampaign(text,orders=>unprovisionedMarch(orders,null)),actions:[]}
  if (data?.scenario !== 'DIA-002' || data.version !== 2 || Object.keys(data).length !== 4 ||
      !Array.isArray(data.orders) || !Array.isArray(data.actions) || !data.actions.length)
    throw Error('Invalid expedition')
  const {cargo} = polis.town(data.actions)
  if ((data.orders.length && !cargo) || unprovisionedMarch(data.orders,cargo).error)
    throw Error('Invalid departure')
  return {orders:data.orders,actions:data.actions}
}
