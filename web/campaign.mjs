import {startPolis} from './polis.mjs'
import {expeditionCode, restoreExpedition} from './simulation.mjs'

const cities = [
  ['Babylon', 'The council meets here. Return with four seals before the sixth season ends.'],
  ['Susa', 'The treasury of Susiana offers silver. A rich escort can still run out of grain.'],
  ['Ecbatana', 'The highland seat of Media connects the eastern road to the Euphrates.'],
  ['Thapsacus', 'The Euphrates crossing links the roads to Syria. Its grain can carry an army through winter.'],
  ['Damascus', 'The desert roads to Babylon and Egypt each cost two extra grain.'],
  ['Memphis', 'Ptolemy governs Egypt. Its harvest is generous, but the return journey goes through Damascus.']
]
const seasons = ['Summer 323','Autumn 323','Winter 323','Spring 322','Summer 322','Autumn 322']
const slot = 'diadochi.partition.v1'

// Keep the existing localStorage slot. A readwrite transaction runs the
// synchronous compare-and-write exclusively on browsers without Web Locks.
async function withSaveLock(write) {
  if (navigator.locks) return navigator.locks.request(slot,write)
  const db = await new Promise((resolve,reject)=>{
    const request = indexedDB.open('diadochi.save-lock',1)
    request.onupgradeneeded = () => request.result.createObjectStore('campaign')
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
  try {
    await new Promise((resolve,reject)=>{
      const tx = db.transaction('campaign','readwrite')
      tx.oncomplete = () => resolve()
      tx.onabort = () => reject(tx.error)
      tx.objectStore('campaign').get(slot).onsuccess = () => {
        try { write() } catch (error) { reject(error) }
      }
    })
  } finally {
    db.close()
  }
}

export function startCampaign(march, polis) {
  const el = id => document.getElementById(id)
  let knownSave = null
  let replacement

  let orders = []
  const town = startPolis(polis, () => orders.length, () => render(), () => el('save').click())
  const replay = book => march(book,town.state().cargo)
  const saveCode = () => expeditionCode(orders,town.history())
  const towns = [...el('towns').children]
  const roads = [...el('highways').children]
  const target = el('target')
  const trade = el('trade')
  const title = id => cities[id][0]
  const original = replay([])
  const seals = state => cities.filter((_,i)=>state.seals & (1<<i)).length
  const nameOf = order => title(order & 7)
  const candidate = () => Number(target.value) + (trade.checked ? 8 : 0)
  const results = {
    united:['The council agrees', 'Your seals have reached Babylon. The governors will supply the royal army for another year.'],
    starved:['The army goes hungry', 'The escort ran out of grain on the road. A city can only feed the army once it arrives.'],
    expired:['The council has closed', 'Six seasons have passed. You needed four different seals and a final march back to Babylon.']
  }

  function preview() {
    const current = replay(orders)
    const done = current.outcome !== 'marching'
    const destination = Number(target.value)
    const route = [current.city,destination].sort().join('')
    for (const road of roads) {
      road.classList.toggle('chosen', !done && road.dataset.road === route)
      road.classList.toggle('open', !done && road.dataset.road.includes(String(current.city)))
    }
    towns.forEach((town,id) => {
      town.classList.toggle('held', Boolean(current.seals & (1<<id)))
      town.classList.toggle('reachable', !done && !replay([...orders,id]).error)
      town.classList.toggle('current', id === current.city)
      town.classList.toggle('chosen', !done && id === destination)
    })
    const army = el('army')
    const point = towns[current.city].transform.baseVal.getItem(0).matrix
    army.setAttribute('transform','translate(' + point.e + ' ' + point.f + ')')
    const forecast = el('projection')
    forecast.classList.remove('danger')
    if (done) {
      forecast.textContent = current.outcome === 'starved' ? 'Short by ' + (-current.grain) + ' grain'
        : seals(current) + ' seals · ' + current.grain + ' grain remaining'
      return
    }
    const next = replay([...orders,candidate()])
    if (next.error) throw Error('Invalid preview')
    el('insight').textContent = cities[destination][1]
    const earned = next.silver - current.silver + (trade.checked ? 3 : 0)
    const harvest = next.grain - current.grain + next.cost - (trade.checked ? 4 : 0)
    const lost = next.outcome === 'starved'
    const receipt = lost ? 'No income until arrival'
      : 'Arrival  +' + harvest + ' grain, +' + earned + ' silver' + (next.seals !== current.seals ? ', +1 seal' : '')
    el('ledger').textContent = 'March  −' + next.cost + ' grain' + (current.turn === 2 ? ' (winter)' : '') + '\n' + receipt
    forecast.classList.toggle('danger',lost || next.outcome === 'expired')
    forecast.textContent = lost ? 'Defeat · short by ' + (-next.grain) + ' grain'
      : next.outcome === 'expired' ? 'Defeat · the council will close'
      : (next.outcome === 'united' ? 'Victory' : 'After march') + ' · ' + next.grain + ' grain · ' + next.silver + ' silver'
    el('advance').textContent = 'March to ' + title(destination)
  }

  function render(preferred) {
    town.draw()
    const settlement = town.state()
    const cargo = settlement.cargo
    const pending = !cargo && town.history().length > 0
    const state = replay(orders)
    const done = state.outcome !== 'marching'
    const index = done ? state.turn-1 : state.turn
    el('date').textContent = seasons[index] + ' BCE · Season ' + (index+1) + ' of 6'
    el('stock').textContent = Math.max(0,state.grain)
    el('coins').textContent = state.silver
    el('seals').textContent = seals(state) + ' / 4'
    el('camp').textContent = 'Royal army · ' + title(state.city)
    el('objective').textContent = done ? results[state.outcome][0] : 'Four seals in six seasons'
    el('mandate').textContent = done ? results[state.outcome][1] : seals(state) >= 4
      ? 'The governors have pledged their support. Return to Babylon before the council closes.'
      : 'Visit four different cities and return to Babylon. Collect each city’s gift once and one silver in tax on every arrival.'
    el('campaign-engine').textContent = 'Blood / WASM · ' + state.outcome
    el('order-form').hidden = done
    target.replaceChildren()
    for (let i=0; i<cities.length; i++) {
      const next = replay([...orders,i])
      if (!next.error) target.add(new Option(title(i) + '  ·  ' + next.cost + ' grain',String(i)))
    }
    if (preferred !== undefined) target.value = String(preferred & 7)
    else if (!done && seals(state) < 4) {
      const first = [...target.options].find(o => Number(o.value) && !(state.seals & (1<<Number(o.value))))
      if (first) target.value = first.value
    }
    target.disabled = done
    trade.checked = Boolean(preferred & 8)
    trade.disabled = done || Boolean(replay([...orders,Number(target.value)+8]).error)
    el('advance').disabled = done || pending
    el('supply').textContent = cargo
      ? 'Babylon sent ' + cargo.grain + ' grain and ' + cargo.recruits + ' recruits. Town reserve ' + settlement.grain + '. Remaining scout discounts ' + Math.max(0,cargo.recruits-state.turn) + '.'
      : pending ? 'Finish the Babylon dispatch or reset the town before marching.'
      : state.turn ? 'The escort departed without a levy.' : 'Optional · Prepare supplies in Babylon before marching.'
    el('supply-link').hidden = Boolean(state.turn && !cargo)
    if (done) el('advance').textContent = 'Campaign ended'
    el('rewind').disabled = !state.turn
    el('new').disabled = !state.turn && !cargo
    el('save').disabled = false
    const journal = el('journal')
    const route = document.createElement('strong')
    route.textContent = [title(original.city),...orders.map(nameOf)].join(' → ')
    const detail = document.createElement('div')
    if (!orders.length) detail.textContent = 'Alexander is dead. Carry the council’s orders from Babylon. Winter comes in season three.'
    else {
      const before = replay(orders.slice(0,-1))
      const delta = n => n > 0 ? '+' + n : String(n)
      detail.textContent = (state.outcome === 'starved' ? 'March failed' : state.seals !== before.seals ? 'Seal secured' : 'Returned')
        + ' · ' + delta(state.grain-before.grain) + ' grain · ' + delta(state.silver-before.silver) + ' silver'
    }
    journal.replaceChildren(route,detail)
    preview()
  }

  towns.forEach((town,id) => {
    const stamp = document.createElementNS('http://www.w3.org/2000/svg','text')
    stamp.setAttribute('class','stamp')
    stamp.setAttribute('x','-30')
    stamp.setAttribute('y','-12')
    stamp.textContent = '✓'
    town.append(stamp)
    town.addEventListener('click',()=>{
      if (!town.classList.contains('reachable')) return
      target.value = String(id)
      preview()
    })
  })
  target.onchange = trade.onchange = preview
  el('advance').onclick = () => {
    const next = [...orders,candidate()]
    if (!replay(next).error) {
      orders = next
      render()
    }
  }
  el('rewind').onclick = () => render(orders.pop())
  el('new').onclick = () => { orders = []; town.load([]); render() }
  const archive = el('archive')
  let dialogId = 0
  el('save').onclick = () => {
    dialogId++
    town.pause()
    replacement = undefined
    el('write').textContent = 'Save in browser'
    el('code').value = saveCode()
    el('message').textContent = ''
    archive.showModal()
  }
  el('write').onclick = async () => {
    const code = saveCode()
    const confirmed = replacement
    const opened = dialogId
    function write() {
      if (!archive.open || opened !== dialogId) return
      const current = localStorage.getItem(slot)
      if (current !== null && current !== knownSave && current !== code && current !== confirmed) {
        replacement = current
        el('message').textContent = 'A different campaign is saved. Load it or explicitly replace it.'
        el('write').textContent = 'Replace existing save'
        return
      }
      localStorage.setItem(slot,code)
      knownSave = code
      replacement = undefined
      el('write').textContent = 'Save in browser'
      el('message').textContent = 'Saved in this browser.'
    }
    el('write').disabled = true
    try {
      await withSaveLock(write)
    } catch {
      el('message').textContent = 'Storage unavailable. Copy the campaign code instead.'
    } finally {
      el('write').disabled = false
    }
  }
  function restore(browser) {
    try {
      const data = browser ? localStorage.getItem(slot) : el('code').value
      const saved = restoreExpedition(data,march,polis)
      orders = saved.orders
      town.load(saved.actions)
      if (browser) knownSave = data
    } catch {
      el('message').textContent = 'No valid campaign found. Current orders kept.'
      return
    }
    render()
    archive.close()
    location.hash = town.history().length && !town.state().cargo ? 'polis' : 'partition'
  }
  el('read').onclick = () => restore(true)
  el('restore').onclick = () => restore(false)
  render()
}
