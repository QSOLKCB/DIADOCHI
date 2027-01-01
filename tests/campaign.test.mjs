import {test, expect} from 'bun:test'
import {readFileSync} from 'node:fs'
import {createCampaign, campaignCode, recoverCampaign} from '../web/simulation.mjs'

const bytes = readFileSync(new URL('../web/nile.wasm',import.meta.url))
const replay = createCampaign(bytes)
const targets = [[1,2,3,4],[0,2],[0,1,3],[0,2,4],[0,3,5],[4]]
const grants = [[0,0],[1,4],[2,2],[5,0],[3,1],[9,0]]
const winter = [0,0,3,0,0,0]

function step(state,order) {
  const city = order % 8
  if (!targets[state.city].includes(city)) return {error:'road'}
  const buy = order >= 8
  if (buy && state.silver < 3) return {error:'silver'}
  const turn = state.turn+1
  const cost = (['04','45'].includes([state.city,city].sort().join('')) ? 6 : 4) + winter[state.turn]
  const grain = state.grain + (buy ? 4 : 0) - cost
  const silver = state.silver - (buy ? 3 : 0)
  if (grain < 0) return {...state,grain,silver,cost,turn,outcome:'starved'}
  const fresh = city !== 0 && !(state.seals & 2**city)
  const seals = state.seals + (fresh ? 2**city : 0)
  const [food,tax] = fresh ? grants[city] : [0,0]
  const won = city === 0 && seals.toString(2).split('1').length >= 5
  return {city,seals,turn,cost,grain:grain+food,silver:silver+tax+1,
    outcome:won ? 'united' : turn===6 ? 'expired' : 'marching'}
}

test('every reachable history, each next order and all save continuations agree',()=>{
  const counts = {marching:0,united:0,expired:0,starved:0}
  function explore(orders,state) {
    counts[state.outcome]++
    const loaded = recoverCampaign(campaignCode(orders),replay)
    expect(loaded).toEqual(orders)
    expect(replay(loaded)).toEqual(state)
    if (state.outcome !== 'marching') {
      expect(replay([...loaded,0]).error).toBe(state.turn===6 ? 'count' : 'finished')
      return
    }
    for (const buy of [0,8]) {
      for (let id=0;id<6;id++) {
        const order = id+buy
        const next = step(state,order)
        const book = [...loaded,order]
        expect(replay(book)).toEqual(next)
        if (!next.error) explore(book,next)
      }
    }
    expect(replay(orders)).toEqual(state)
  }
  explore([],{city:0,grain:11,silver:2,turn:0,seals:0,cost:0,outcome:'marching'})
  console.log('Campaign histories',JSON.stringify(counts))
  expect(counts.united).toBe(347)
  expect(counts.expired).toBeGreaterThan(0)
  expect(counts.starved).toBeGreaterThan(0)
})

test('map edges match the rule book and the Blood export',()=>{
  const svg = readFileSync(new URL('../web/partition.svg',import.meta.url),'utf8')
  const roads = [...svg.matchAll(/data-road="(\d\d)"/g)].map(m=>m[1])
  for (let i=0;i<6;i++) {
    const neighbours = roads.filter(e=>e.includes(String(i))).map(e=>Number(e.replace(String(i),''))).sort()
    expect(neighbours).toEqual(targets[i])
  }
  const {partition_replay:raw} = new WebAssembly.Instance(new WebAssembly.Module(bytes)).exports
  expect(raw(0,1)).toBe(-1)
  expect(raw(7,0)).toBe(-1)
  expect(raw(1,6)).toBe(-2)
  expect(raw(1,5)).toBe(-3)
  expect(raw(1,9)).toBe(-4)
  expect(raw(4,513)).toBe(-5)
})

test('reject malformed saves including attempted stock overrides and post-game orders',()=>{
  for (const order of [undefined,NaN,'1',-1,2.5,16,2**32]) expect(replay([order]).error).toBe('route')
  const good = JSON.parse(campaignCode([1,2]))
  for (const input of ['{', 'x'.repeat(257), null, 'null', JSON.stringify({...good,version:2}),
    JSON.stringify({...good,scenario:'DIA-000'}), JSON.stringify({...good,grain:100}),
    ...[null,'1',[false],[0],[5],[9],[7],[1,0,2,3],[1,2,11,4,0,1],Array(7).fill(1)].map(campaignCode)]) {
    expect(()=>recoverCampaign(input,replay)).toThrow()
  }
})

test('last-season return via Memphis wins, deadline and shortages remain distinct',()=>{
  expect(replay([2,3,4,5,4,8])).toMatchObject({outcome:'united',grain:1,silver:8,city:0})
  expect(replay([1,2,11,4,0])).toMatchObject({outcome:'united',grain:1,silver:11,turn:5})
  expect(replay([1,0,2])).toMatchObject({outcome:'starved',city:0,grain:-3})
})
