import * as T from "three/webgpu";
import {load} from "./district";

// OpenFreeMap extract 4, local ring and edge indices, checked against
// ČÚZK BU.2600060 and BU.2595280. Never use these indices on another city.
const parcels=new Map([[4922,16.9],[3818,12.6],[4310,13.55],[4923,15.4],[529,13.55],[5060,19.5]]);
export function civicSquare(group,net,cx,cz,night,geometry,add,tree){
 if(net.data.lon!==15.779||Math.hypot(cx,cz)>480)return;
 const near=Math.hypot(cx,cz)<183;
 if(near)garden(net,group,cx,cz,add,tree,night,geometry);
 const stone=geometry(group,new T.MeshStandardMaterial({map:load('plaster','diff'),normalMap:load('plaster','normal'),normalScale:new T.Vector2(.29,.29),vertexColors:true,side:T.DoubleSide,roughness:.79}),true);
 const brick=geometry(group,new T.MeshStandardMaterial({map:load('civic','diff'),normalMap:load('civic','normal'),normalScale:new T.Vector2(.58,.58),aoMap:load('civic','arm'),roughnessMap:load('civic','arm'),roughness:.88,side:T.DoubleSide,vertexColors:true}),true);
 const glass=geometry(group,new T.MeshPhysicalMaterial({vertexColors:true,roughness:.115,metalness:.22,clearcoat:.6,side:T.DoubleSide,userData:{pane:true}}),true);
 const light=geometry(group,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),true);
 const trim=geometry(group,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.49,metalness:.18}),true);
 const patina=0x75937d, chalk=0xf5ebd6, ash=0xc0ad95, bronze=0x443832;
 const joints=0x827665;
 function front({id,j,x,z,a,b,side,len,base,top,piece}){
   if(!parcels.has(id))return false;
   const school=id===4310||id===529||id===4923;
   const wing=id===3818||id===5060, tower=id===4922&&j===31;
   const main=id===4922&&j===33, long=id===4310&&j===24;
   const high=id===4923;
   const H=top-base, bays=main?21:tower?4:wing&&j===2?9:long?10:Math.max(1,Math.round(len/3.37));
   const span=len/bays;
   const gold=new T.Color().setRGB(1.59,1.20,.69);
   const plaster=new T.Color().setRGB(2.29,2.21,2.05);
   const cladding=new T.Color().setRGB(1.84,1.69,1.53);
   const shade=new T.Color();
   function panel(buf,col,corners){
     for(const [u,y,d] of corners){
       let lightness=buf===light?1:(.83+.17*Math.min(1,Math.max(0,y/2)))*(1+Math.min(0,d)*.38);
       shade.set(col).multiplyScalar(lightness);
       buf.point(x+a*u-side*b*d-cx,base+y,z+b*u+side*a*d-cz,(u+.27*d)*.5,(y+.19*d)*.5,shade);
     }
   }
   function flat(buf,col,l,r,y,t,d=0){
     if(r-l<.001||t-y<.001)return;
     panel(buf,col,[[l,y,d],[r,y,d],[r,t,d],[l,t,d]]);
   }
   function ribbon(y,h,d,col,l=0,r=len){
     flat(trim,col,l,r,y,y+h,d);
     panel(trim,col,[[l,y+h,d],[r,y+h,d],[r,y+h,-.015],[l,y+h,-.015]]);
     panel(trim,joints,[[l,y,0],[r,y,0],[r,y,d],[l,y,d]]);
     for(let u of [l,r])panel(trim,col,[[u,y,0],[u,y,d],[u,y+h,d],[u,y+h,0]]);
   }
   const levels=id===5060?[0,5.25,10.43,15.14,H]:school?[0,4.35,8.48,H]:wing?[0,4.35,8.48,H]:[0,4.35,8.48,12.66,H];
   flat(stone,cladding,0,len,-2,0);
   if(len<2.35){
     flat(stone,plaster,0,len,0,H);return true;
   }
   for(let floor=0;floor<levels.length-1;floor++){
     let y=levels[floor],t=levels[floor+1];
     if(id===5060&&len>6){
       ribbon(y,.19,.26,ash);ribbon(y+.19,.096,.34,chalk);
       for(let m=0;m<=bays;m++)piece(m*span,base+y+(t-y)/2,.095,.34,t-y,.22,0xe2cca4);
     }
     const yellow=!wing&&!tower&&floor>0&&(school||floor<3);
     const buf=yellow?brick:stone,col=yellow?gold:floor===0?cladding:plaster;
     for(let k=0;k<bays;k++){
       const u=(k+.5)*span,door=floor===0&&((long&&k===0)||(tower&&k===1)||(main&&k===16));
       const ww=door?Math.min(span-.17,2.81):Math.min(span*.72,school?2.08:1.75);
       const l=u-ww/2,r=u+ww/2, bottom=door?.18:y+(floor===0?1.52:1.02),sill=door?3.34:Math.min(t-.61,bottom+(floor===0?1.93:2.41));
       const deep=door?.89:.24,seed=(id+7*k+13*floor+3*j)%31;
       flat(buf,col,u-span/2,l,y,t); flat(buf,col,r,u+span/2,y,t);
       flat(buf,col,l,r,y,bottom);flat(buf,col,l,r,sill,t);
       for(const edge of [l,r])panel(buf,col,[[edge,bottom,0],[edge,bottom,-deep],[edge,sill,-deep],[edge,sill,0]]);
       panel(trim,ash,[[l,sill,0],[l,sill,-deep],[r,sill,-deep],[r,sill,0]]);
       panel(trim,ash,[[l,bottom,0],[l,bottom,-deep],[r,bottom,-deep],[r,bottom,0]]);
       if(door){
         flat(trim,0x43281c,l,r,bottom,sill,-deep);
         for(let m=0;m<4;m++)for(let row=0;row<3;row++){
           let c=l+(m+.5)*ww/4;
           flat(glass,0x344047,c-ww*.087,c+ww*.087,.66+row*.74,1.21+row*.74,-deep+.035);
           if(near) piece(c,base+1.24,-deep+.08,.042,.56,.05,0xb6975b);
         }
         for(let step=0;step<3;step++)ribbon(.06*step,.06,.64-step*.205,ash,l,r);
         ribbon(3.55,.29,1.18,ash,l-.33,r+.33);ribbon(3.84,.054,1.21,bronze,l-.36,r+.36);
         continue
       }
       const lit=night&&seed<3;
       flat(lit?light:glass,lit?[0xdca971,0x928467,0xac9365][seed]:[0x48515a,0x48555c,0x625e51,0x3a464e,0x536069][seed%5],l,r,bottom,sill,-deep);
       if(near){
         if(seed%4===0||lit)flat(trim,lit?0xae8f61:0x77756a,l,r,sill-.28-(seed%6)*.124,sill,-deep+.016);
         const div=school?3:2;
         for(let m=0;m<=div;m++)piece(l+ww*m/div,base+(bottom+sill)/2,-deep+.054,m===0||m===div?.1:.074,sill-bottom,.102,chalk);
         for(const v of [bottom,bottom+(sill-bottom)*.58,sill])piece(u,base+v,-deep+.054,ww,.086,.102,chalk);
         if(school&&floor>0)piece(u,base+bottom+.52,-deep+.054,ww,.038,.09,chalk);
         if(!school&&floor>0)piece(u,base+bottom+.54,-deep+.054,ww,.036,.088,chalk);
         if(floor===0){
           flat(glass,0x202828,l+.08,r-.08,.19,.92,.012);
           for(let m=0;m<=6;m++)piece(l+.08+(ww-.16)*m/6,base+.56,.049,.028,.76,.048,bronze);
         }
         if(yellow)flat(brick,gold,l,r,sill,sill+.25,.04);
       }
       ribbon(bottom-.107,.11,.17,floor===0?ash:chalk,l-.11,r+.11);
       if(tower||yellow&&school)piece(u-span*.48,base+(y+t)/2,.048,tower?.21:.12,t-y,.109,tower?chalk:0xc9a267);
     }
   }
   ribbon(.03,.16,.12,ash);ribbon(1.04,.082,.084,chalk);
   ribbon(4.09,.28,.32,ash);ribbon(4.37,.083,.36,chalk);
   if(!school&&!wing){ribbon(12.48,.21,.23,ash);ribbon(12.69,.13,.34,chalk)}
   ribbon(H-.58,.19,.19,ash);ribbon(H-.25,.25,.48,chalk);ribbon(H,.079,.52,patina);
   if(near)for(let k=0;k<bays*4;k++)piece((k+.5)*span/4,top-.36,.293,.23,.275,.34,0xe2d6be);
   if(near&&len>8) for(const edge of [.19,len-.19])piece(edge,base+H*.5,.16,.104,H,.111,patina);
   if(long){
     // Monumental entrance lintel and a raised bronze crest on the school pier.
     const u=span*.5;
     for(let i=0;i<4;i++)piece(u,base+4.41+i*.09,.36-i*.031,span+.56-.07*i,.091,.88-.08*i,0xc3ac8a);
     for(const sign of [-1,1]) {
       const relief=[[0,0],[.17,.37],[.54,.81],[.22,.65],[.28,1.08],[0,1.46]];
       for(let i=1;i<relief.length;i++){
         const [x0,y0]=relief[i-1],[x1,y1]=relief[i];
         panel(trim,0x806444,[[u+sign*x0,4.7+y0,.25],[u+sign*x1,4.7+y1,.23],[u+sign*(x1+.069),4.77+y1,.19],[u+sign*(x0+.067),4.77+y0,.22]])
       }
     }
   }
   if(high||long||id===529){
     const end=long?span*2.75:len;
     flat(brick,gold,0,end,H,H+1.62);ribbon(H+1.59,.114,.19,patina,0,end);
     for(const u of [.14,end-.14])piece(u,top+1,.04,.48,2.09,.48,0xceab68);
     for(let k=1;k<9;k++){
       const u=k*end/9;
       panel(trim,bronze,[[u-.21,H+.34,.04],[u+.21,H+.34,.04],[u+.035,H+.54,.04],[u-.035,H+.54,.04]]);
     }
   }
   if(main||tower||wing&&j===2){
     const rise=tower?1.28:3.05;
     panel(trim,patina,[[0,H,.04],[len,H,.04],[len,H+rise,-5.5],[0,H+rise,-5.5]]);
     for(let u=.16;u<len;u+=.68)panel(trim,0x455b52,[[u,H+.025,.05],[u+.033,H+.025,.05],[u+.033,H+rise+.03,-5.5],[u,H+rise+.03,-5.5]]);
     if(main)for(let u=4;u<len-2;u+=9.9){
       piece(u,top+1.23,-1.81,1.57,.79,.78,patina);
       flat(glass,0x253339,u-.58,u+.58,H+.992,H+1.47,-1.39)
     }
   }
   return true
 }
 function finish(){
   for(let m of [brick,stone,trim,glass,light])m.finish();
 }
 return {parcels,front,finish}
}

