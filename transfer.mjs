import {vehicle} from './car.ts'
import {readFileSync, writeFileSync} from 'node:fs'
const load=n=>JSON.parse(readFileSync('public/'+n+'.json'))
const car=vehicle(load('wheel'),load('body'))
const result=[]
car.root.updateMatrixWorld(true)
car.root.traverse(o=>{
if(!o.isMesh)return
let g=o.geometry.clone().applyMatrix4(o.matrixWorld)
const p=g.attributes.position
let points=[],idx=[],lookup=new Map()
for(let i=0;i<p.count;i++){
let v=[p.getX(i),p.getZ(i),p.getY(i)].map(n=>Number(n.toFixed(5))),key=v.join(',')
if(!lookup.has(key)){lookup.set(key,lookup.size);points.push(v)}
idx.push(lookup.get(key))}
let t=g.index?Array.from(g.index.array,i=>idx[i]):idx,tri=[]
for(let i=0;i<t.length;i+=3){let f=[t[i],t[i+2],t[i+1]];if(new Set(f).size===3)tri.push(f)}
let m=o.material
result.push({points,tri,color:m.color.toArray(),alpha:m.opacity,rough:m.roughness??.44,metal:m.metalness??0,coat:m.clearcoat??0})})
writeFileSync('../../work/vehicle-transfer.json',JSON.stringify(result))
console.log(result.length,result.reduce((sum,o)=>sum+o.tri.length,0))
