import {NavigationGrid, findPath} from './navigation.mjs'
import {field} from './field.mjs'

export const crossings = [
  {name:'North ferry', row:1},
  {name:'Pontoon bridge', row:5},
  {name:'South ford', row:8}
]

// Each order commits the column to one corridor. Both banks have a common
// approach. Project the grid onto the map separately from the route cost.
export function plan(id) {
  if (!Number.isInteger(id) || !crossings[id]) throw RangeError('Unknown crossing')
  const width = 17, height = 11, row = crossings[id].row
  const start = [15,5], goal = [1,5], blocked = []
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const approach = y === 5 && ((x >= 1 && x <= 4) || (x >= 12 && x <= 15))
      const bank = (x === 4 || x === 12) && y >= Math.min(5,row) && y <= Math.max(5,row)
      const crossing = y === row && x >= 4 && x <= 12
      if (!approach && !bank && !crossing) blocked.push([x,y])
    }
  }
  const grid = new NavigationGrid({width, height, blocked})
  const result = findPath(grid,start,goal)
  const edges = Array.from({length:width*height}, (_,i) => {
    const x = i%width, y = Math.floor(i/width)
    if (!grid.walkable([x,y])) return []
    return [[x,y-1],[x+1,y],[x,y+1],[x-1,y]].filter(p=>grid.walkable(p))
      .map(([u,v])=>u+width*v)
  })
  const distances = field(edges,[goal[0]+goal[1]*width],new Set(),{searches:0,visited:0})
  if (result.status !== 'found' || distances[start[0]+start[1]*width] !== result.cost)
    throw Error('The route planners disagree')
  return {steps:result.cost,path:result.path}
}

export function chart(replay) {
  const initial = replay([])
  return crossings.map((crossing,id)=>{
    const route = plan(id)
    const preview = replay([id])
    if (preview.error || initial.grain - preview.grain !== route.steps)
      throw Error('Map and simulation differ')
    return {...crossing,...route}
  })
}
