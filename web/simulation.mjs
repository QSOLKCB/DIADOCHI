// The only gameplay authority is the compiled Blood function.
export function createSimulation(bytes) {
  const module = new WebAssembly.Module(bytes)
  if (WebAssembly.Module.imports(module).length) throw Error('Unexpected host dependency')
  const core = new WebAssembly.Instance(module).exports
  core.__wasm_call_ctors?.()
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
