import {test, expect} from 'bun:test'
import {readFileSync} from 'node:fs'
import {createSimulation} from '../web/simulation.mjs'
import {chart,plan} from '../web/routes.mjs'

const bytes = readFileSync(new URL('../web/nile.wasm',import.meta.url))
const replay = createSimulation(bytes)
const routes = chart(replay)

// Independent reference from the original paper rules. No state decoding,
// planner or WASM calls here. This code never ships with the player.
function reference(orders) {
  const paid = new Set()
  let grain = 56, silver = 6
  for (const [i,id] of orders.entries()) {
    if (id === [-1,2,1][i]) return {error:'closed'}
    if (!paid.has(id)) silver -= [2,5,0][id]
    if (silver < 0) return {error:'silver'}
    paid.add(id)
    grain -= [22,14,20][id]
  }
  return {
    grain, silver, turn:orders.length,
    used:[...paid].reduce((sum,id)=>sum+2**id,0),
    outcome:grain < 0 ? 'stranded' : orders.length === 3 ? 'supplied' : 'marching'
  }
}

test('all 40 order books including every preview, rejection and undo', () => {
  const visited = new Set()
  const totals = {supplied:0,stranded:0,invalid:0}
  function check(orders) {
    visited.add(orders.join())
    const state = replay(orders)
    expect(state).toEqual(reference(orders))
    if (orders.length === 3) {
      totals[state.error ? 'invalid' : state.outcome]++
      return
    }
    for (let id=0;id<3;id++) {
      orders.push(id)
      check(orders)
      orders.pop()
      expect(replay(orders)).toEqual(state)
    }
  }
  check([])
  expect(visited.size).toBe(40)
  expect(totals).toEqual({supplied:2,stranded:4,invalid:21})
})

test('1,000 repeat plans agree on path, length, endpoints and grain', () => {
  for (let i=0;i<1000;i++) {
    const id = i%3
    const {steps,path} = plan(id)
    expect(steps).toBe(56-replay([id]).grain)
    expect(path).toEqual(routes[id].path)
    expect(path.length).toBe(steps+1)
    expect(path[0]).toEqual([15,5])
    expect(path.at(-1)).toEqual([1,5])
  }
  expect(()=>plan(-1)).toThrow()
  expect(()=>chart(()=>({grain:0}))).toThrow()
})

test('reject malformed orders before WebAssembly integer coercion', () => {
  for (const id of [-1,3,1.5,'1',null,Infinity,NaN,2**32]) {
    expect(replay([id])).toEqual({error:'route'})
  }
  for (const input of [null,0,'',[0,0,0,0]]) expect(replay(input)).toEqual({error:'count'})
  expect(replay([1,2])).toEqual({error:'closed'})
  expect(replay([1,0])).toEqual({error:'silver'})
})

test('real offline binary, validated export, no host imports or fallback', () => {
  const html = readFileSync(new URL('../index.html',import.meta.url),'utf8')
  expect(Buffer.from(html.match(/const wasmBase64='([^']+)'/)[1],'base64')).toEqual(bytes)
  const module = new WebAssembly.Module(bytes)
  expect(WebAssembly.Module.imports(module)).toEqual([])
  const {nile_replay} = new WebAssembly.Instance(module).exports
  expect(nile_replay(-1,0,0,0)).toBe(-1)
  expect(nile_replay(3,1,1,3)).toBe(-2)
  expect(nile_replay(2,1,2,0)).toBe(-3)
  expect(nile_replay(2,1,0,0)).toBe(-4)
  expect(()=>createSimulation(bytes.subarray(0,17))).toThrow()
  expect(()=>createSimulation(bytes.subarray(0,8))).toThrow('Missing nile_replay')
})
