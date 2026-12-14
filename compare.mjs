import {execFileSync} from "node:child_process"
import {readFileSync} from "node:fs"
import {geo} from "./drive.mjs"
import {network} from "./network.mjs"
// Compare the same camera headings and WGS84 positions with the original synthetic city build.
for(const [id,name] of [[0,"Prague"],[4,"Pardubice"]]){
 let path="public/maps/"+id
 let data=JSON.parse(readFileSync(path+".json"))
 let net=network(data,new Int16Array(readFileSync(path+".bin").buffer))
 let {x,z,h}=net.spawn()
 let [lat,lon]=geo(data.lat,data.lon,x,z)
 let loc=id===0?{lat:data.lat,lon:data.lon,kind:0,name,country:"Czechia"}:{lat,lon,kind:-1,name,country:"Czechia",city:true}
 let pose={lat:loc.lat,lon:loc.lon,x:id===0?x:0,z:id===0?z:0,h}
 console.log(name,{lat,lon,h})
 execFileSync(process.execPath,["play.mjs"],{stdio:"inherit",env:{...process.env,TRIP:JSON.stringify(loc),POSE:JSON.stringify(pose),OFFLINE:"1",FULL:"1",BASE:"baseline-"+name.toLowerCase(),BENCH:"1"}})
}
