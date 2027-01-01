import {test,expect} from 'bun:test'
import {readFileSync} from 'node:fs'
import {createPolis,createCampaign,expeditionCode,restoreExpedition,campaignCode} from '../web/simulation.mjs'

const bytes = readFileSync(new URL('../web/nile.wasm',import.meta.url))
const polis = createPolis(bytes)
const replay = createCampaign(bytes)
const restore = code => restoreExpedition(code,replay,polis)
const programme = [11,13,28,0,0,0,0,20,32,29,0,0,0]
const levy = [...programme,49]

test('build a granary, put a fourth worker on a farm, then turn a woodcutter into a trainer',()=>{
  const before = polis.town(programme)
  expect(before).toMatchObject({grain:12,timber:0,capacity:16,tick:7,recruits:3,idle:0,cargo:null})
  const after = polis.town(levy)
  expect(after).toMatchObject({grain:6,timber:0,recruits:0,cargo:{id:'babylon-0',grain:6,recruits:3}})
  expect(polis.town([...programme,43])).toMatchObject({grain:12,cargo:{grain:0,recruits:3}})
  for(let command=0;command<50;command++) expect(polis.apply(after,command).error).toBe('closed')
  const orders = [1,2,3,4,0]
  for(let i=0;i<=orders.length;i++) {
    const book = orders.slice(0,i)
    const saved = restore(expeditionCode(book,levy))
    const restored = polis.town(saved.actions)
    expect(restored).toEqual(after)
    expect(replay(saved.orders,restored.cargo).grain).toBe([17,15,14,13,12,6][i])
    expect(replay(saved.orders,restored.cargo).cost).toBe([0,3,3,6,4,6][i])
  }
  expect(replay(orders,after.cargo).outcome).toBe('united')
  expect(replay(orders.slice(0,3)).outcome).toBe('starved')
})

test('a scarce town cannot dispatch, overstaff, exceed storage, or claim a thirteenth harvest',()=>{
  const initial = polis.town([])
  expect(initial).toMatchObject({idle:1,grain:4,timber:8,recruits:0,capacity:8})
  for(const [command,error] of [[49,'reserve'],[1,'occupied'],[25,'full'],[33,'empty'],[37,'clear'],[7.5,'order']])
    expect(polis.apply(initial,command).error).toBe(error)
  expect(polis.apply(polis.town([11]),15).error).toBe('timber')
  expect(polis.apply(polis.town([11,0,0,0,0,0]),39).error).toBe('clear')
  expect(polis.town([11,39])).toMatchObject({timber:3,capacity:8})
  const full = polis.town(Array(12).fill(0))
  expect(full).toMatchObject({grain:8,timber:20,tick:12})
  expect(polis.apply(full,0).error).toBe('closed')
  expect(polis.apply(full,46).error).toBe('reserve')
  expect(polis.apply(full,45).grain).toBe(6)
})

test('v1 stays byte compatible. Drafts, settled campaigns and invalid imports stay distinct',()=>{
  expect(expeditionCode([1,2],[])).toBe(campaignCode([1,2]))
  expect(restore(campaignCode([1,2]))).toEqual({orders:[1,2],actions:[]})
  expect(restore(expeditionCode([],programme)).actions).toEqual(programme)
  const save = JSON.parse(expeditionCode([],levy))
  for(const bad of [{...save,version:3},{...save,cargo:999},{...save,actions:[11],orders:[1]},
    {...save,actions:[...levy,0]},{...save,actions:[...levy,49]},{...save,actions:[null]},
    {...save,actions:[-1]}, {...save,orders:[5]}, {...save,actions:Array(257).fill(1)}])
    expect(()=>restore(JSON.stringify(bad))).toThrow()
  expect(()=>restore('x'.repeat(1025))).toThrow()
  expect(()=>restore(expeditionCode([],Array(122).fill([31,25]).flat()))).toThrow()
  expect(replay([],{id:'babylon-0',grain:4294967296,recruits:2})).toEqual({error:'levy'})
})

// Independent arithmetic over unpacked workplaces. Exercise legal and
// rejected actions at each point without calling the module for expectations.
function model(s,a) {
  const n = structuredClone(s)
  if(n.cargo || (n.tick === 12 && a < 43)) return null
  if(!a) {
    const labour = type=> n.cells.reduce((sum,c)=>sum+(c.kind===type ? c.workers : 0),0)
    n.tick++
    n.timber = Math.min(24,n.timber+labour(2))
    n.grain = Math.max(0,n.grain+labour(1)-1)
    const trained = Math.min(labour(4),3-n.recruits,Math.floor(n.grain/2))
    n.recruits += trained
    n.grain = Math.min(n.capacity,n.grain-trained*2)
  } else if(a<=24) {
    const c = n.cells[Math.floor((a-1)/4)]
    if(c.kind) return null
    c.kind = (a-1)%4+1
    n.timber -= [0,3,3,5,4][c.kind]
    if(c.kind===3) n.capacity+=8
    if(n.timber<0 || n.capacity>24) return null
  } else if(a<=42) {
    const c = n.cells[(a-25)%6]
    if(!c.kind) return null
    if(a>=37) {
      if(c.workers) return null
      if(c.kind===3) n.capacity-=8
      if(n.grain>n.capacity) return null
      c.kind=0
    } else {
      const change = a<=30 ? 1 : -1
      c.workers += change
      n.idle -= change
      if(c.kind===3 || n.idle<0 || c.workers<0 || c.workers>2) return null
    }
  } else {
    n.grain -= a-43
    if(n.grain<6 || (a===43 && !n.recruits)) return null
    n.cargo = {id:'babylon-0',grain:a-43,recruits:n.recruits}
    n.recruits=0
  }
  return n
}

test('1,000 deterministic states × all 50 commands against an independent economy',()=>{
  let seed = 5950, actions = [], state
  const roll = () => seed=(Math.imul(seed,1664525)+1013904223)>>>0
  for(let i=0;i<1000;i++) {
    if(!actions.length) state = {grain:4,timber:8,recruits:0,idle:1,capacity:8,tick:0,cargo:null,
      cells:[1,2,0,0,0,0].map((kind,j)=>({kind,workers:[2,1,0,0,0,0][j]}))}
    const actual = polis.town(actions)
    const choices = []
    for(let a=0;a<50;a++) {
      const expected = model(state,a)
      const result = polis.apply(actual,a)
      if(expected) {
        const {stock,plots,...decoded} = result
        expect(decoded).toEqual(expected)
        if(a<43) choices.push(a)
      } else expect(result.error).toBeTruthy()
    }
    if(!choices.length || actions.length>=60) actions=[]
    else {
      const command = roll()%3===0 ? 0 : choices[roll()%choices.length]
      actions.push(command)
      state=model(state,command)
    }
  }
})

test('full town tape and six seasonal orders round-trip within the portable field',()=>{
  const actions = [...Array(121).fill([31,25]).flat(),11,...Array(12).fill(0),49]
  const orders = [2,3,4,5,4,8]
  const text = expeditionCode(orders,actions)
  expect(actions.length).toBe(256)
  expect(text.length).toBeLessThanOrEqual(1024)
  expect(restore(text)).toEqual({orders,actions})
  expect(expeditionCode(Array(6).fill(12),Array(256).fill(31)).length).toBeLessThanOrEqual(1024)
  expect(()=>restore(campaignCode([1,2,3,4,0]))).toThrow()
})
