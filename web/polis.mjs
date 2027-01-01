// A clock emits integer orders. Only Blood decides what a harvest produces.
export function startPolis(polis, marches, refresh, openSave) {
  const get = id => document.getElementById(id)
  const lots = [...get('lots').children]
  const labels = ['Open land','Farm','Timber yard','Granary','Drill yard']
  const hints = ['', '+1 grain per farmer', '+1 timber per cutter', '+8 grain storage', '2 grain per recruit']
  const plot = get('plot')
  const shipment = get('shipment')
  let actions = []
  let state = polis.town(actions)
  let selected = 2
  let running = false
  let speed = 1
  let elapsed = 0
  let last = 0
  let chosenAmount = null
  let frame
  const locked = () => Boolean(state.cargo || marches())
  const preview = action => polis.apply(state,action)
  const build = type => 4*selected+type
  const open = () => !locked() && state.tick < 12
  const classes = ['','farm','yard','granary','drill']

  function clock() {
    get('cycle').value = state.tick === 12 || locked() ? 5000 : elapsed
    get('work').textContent = running ? 'Pause' : state.tick || elapsed ? 'Resume' : 'Start work'
    get('work').disabled = get('speed').disabled = !open()
    get('speed').textContent = speed + '×'
    get('cycle-label').textContent = 'Harvest ' + state.tick + ' / 12 · ' +
      (locked() ? 'Closed' : state.tick === 12 ? 'Complete' : running ? 'Working' : 'Paused')
    get('town-engine').textContent = 'Blood / WASM · ' + (locked() ? 'closed' : running ? 'working' : 'paused')
    get('polis').classList.toggle('working',running)
  }
  function pause() {
    running = false
    cancelAnimationFrame(frame)
    clock()
    if (state.tick && open()) get('town-message').textContent = 'Work paused. You can still build, assign workers and dispatch.'
  }
  function work(now) {
    if (!running) return
    if (!open() || document.hidden || get('polis').hidden || document.querySelector('dialog[open]')) {
      pause()
      return
    }
    elapsed += Math.max(0,now-last)*speed
    last = now
    while (elapsed >= 5000 && open()) {
      elapsed -= 5000
      order(0)
    }
    if (!open()) pause()
    get('cycle').value = state.tick === 12 ? 5000 : elapsed
    if (running) frame = requestAnimationFrame(work)
  }
  function order(action) {
    if (locked()) return
    // Leave enough of the bounded tape for every remaining harvest and dispatch.
    if (action > 0 && action < 43 && actions.length >= 256-(13-state.tick)) {
      pause()
      get('town-message').textContent = 'Order limit reached. Harvest, dispatch or undo an order.'
      return
    }
    const next = preview(action)
    if (next.error) return
    state = next
    actions.push(action)
    if (state.cargo || state.tick === 12) pause()
    refresh()
  }
  function load(history) {
    const loaded = polis.town(history)
    pause()
    actions = history.slice()
    state = loaded
    elapsed = 0
    chosenAmount = null
    shipment.replaceChildren()
    selected = Math.max(0,state.cells.findIndex(cell=>!cell.kind))
  }
  function select(index) {
    selected = index
    draw()
  }
  function shape(parent,tag,attrs) {
    const item = document.createElementNS('http://www.w3.org/2000/svg',tag)
    for (const [key,value] of Object.entries(attrs)) item.setAttribute(key,value)
    parent.append(item)
    return item
  }
  lots.forEach((group,i)=>{
    group.setAttribute('role','button')
    group.setAttribute('tabindex','0')
    group.addEventListener('click',()=>select(i))
    group.addEventListener('keydown',event=>{
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        select(i)
      }
    })
    shape(group,'use',{href:'#lotShape',class:'site'})
    shape(group,'use',{class:'building'})
    for (const x of [-68,48]) shape(group,'use',{href:'#citizen',x,y:12,class:'crew'})
    shape(group,'rect',{x:-56,y:23,width:112,height:27,rx:12})
    shape(group,'text',{x:0,y:42,'text-anchor':'middle'})
    plot.add(new Option('',String(i)))
  })
  const plans = labels.slice(1).map((name,index)=>{
    const button = document.createElement('button')
    const title = document.createElement('strong')
    const detail = document.createElement('span')
    button.append(title,detail)
    button.onclick = () => order(build(index+1))
    title.textContent = name
    get('plans').append(button)
    return button
  })

  function draw() {
    clock()
    get('food').textContent = state.grain + ' / ' + state.capacity
    get('wood').textContent = state.timber
    get('idle').textContent = state.idle + ' / 4'
    get('troops').textContent = state.recruits + ' / 3'
    get('town-undo').disabled = get('town-reset').disabled = locked() || !actions.length
    get('town-save').disabled = false
    lots.forEach((group,i)=>{
      const {kind,workers} = state.cells[i]
      const label = (i+1) + ' · ' + labels[kind]
      plot.options[i].textContent = 'Plot ' + label
      group.setAttribute('aria-label',label + ', ' + workers + ' workers')
      group.setAttribute('aria-pressed',String(i===selected))
      group.setAttribute('class',classes[kind])
      group.querySelector('.building').setAttribute('href','#lot'+kind)
      group.querySelectorAll('.crew').forEach((person,j)=>person.style.display = j < workers ? '' : 'none')
      group.querySelector('text').textContent = (i+1) + ' · ' + (kind === 3 ? '+8' : kind ? workers + ' / 2' : 'Build')
    })
    plot.disabled = false
    plot.value = String(selected)
    const {kind,workers} = state.cells[selected]
    get('management').hidden = locked() || state.tick === 12
    get('shipping').hidden = locked()
    get('return-army').hidden = !locked()
    get('plans').hidden = Boolean(kind)
    get('workplace').hidden = !kind
    get('product').textContent = hints[kind] + (kind===4 ? ' · up to three' : '')
    get('assigned').textContent = kind === 3 ? 'No workers needed' : workers + ' / 2 workers'
    get('plus').disabled = Boolean(preview(25+selected).error)
    get('minus').disabled = Boolean(preview(31+selected).error)
    get('demolish').disabled = Boolean(preview(37+selected).error)
    get('demolish').textContent = workers ? 'Release workers to clear' : get('demolish').disabled
      ? 'Grain still in storage' : 'Clear site · no refund'
    plans.forEach((button,i)=>{
      const next = preview(build(i+1))
      button.disabled = Boolean(next.error)
      button.lastChild.textContent = next.error === 'capacity' ? 'Storage full'
        : next.error ? 'Need timber' : (state.timber-next.timber) + ' timber'
    })
    const forecast = preview(0)
    const delta = n => n>0 ? '+'+n : String(n)
    get('yield').textContent = forecast.error ? '' : 'Next harvest · ' +
      delta(forecast.grain-state.grain) + ' grain · ' + delta(forecast.timber-state.timber) +
      ' wood · ' + delta(forecast.recruits-state.recruits) + ' recruits'
    const previous = chosenAmount
    shipment.replaceChildren()
    for (let amount=6;amount>=0;amount--) {
      const next = preview(43+amount)
      if (!next.error) shipment.add(new Option(amount + ' grain · leave ' + next.grain + ' in town',String(amount)))
    }
    if (previous && [...shipment.options].some(o=>o.value===previous)) shipment.value = previous
    const ready = shipment.options.length > 0
    if (!ready) shipment.add(new Option('Reserve six grain first',''))
    shipment.disabled = get('issue').disabled = !ready
    get('issue').textContent = ready ? 'Dispatch with ' + state.recruits + (state.recruits===1?' recruit':' recruits') : 'Awaiting surplus'
    const cargo = state.cargo
    get('town-heading').textContent = locked() ? 'The escort has left' : state.tick===12 ? 'Harvests complete' : 'Supply the escort'
    get('town-intro').textContent = cargo
      ? 'Issued ' + cargo.grain + ' grain and ' + cargo.recruits + ' recruits. Babylon kept ' + state.grain + ' grain. Each scout saves one grain on a separate opening march.'
      : locked() ? 'The army left without a levy. Undo the marches to reopen the town.'
      : 'Keep six grain for Babylon. Send up to six surplus grain and all recruits to the army.'
    get('town-message').textContent = locked() ? 'The town ledger is sealed. Continue in The Partition.'
      : state.tick === 12 ? ready ? 'Choose the levy and dispatch the escort.' : 'No surplus. Undo a harvest or reset the town.'
      : kind && kind!==3 && !workers ? state.idle ? 'Assign a worker here to begin production.'
        : 'All four workers are busy. Release one at another plot to staff this building.'
      : !actions.length ? 'Choose an open plot and build, then start work. Each harvest takes five seconds.'
      : running ? 'Households eat first. Pause at any time to reassign workers.'
      : 'Work paused. You can still build, assign workers and dispatch.'
  }

  plot.onchange = () => select(Number(plot.value))
  get('plus').onclick = () => order(25+selected)
  get('minus').onclick = () => order(31+selected)
  get('demolish').onclick = () => order(37+selected)
  get('town-undo').onclick = () => { load(actions.slice(0,-1)); refresh() }
  get('town-reset').onclick = () => { load([]); refresh() }
  get('town-save').onclick = openSave
  shipment.onchange = () => { chosenAmount = shipment.value }
  get('issue').onclick = () => {
    order(43+Number(shipment.value))
    if (state.cargo) location.hash = 'partition'
  }
  get('speed').onclick = () => { speed = speed===1 ? 3 : 1; clock() }
  get('work').onclick = () => {
    if (running) return pause()
    if (!open()) return
    running = true
    last = performance.now()
    draw()
    frame = requestAnimationFrame(work)
  }
  document.addEventListener('visibilitychange',()=>{ if (document.hidden) pause() })
  window.addEventListener('hashchange',pause)
  window.addEventListener('pagehide',pause)
  get('history').addEventListener('click',pause)
  return {state:()=>state, history:()=>actions.slice(), load, pause, draw}
}