// Vertex colors and split normals come from the same lathed Blender sections.
// Share each mesh across origin changes. Only instance matrices are per district.
const models=new Map<string,T.BufferGeometry>();
export async function prepareSquare(){
 const response=await fetch('/square.json');
 if(!response.ok)throw Error('Missing street fittings');
 const data=await response.json();
 for(const key of Object.keys(data)){
   const raw=data[key], p=[],n=[],c=[],color=new T.Color();
   for(let i=0;i<raw.length;i+=7){
     p.push(raw[i],raw[i+1],raw[i+2]);n.push(raw[i+3],raw[i+4],raw[i+5]);
     color.setHex(raw[i+6]);c.push(color.r,color.g,color.b);
   }
   const g=new T.BufferGeometry();
   for(const [name,vals] of [['position',p],['normal',n],['color',c]] as const)g.setAttribute(name,new T.Float32BufferAttribute(vals,3));
   models.set(key,g)
 }
}
const fittings=new T.MeshStandardMaterial({vertexColors:true,roughness:.55,metalness:.18,side:T.DoubleSide});
function garden(net,group,cx,cz,add,tree,night,geometry){
 const {height}=net;
 function instances(key,poses){
   const geo=models.get(key);if(!geo)return;
   const obj=new T.InstancedMesh(geo,fittings,poses.length),matrix=new T.Matrix4();
   poses.forEach(([x,z,rot=0],i)=>obj.setMatrixAt(i,matrix.makeRotationY(rot).setPosition(x-cx,height(x,z),z-cz)));
   obj.receiveShadow=obj.castShadow=true;obj.userData.sharedTraffic=true;group.add(obj)
 }
 const axis=.38,cos=Math.cos(axis),sin=Math.sin(axis);
 function from(u,v){return [-33.25+cos*u+sin*v,5.2-sin*u+cos*v]}
 instances("cascade",[from(0,0)]);
 const [mx,mz]=from(18,1.1),my=height(mx,mz);
 instances('memorial',[[mx,mz,axis+Math.PI/2]]);
 for(let s of [-1,1]){
  const [x,z]=from(18.41,1.1+s*.49);
  add(x,my+1.23,z,.22,2.52,.88,0x697f71,'box',axis);
  for(let k=0;k<8;k++)add(x-.11*cos,my+.44+.234*k,z+.11*sin,.024,.015,.865,0x324839,'box',axis);
 }
 const lamps=[],posts=[];
 for(const side of [-1,1]){
   for(let j=0;j<7;j++){
     let [x,z]=from(j*8.15-27.9,side*(8.9+.3*Math.sin(j)));
     if(!net.valid(x,z))tree(x,z,height(x,z),.73+.16*Math.cos(j+side));
   }
   for(let u of [-25,-6,16]){
     const [x,z]=from(u,side*6.92);
     if(net.valid(x,z))continue;
     lamps.push([x,z,axis+Math.PI/2]);
     if(night)group.userData.sources.push({point:new T.Vector3(x-cx,height(x,z)+3.6,z-cz),color:0xffe6c6,shop:false});
   }
   for(let u of [-21,-13,9,24]){
     const [x,z]=from(u,side*5.61),y=height(x,z);
     if(net.valid(x,z))continue;
     for(let j=0;j<7;j++){
       const off=side*(j<4?j*.122-.19:.213+(j-4)*.036);
       add(x+sin*off,y+.46+Math.max(0,j-3)*.131,z+cos*off,1.93,.064,.109,0x916538,'box',axis)
     }
     for(const k of [-.68,.68]){
       add(x+cos*k,y+.22,z-sin*k,.056,.46,.39,0x303636,'box',axis);
       add(x+cos*k+.22*side*sin,y+.627,z-sin*k+.22*side*cos,.048,.51,.047,0x383937,'box',axis);
     }
   }
 }
 // The southern crossing and lowered curb are normal to the surveyed road.
 for(const side of [-1,1]){
   for(let k=-2;k<=2;k++){
     const [x,z]=from(24+k*1.55,18.28+side*4.05);
     if(!net.valid(x,z)&&Math.abs(k)>0)posts.push([x,z])
   }
   const [x,z]=from(29.3,18.28+side*4.41),y=height(x,z);
   add(x,y+1.88,z,.09,3.8,.09,0x434945);
   add(x,y+2.9,z,.32,.94,.33,0x192323,'box',axis);
   for(let i=0;i<3;i++)add(x+.178*cos,y+3.19-.279*i,z-.178*sin,.04,.162,.151,i===2?0x4acc87:0x412d26,i===2?'lit':'box',axis);
 }
 for(let k=-3;k<=3;k++){
   const [x,z]=from(24,18.28+.88*k);
   add(x,height(x,z)+.024,z,2.72,.016,.43,0xcac6b9,'box',axis)
 }
 // Profiled, mitred edging follows the grass polygons instead of a rectangle.
 const border=geometry(group,new T.MeshStandardMaterial({map:load("plaster","diff"),side:T.DoubleSide,roughness:.89,vertexColors:true}),true);
 for(const [,ring] of net.data.g){
   if(!ring.every(([x,z])=>x>-78&&x<15&&z>-25&&z<32))continue;
   for(let i=0;i<ring.length;i++){
     const [x,z]=ring[i],[endX,endZ]=ring[(i+1)%ring.length],L=Math.hypot(endX-x,endZ-z);
     if(L<.2)continue;
     const a=(endX-x)/L,b=(endZ-z)/L,steps=Math.ceil(L/.96);
     for(let j=0;j<steps;j++){
       const t0=L*j/steps,t1=L*(j+1)/steps-.008;
       for(const [w0,h0,w1,h1] of [[-.058,-.04,-.058,.09],[-.058,.09,.058,.09],[.058,.09,.058,-.04]]){
         const color=new T.Color(j%4===0?0xbcb4a8:0xdbd6c9);
         for(const [t,w,h] of [[t0,w0,h0],[t1,w0,h0],[t1,w1,h1],[t0,w1,h1]]){
           let X=x+t*a-w*b,Z=z+t*b+w*a;
           border.point(X-cx,height(X,Z)+h,Z-cz,t,w+h,color)
         }
       }
     }
   }
 }
 border.finish();
 instances('lamp',lamps);instances('bollard',posts)
}
