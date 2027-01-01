import {startCampaign} from './campaign.mjs'
import {createSimulation, createCampaign, createPolis} from './simulation.mjs'
import {chart} from './routes.mjs'

const el = id => document.getElementById(id)
function switchScenario() {
  const selected = location.hash === '#nile' ? 'nile' : location.hash === '#partition' ? 'partition' : 'polis'
  for (const [id,link,footer,notes,label,name] of [
    ['polis','polis-link','polis-footer','polis-notes','town-title','The Polis'],
    ['partition','campaign-link','campaign-footer','partition-notes','council','The Partition'],
    ['nile','nile-link','nile-footer','river-notes','notes','The Nile Crossing']
  ]) {
    const active = selected === id
    for (const key of [id,footer,notes]) el(key).hidden = !active
    el(link).setAttribute('aria-current',active ? 'page' : 'false')
    if (active) {
      document.querySelector('dialog').setAttribute('aria-labelledby',label)
      document.title = 'DIADOCHI · ' + name
    }
  }
  window.scrollTo(0,0)
}
window.addEventListener('hashchange',switchScenario)
switchScenario()
el('history').onclick = () => document.querySelector('dialog').showModal()

function startGame(replay) {
  const routes = chart(replay)
  const pins = [...el('pins').children]
  const roads = routes.map((_, i) => el('r' + i))
  const messages = [
    ['The vanguard', 'Get three columns to the fort. Each march consumes grain. Pay silver only the first time you use a route.'],
    ['Rising waters', 'Floodwater covers the ford. The second column must cross by ferry or pontoon.'],
    ['The rear guard', 'A raid closes the bridge. The ford is open again. Can your last column reach the fort?']
  ]
  const orders = []
  let selected = 0
  let moving = false
  const buttons = routes.map((route, i) => {
    const button = document.createElement('button')
    const numeral = document.createElement('b')
    numeral.textContent = ['I','II','III'][i]
    const label = document.createElement('span')
    const name = document.createElement('strong')
    name.textContent = route.name
    label.append(name, document.createElement('em'))
    button.append(numeral, label)
    button.onclick = () => {
      if (moving || button.disabled) return
      selected = i
      render()
    }
    pins[i].addEventListener('click', () => button.click())
    el('choices').append(button)
    return button
  })

  function mark(id, fraction) {
    const path = roads[id]
    const p = path.getPointAtLength(path.getTotalLength() * fraction)
    el('standard').setAttribute('transform','translate(' + p.x + ' ' + p.y + ')')
    el('standard').setAttribute('visibility','visible')
  }

  function render() {
    const state = replay(orders)
    const {turn,grain,silver,outcome} = state
    const done = outcome !== 'marching'
    const lost = outcome === 'stranded'
    const previews = routes.map((_,i) => done ? null : replay([...orders,i]))
    if (done) selected = orders.at(-1)
    else if (previews[selected].error) selected = previews.findIndex(next => !next.error)

    el('grain').textContent = Math.max(0,grain)
    el('silver').textContent = silver
    el('arrived').textContent = turn - Number(lost)
    el('phase').textContent = done ? 'After the crossing' : 'Column 0' + (turn+1) + ' / 03'
    el('title').textContent = done ? (lost ? 'Stranded' : 'Fort supplied') : messages[turn][0]
    el('dispatch').textContent = !done ? messages[turn][1] : lost
      ? 'The rear guard ran out of grain ' + (-grain) + ' steps short. The ferry cost less silver than the bridge, but each trip used more grain. Undo an earlier order to try again.'
      : 'All three columns reached the fort with ' + grain + ' grain left. The pontoon saved marching time even after the raid cut off the bridge.'
    el('log').replaceChildren(...routes.map((_,i) => {
      const cell = document.createElement('span')
      cell.textContent = (i+1) + ' · ' + (i < turn ? routes[orders[i]].name : 'Awaiting orders')
      return cell
    }))

    buttons.forEach((button,i) => {
      const next = previews[i]
      const blocked = done || !!next.error
      const route = routes[i]
      button.disabled = blocked
      button.setAttribute('aria-pressed', String(i === selected))
      button.querySelector('em').textContent = done ? route.steps + ' grain per march'
        : next.error === 'closed' ? 'Closed · ' + (turn === 1 ? 'floodwater' : 'enemy raid')
        : next.error === 'silver' ? 'Insufficient silver'
        : route.steps + ' grain · ' + (silver - next.silver) + ' silver'
      for (const node of [roads[i],pins[i]]) {
        node.classList.toggle('active', i === selected)
        node.classList.toggle('blocked', done ? i !== selected : blocked)
      }
    })
    el('roads').append(roads[selected])
    el('standard').setAttribute('visibility','hidden')
    if (done) mark(selected,1 + Math.min(grain,0) / routes[selected].steps)
    const next = previews[selected]
    el('forecast').classList.toggle('danger',!done && next.grain < 0)
    el('forecast').textContent = done ? 'Open Field notes to read about Perdiccas.'
      : next.grain < 0 ? 'Warning · short by ' + (-next.grain) + ' grain'
      : 'After march · ' + next.grain + ' grain · ' + next.silver + ' silver'
    el('march').textContent = done ? 'Try another plan' : 'March west ←'
    el('march').disabled = false
    el('undo').disabled = !turn
    el('reset').disabled = !turn && selected === 0
    el('engine').textContent = 'Blood / WASM · ' + outcome
  }

  function reset() {
    if (moving) return
    selected = 0
    orders.length = 0
    render()
  }
  el('reset').onclick = reset
  el('undo').onclick = () => {
    if (moving || !orders.length) return
    selected = orders.pop()
    render()
  }
  el('march').onclick = () => {
    if (moving) return
    if (replay(orders).outcome !== 'marching') return reset()
    const next = replay([...orders,selected])
    if (next.error) return
    moving = true
    for (const button of [...buttons,el('undo'),el('reset'),el('march')]) button.disabled = true
    el('march').textContent = 'On the march…'
    const start = performance.now()
    const fraction = 1 + Math.min(next.grain,0) / routes[selected].steps
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    function frame(now) {
      const progress = reduced ? 1 : Math.max(0,Math.min(1,(now-start)/950))
      mark(selected,progress*fraction)
      if (progress < 1) return requestAnimationFrame(frame)
      orders.push(selected)
      moving = false
      render()
      el('march').focus({preventScroll:true})
    }
    requestAnimationFrame(frame)
  }
  render()
}

try {
  const bytes = Uint8Array.from(atob(wasmBase64), c => c.charCodeAt(0))
  startGame(createSimulation(bytes))
  startCampaign(createCampaign(bytes),createPolis(bytes))
} catch (error) {
  document.querySelectorAll('main button').forEach(button => {button.disabled = true})
  el('title').textContent = 'Orders unavailable'
  el('dispatch').textContent = 'Cannot start the Blood simulation. Check WebAssembly support and use an intact offline edition.'
  el('objective').textContent = el('title').textContent
  el('mandate').textContent = el('dispatch').textContent
  el('order-form').hidden = true
  el('town-message').textContent = el('dispatch').textContent
  console.error(error)
}
