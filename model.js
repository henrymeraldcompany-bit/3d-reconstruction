import * as T from './vendor/three.module.js';

const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const mat=(color,roughness=.84,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
const M={
 concrete:mat(0xb9b5a9),concreteDark:mat(0x827f76),plaster:mat(0xc4a17e),plasterLight:mat(0xd4b18c),
 warm:mat(0xb78d68),cream:mat(0xe0c7a6),shadow:mat(0x302d29),dark:mat(0x242a29,.54),
 glass:mat(0x243c40,.2,.3),glassBlue:mat(0x37535a,.24,.25),frame:mat(0x4a4036,.58,.2),
 greenRoof:mat(0x536b58,.54,.38),roofUnder:mat(0x333c35),rust:mat(0x704d38,.75,.3),
 iron:mat(0x292d2b,.44,.72),silver:mat(0x92958f,.34,.62),rubber:mat(0x181a19,.95),
 tire:mat(0x171918,.92),white:mat(0xe4e1d5,.42),red:mat(0x9a3d2e,.54),
 blue:mat(0x405c68,.38,.2),yellow:mat(0xc59b45,.52,.14),wood:mat(0x8b6545),
 leaf:mat(0x46613b),leaf2:mat(0x63794a),leaf3:mat(0x2d4b32),grass:mat(0x65734e),
 sign:mat(0x332e28),sack:mat(0xb3a086),orange:mat(0xb97442)
};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
// Repeated architectural pieces are accumulated and flushed as InstancedMesh batches.
// This preserves the detailed geometry while keeping mobile draw calls and memory far lower.
const boxBatches=new Map(),rodBatches=new Map();
function batchKey(parent,material,extra=''){return parent.uuid+'|'+material.uuid+'|'+extra;}
function box(parent,p,dims,material,rot=0,cast=true){
 const key=batchKey(parent,material,'box|'+(cast?'shadow':'plain'));
 let batch=boxBatches.get(key);
 if(!batch){batch={parent,material,cast,items:[]};boxBatches.set(key,batch);}
 batch.items.push({p,dims,rot});
}
function cylinder(parent,p,r1,r2,h,material,segments=12,rotation=[0,0,0]){
 const m=new T.Mesh(new T.CylinderGeometry(r1,r2,h,segments),material);
 m.position.set(...p);m.rotation.set(...rotation);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
}
function rod(parent,a,b,r,material,segments=8){
 const start=V(...a),end=V(...b),delta=end.clone().sub(start),length=delta.length(),dir=delta.clone().normalize();
 const key=batchKey(parent,material,'rod|'+segments);
 let batch=rodBatches.get(key);
 if(!batch){batch={parent,material,segments,items:[]};rodBatches.set(key,batch);}
 batch.items.push({mid:start.add(end).multiplyScalar(.5),dir,length,radius:r});
}
function flushInstances(){
 const dummy=new T.Object3D();
 for(const batch of boxBatches.values()){
  const mesh=new T.InstancedMesh(new T.BoxGeometry(1,1,1),batch.material,batch.items.length);
  mesh.castShadow=batch.cast;mesh.receiveShadow=true;mesh.instanceMatrix.setUsage(T.StaticDrawUsage);
  batch.items.forEach((item,i)=>{dummy.position.set(...item.p);dummy.rotation.set(0,item.rot,0);dummy.scale.set(...item.dims);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);});
  mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();batch.parent.add(mesh);
 }
 for(const batch of rodBatches.values()){
  const mesh=new T.InstancedMesh(new T.CylinderGeometry(1,1,1,batch.segments),batch.material,batch.items.length);
  mesh.castShadow=true;mesh.receiveShadow=true;mesh.instanceMatrix.setUsage(T.StaticDrawUsage);
  batch.items.forEach((item,i)=>{dummy.position.copy(item.mid);dummy.quaternion.setFromUnitVectors(V(0,1,0),item.dir);dummy.scale.set(item.radius,item.length,item.radius);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);});
  mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();batch.parent.add(mesh);
 }
 boxBatches.clear();rodBatches.clear();
}
function makeTextTexture(title,sub='PLAZA • MARKET'){
 const c=document.createElement('canvas');c.width=512;c.height=128;
 const x=c.getContext('2d');x.fillStyle='#292b26';x.fillRect(0,0,512,128);
 x.fillStyle='#b89c68';x.fillRect(0,0,512,7);x.fillRect(0,121,512,7);
 x.fillStyle='#f0e6d4';x.font='bold 34px Georgia';x.textAlign='center';x.textBaseline='middle';
 x.fillText(title.toUpperCase().slice(0,23),256,56);
 x.fillStyle='#c4b69d';x.font='14px sans-serif';x.fillText(sub,256,94);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;
}
const signs=['PROVISIONS','FASHION HOUSE','ELECTRONICS','COSMETICS','HOME & LIVING','BOUTIQUE','WHOLESALE','FOOTWEAR','GENERAL STORES','TEXTILES','SUPERMARKET','PHONE ACCESSORIES'];
const signMats=signs.map((s,i)=>new T.MeshStandardMaterial({map:makeTextTexture(s,'MARKET • SHOP '+String(i+1).padStart(2,'0')),roughness:.72}));
function signBoard(parent,x,y,z,w,idx){
 box(parent,[x,y,z],[w,.43,.16],M.dark);
 const plane=new T.Mesh(new T.PlaneGeometry(w-.09,.34),signMats[idx%signMats.length]);
 plane.position.set(x,y,z+.087);parent.add(plane);
}
function roof(parent,length,depth,y){
 const half=depth/2, ridge=y+1.05, edgeY=y+.2;
 const positions=[
 -length/2,edgeY,half, length/2,edgeY,half, length/2,ridge,0,
 -length/2,edgeY,half, length/2,ridge,0, -length/2,ridge,0,
 -length/2,edgeY,-half, length/2,ridge,0, length/2,edgeY,-half,
 -length/2,edgeY,-half, -length/2,ridge,0, length/2,ridge,0
 ];
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.computeVertexNormals();
 const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({color:0x536b58,roughness:.62,metalness:.28,side:T.DoubleSide}));
 mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);
 // Sheet-metal ribs run continuously from front eave to ridge and down the far slope.
 for(let i=0;i<=42;i++){
  const x=-length/2+length*i/42;
  rod(parent,[x,edgeY,half],[x,ridge,0],.022,M.silver,5);
  rod(parent,[x,ridge,0],[x,edgeY,-half],.022,M.silver,5);
 }
 box(parent,[0,ridge+.03,0],[length+.34,.12,.28],M.greenRoof);
 box(parent,[0,edgeY-.1,half+.05],[length+.35,.18,.18],M.iron);
 box(parent,[0,edgeY-.1,-half-.05],[length+.35,.18,.18],M.iron);
 for(let i=0;i<Math.ceil(length/5);i++){
  const x=-length/2+2.5+i*5;
  box(parent,[x,ridge-.34,0],[.13,.13,depth-.4],M.roofUnder);
 }
}
function makeWing(scene,position,rotation,length,depth=8.6,tag='Gallery'){
 const g=new T.Group();g.position.set(...position);g.rotation.y=rotation;scene.add(g);
 const height=7.35;
 box(g,[0,height/2,0],[length,height,depth],M.plaster);
 box(g,[0,.2,depth/2+.12],[length,.4,.36],M.warm);
 box(g,[0,3.72,0],[length+.16,.27,depth+.24],M.cream);
 box(g,[0,7.1,0],[length+.22,.25,depth+.3],M.cream);
 // Rear windows and wall articulation.
 for(let s of [-1,1]){
  for(let i=0;i<Math.floor(length/4.8);i++){
   const x=-length/2+2.4+i*4.8;
   box(g,[x,5.15,s*(depth/2+.03)],[1.65,1.5,.11],M.frame);
   box(g,[x,5.15,s*(depth/2+.1)],[1.36,1.19,.045],M.glass);
  }
  for(let i=0;i<Math.floor(length/4.8)+1;i++){
   const x=-length/2+i*4.8;
   box(g,[x,3.8,s*(depth/2+.08)],[.24,.48,.34],M.cream);
  }
 }
 const bays=Math.max(5,Math.round(length/3.25)),bay=length/bays,front=depth/2+.08;
 // Ground floor / upper floor repeated retail modules.
 for(let i=0;i<bays;i++){
  const x=-length/2+bay*(i+.5),w=bay-.42;
  const groundY=1.72,upperY=5.35;
  // Shop recess and roller shutter / display frontage.
  box(g,[x,groundY,front],[w,2.78,.19],M.shadow);
  box(g,[x-.04,groundY+.05,front+.115],[w-.2,2.54,.08],i%3===0?M.glassBlue:M.dark);
  if(i%3===0){
   box(g,[x-.45,groundY+.05,front+.17],[.045,2.48,.025],M.silver,false);
   box(g,[x+.1,groundY+.05,front+.17],[.045,2.48,.025],M.silver,false);
   box(g,[x-.18,groundY+.05,front+.2],[.045,2.48,.025],M.silver,false);
  }else{
   for(let k=-5;k<=5;k++)box(g,[x+k*(w-.2)/12,groundY+.05,front+.18],[.035,2.45,.04],M.frame);
  }
  // Shop threshold and fascia.
  box(g,[x,.25,front+.22],[w,.25,.52],M.concreteDark);
  signBoard(g,x,3.3,front+.22,w,((i+bays)%signs.length));
  // Ground awning: metal canopy, braces and narrow edge fascia.
  box(g,[x,2.95,front+.86],[w+.08,.13,1.36],i%3===0?M.greenRoof:M.rust,-.04);
  box(g,[x,2.86,front+1.5],[w+.11,.18,.12],M.iron);
  for(let k=-1;k<=1;k++)rod(g,[x+k*w*.34,2.86,front+1.47],[x+k*w*.34,3.14,front+.18],.028,M.iron,6);
  // Upper shop opening, door/window and individual balcony bays.
  box(g,[x,upperY,front],[w,2.1,.18],M.frame);
  box(g,[x,upperY,front+.12],[w-.19,1.9,.07],i%4===0?M.glassBlue:M.glass);
  for(let k=-1;k<=1;k++)box(g,[x+k*w*.31,upperY,front+.19],[.05,1.9,.045],M.silver);
  box(g,[x,4.12,front+.5],[w+.06,.16,1.08],M.concrete);
  // Balcony rail, top rail and closely spaced vertical balusters.
  rod(g,[x-w*.49,4.72,front+1.0],[x+w*.49,4.72,front+1.0],.045,M.iron);
  rod(g,[x-w*.49,4.05,front+1.0],[x+w*.49,4.05,front+1.0],.032,M.iron);
  const count=Math.max(4,Math.ceil(w/.22));
  for(let k=0;k<=count;k++){
   const xx=x-w*.49+w*.98*k/count;
   rod(g,[xx,4.08,front+1.0],[xx,4.69,front+1.0],.019,M.iron,6);
  }
  // Paired concrete arcade columns define the shop rhythm.
  for(const edge of [-1,1]){
   const xx=x+edge*(bay/2-.08);
   box(g,[xx,3.72,front+.02],[.36,7.2,.48],M.cream);
   box(g,[xx,7.25,front+.02],[.54,.2,.62],M.warm);
   box(g,[xx,.28,front+.02],[.58,.5,.68],M.warm);
  }

 }
 // A small number of warm fixtures illuminate each wing without overloading phone GPUs.
 g.userData.nightLights=[];
 for(const x of [-length*.28,length*.28]){
  const lamp=new T.PointLight(0xffce89,0,10,2);
  lamp.position.set(x,2.7,front+.65);lamp.distance=13;lamp.decay=2;g.add(lamp);
  g.userData.nightLights.push(lamp);
 }
 // Continuous balcony and parapet fascia.
 box(g,[0,4.03,front+.67],[length,.12,1.42],M.concrete);
 box(g,[0,3.99,front+1.38],[length,.16,.18],M.warm);
 // Stair flights at each end, built as individual concrete treads.
 for(const side of [-1,1]){
  const startX=side*(length/2-1.18);
  for(let i=0;i<12;i++){
   const h=.3+i*.28;
   box(g,[startX-side*i*.12,h/2,front+2.3-i*.25],[1.55,h,.5],M.concrete);
  }
  rod(g,[startX-side*.1,.5,front+3],[startX-side*1.4,3.8,front+.55],.035,M.iron);
 }
 roof(g,length+1,depth+1.5,7.45);
 // Side-end wall accents and ventilation grilles.
 for(const x of [-length/2-.02,length/2+.02]){
  box(g,[x,3.8,0],[.16,7.4,depth],M.warm);
  for(let z=-2.2;z<=2.2;z+=.55)box(g,[x+Math.sign(x)*.1,5.3,z],[.08,.07,.33],M.iron);
 }
 g.userData.name=tag;return g;
}
function addConcreteYard(scene){
 const c=document.createElement('canvas');c.width=c.height=1024;const x=c.getContext('2d');
 x.fillStyle='#aaa79e';x.fillRect(0,0,1024,1024);
 let seed=17;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
 for(let i=0;i<7200;i++){
  const v=rand(),a=rand()*1024,b=rand()*1024;
  x.fillStyle=v>.5?'rgba(255,255,255,.045)':'rgba(35,34,31,.045)';
  x.fillRect(a,b,rand()*3+1,rand()*2+1);
 }
 for(let i=0;i<20;i++){
  const a=rand()*1024,b=rand()*1024;x.strokeStyle='rgba(64,62,56,.12)';x.lineWidth=1+rand()*2;
  x.beginPath();x.moveTo(a,b);x.lineTo(a+(rand()-.5)*170,b+(rand()-.5)*170);x.stroke();
 }
 const texture=new T.CanvasTexture(c);texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.repeat.set(3.7,3.2);texture.colorSpace=T.SRGBColorSpace;
 const floor=new T.Mesh(new T.PlaneGeometry(88,72),new T.MeshStandardMaterial({map:texture,color:0xc9c5ba,roughness:.97}));
 floor.rotation.x=-Math.PI/2;floor.position.set(0,-.12,-1);floor.receiveShadow=true;scene.add(floor);
 // Perimeter curb and restrained parking lines.
 for(let z of [10.7,13.7])for(let x0=-13;x0<14;x0+=1.4)
  box(scene,[x0,-.035,z],[.72,.018,.045],M.white,false,false);
 box(scene,[0,-.025,11.8],[34,.08,.18],M.concreteDark,false,false);
 for(let x0 of [-14.5,14.5])box(scene,[x0,-.02,-1],[.17,.12,30],M.concreteDark,false,false);
 // Surface patches / drain channels.
 for(let x0=-10;x0<=10;x0+=5.1)box(scene,[x0,-.045,-1],[.018,.01,26],M.concreteDark,false,false);
 for(let z of [-8,1,8])box(scene,[0,-.044,z],[29,.01,.018],M.concreteDark,false,false);
}
function addCar(scene,x,z,rotation,color=0xe0ded7,kind='saloon'){
 const g=new T.Group();g.position.set(x,0,z);g.rotation.y=rotation;scene.add(g);
 const bodyMat=mat(color,.32,.24),glass=mat(0x1d3038,.16,.32);
 const width=kind==='van'?2.05:1.88,length=kind==='van'?4.8:4.25;
 box(g,[0,.76,0],[length,.72,width],bodyMat);
 box(g,[0,1.23,-.12],[length*.48,.72,width*.84],glass,-.02);
 box(g,[0,1.6,-.1],[length*.43,.1,width*.8],bodyMat);
 box(g,[0,.48,length*.51],[.13,.22,width*.82],M.silver);
 for(let xx of [-length*.34,length*.34])for(let zz of [-width*.54,width*.54]){
  cylinder(g,[xx,.42,zz],.42,.42,.22,M.rubber,18,[Math.PI/2,0,0]);
  cylinder(g,[xx,.42,zz+Math.sign(zz)*.115],.23,.23,.03,M.silver,14,[Math.PI/2,0,0]);
 }
 for(let z0 of [-width*.48,width*.48]){
  box(g,[length*.48,.78,z0],[.06,.19,.08],M.white);
  box(g,[-length*.48,.78,z0],[.06,.18,.08],M.red);
 }
 box(g,[length*.16,1.6,0],[.22,.09,width*.82],bodyMat);
 return g;
}
function addKeke(scene,x,z,rotation=0){
 const g=new T.Group();g.position.set(x,0,z);g.rotation.y=rotation;scene.add(g);
 box(g,[0,.84,0],[2.55,1.08,1.2],M.yellow);
 box(g,[-.15,1.6,0],[1.5,.72,1.12],M.glass,-.06);
 box(g,[-.85,1.26,0],[.28,.16,1.25],M.iron);
 for(let zz of [-.53,.53]){cylinder(g,[-.76,.39,zz],.34,.34,.17,M.rubber,14,[Math.PI/2,0,0]);cylinder(g,[.82,.39,zz],.34,.34,.17,M.rubber,14,[Math.PI/2,0,0]);}
 box(g,[.65,.93,0],[.8,.12,.9],M.dark);
 box(g,[.91,1.08,-.38],[.05,.16,.08],M.white);
 box(g,[.91,1.08,.38],[.05,.16,.08],M.white);
 return g;
}
function addMotorcycle(scene,x,z,rotation=0){
 const g=new T.Group();g.position.set(x,0,z);g.rotation.y=rotation;scene.add(g);
 cylinder(g,[-.72,.38,0],.32,.32,.14,M.rubber,16,[Math.PI/2,0,0]);
 cylinder(g,[.72,.38,0],.32,.32,.14,M.rubber,16,[Math.PI/2,0,0]);
 rod(g,[-.72,.38,0],[0,.62,0],.09,M.iron);rod(g,[0,.62,0],[.72,.38,0],.075,M.iron);
 box(g,[0,.72,0],[.72,.24,.26],M.blue);
 box(g,[-.08,.96,0],[.56,.11,.38],M.iron);
 rod(g,[.66,.62,-.32],[.66,.62,.32],.035,M.iron);
 return g;
}
function addPerson(scene,x,z,rotation=0,shirt=0x8c6d4d){
 const g=new T.Group();g.position.set(x,0,z);g.rotation.y=rotation;scene.add(g);
 const torso=mat(shirt),pants=mat(0x343b3a),skin=mat(0x825a42),shoe=mat(0x24211f);
 box(g,[0,1.02,0],[.34,.66,.23],torso);
 cylinder(g,[0,1.52,0],.15,.15,.3,skin,12);
 for(const s of [-1,1]){
  rod(g,[s*.1,.74,0],[s*.13,.18,.04],.065,pants);
  box(g,[s*.13,.1,.1],[.24,.17,.38],shoe);
  rod(g,[s*.19,1.27,0],[s*.27,.78,.05],.045,skin);
 }
 return g;
}
function addPalm(scene,x,z,h=5,scale=1){
 const g=new T.Group();g.position.set(x,0,z);scene.add(g);
 rod(g,[0,0,0],[.12*scale,h,0],.15*scale,M.wood,9);
 for(let i=0;i<10;i++){
  const a=i*Math.PI*2/10,dx=Math.sin(a),dz=Math.cos(a);
  const mid=[dx*1.3*scale,h-.2,dz*1.3*scale],end=[dx*2.2*scale,h-.92*scale,dz*2.2*scale];
  rod(g,[.12*scale,h,0],mid,.055*scale,M.leaf2,6);rod(g,mid,end,.018*scale,M.leaf,5);
  for(let k=1;k<9;k++){
   const t=k/9,xx=.12*scale+dx*1.3*scale*t,zz=dz*1.3*scale*t,yy=h-.2-.72*scale*t;
   const len=(.52-.2*t)*scale;
   rod(g,[xx,yy,zz],[xx+dz*len,yy-.28*scale,zz-dx*len],.026*scale,M.leaf3,4);
   rod(g,[xx,yy,zz],[xx-dz*len,yy-.28*scale,zz+dx*len],.026*scale,M.leaf2,4);
  }
 }
 cylinder(g,[.12*scale,h-.12,0],.24*scale,.23*scale,.38*scale,M.orange,10);
 return g;
}
function addTree(scene,x,z,size=1){
 const g=new T.Group();g.position.set(x,0,z);scene.add(g);
 rod(g,[0,0,0],[0,2.7*size,0],.18*size,M.wood,8);
 for(let i=0;i<18;i++){
  const a=i*2.4,r=.7+(.3*(i%4)),y=2.55*size+(i%3)*.16;
  const tip=[Math.sin(a)*r*size,y+.9*size,Math.cos(a)*r*size];
  rod(g,[0,2.35*size,0],tip,.035*size,M.wood,5);
  const leaf=new T.Mesh(new T.IcosahedronGeometry(.48*size,1),[M.leaf,M.leaf2,M.leaf3][i%3]);
  leaf.position.set(...tip);leaf.scale.set(1.1,.75,.95);leaf.castShadow=true;g.add(leaf);
 }
 return g;
}
function addStall(scene,x,z,rotation=0){
 const g=new T.Group();g.position.set(x,0,z);g.rotation.y=rotation;scene.add(g);
 box(g,[0,1.05,0],[2.7,.16,1.55],M.wood);
 box(g,[0,1.88,0],[2.9,.12,1.75],M.rust,-.03);
 for(let xx of [-1.3,1.3])for(let zz of [-.8,.8])rod(g,[xx,.1,zz],[xx,1.88,zz],.045,M.iron);
 for(let i=0;i<5;i++)box(g,[-.95+i*.46,1.3,.1],[.32,.3,.65],i%2?M.orange:M.sack);
 return g;
}
function addLamp(scene,x,z){
 rod(scene,[x,0,z],[x,5.6,z],.09,M.iron);
 rod(scene,[x,5.6,z],[x+.8,5.9,z],.055,M.iron);
 const bulb=new T.PointLight(0xffd29a,0,13,2);bulb.position.set(x+.8,5.72,z);scene.add(bulb);
 const globe=new T.Mesh(new T.SphereGeometry(.13,12,8),new T.MeshBasicMaterial({color:0xffd7a3}));globe.position.copy(bulb.position);scene.add(globe);
 return {bulb,globe};
}
export function buildPlaza(scene){
 // Soft, broad ambient fill and a strong directional key create legible daylight shadows.
 const ambient=new T.HemisphereLight(0xe1e8ef,0x8e7962,1.65);scene.add(ambient);
 const sun=new T.DirectionalLight(0xffe5bf,3.15);sun.position.set(-24,34,22);sun.castShadow=true;
 sun.shadow.mapSize.set(1536,1536);sun.shadow.camera.left=-42;sun.shadow.camera.right=42;sun.shadow.camera.top=38;sun.shadow.camera.bottom=-38;sun.shadow.camera.near=.5;sun.shadow.camera.far=100;sun.shadow.normalBias=.035;sun.shadow.bias=-.00018;scene.add(sun);scene.add(sun.target);
 const fill=new T.DirectionalLight(0xc6d8ed,.55);fill.position.set(22,16,-22);scene.add(fill);
 scene.background=new T.Color(0xc3d0d1);scene.fog=new T.Fog(0xc3d0d1,64,120);
 addConcreteYard(scene);
 // Three joined market wings form the photo-matched courtyard.
 const wings=[
  makeWing(scene,[-16,0,-.5],Math.PI/2,32,8.4,'West gallery'),
  makeWing(scene,[16,0,-.5],-Math.PI/2,32,8.4,'East gallery'),
  makeWing(scene,[0,0,-15.6],0,32,8.4,'Rear gallery')
 ];
 // Covered links at the inside corners give the courtyard a continuous arcade.
 for(const x of [-15.9,15.9]){
  box(scene,[x,3.73,-14.75],[2.8,7.4,2.4],M.plaster);
  box(scene,[x,7.45,-14.75],[3.4,.2,3],M.cream);
 }
 // Plaza frontage, low walls, gates and drainage details.
 for(let x=-16;x<=16;x+=4.2){
  box(scene,[x,.33,14.4],[.32,.66,.4],M.concreteDark);
  rod(scene,[x,.65,14.4],[x+4.2,.65,14.4],.025,M.iron,6);
 }
 // Parking row and realistic vehicle silhouettes, placed outside the main walking axis.
 addCar(scene,-11.3,9.3,.02,0xd5d2c8);
 addCar(scene,-6.1,9.4,.03,0x4d5f65);
 addCar(scene,0,9.4,.02,0xe6e3d9);
 addCar(scene,6.2,9.4,.02,0x9d9b93,'van');
 addCar(scene,11.8,9.4,.02,0xbcb8ae);
 addCar(scene,10.4,-4.1,Math.PI/2,0x454e51);
 addKeke(scene,-12.8,2.6,-.14);addKeke(scene,8.5,4.3,.25);
 addMotorcycle(scene,-9.5,4.5,-.12);addMotorcycle(scene,12.8,5.8,2.8);
 // People at the storefront edge, plaza crossing and the parking zone.
 const crowd=[
  [-12,3.1,.4,0x8b5c45],[-10,1.7,1.2,0x475d56],[-7,-.2,-.5,0x9c743f],[-4,2.2,2,0x544c6b],
  [1,1.2,-.5,0x8b6d50],[4,3.2,2.4,0x465c70],[7,-1,3.4,0x9a5a40],[12,1.1,2.7,0x64764f],
  [-2,7.1,-.4,0x52636a],[5,7.5,1.4,0x845a47]
 ];
 for(const p of crowd)addPerson(scene,...p);
 // Open-air stalls, stacked shop supplies, crates and rolled materials.
 addStall(scene,-13.2,-4.2,.12);addStall(scene,12.6,-7.2,-.15);
 for(let i=0;i<7;i++){
  box(scene,[-14.1+i*.38,.38,5.7],[.32,.68,.35],i%2?M.wood:M.orange);
  box(scene,[13.2+i*.36,.3,-3.5],[.3,.55,.32],M.wood);
 }
 for(let i=0;i<8;i++){
  cylinder(scene,[-12.5+i*.48,.26,7.3],.19,.19,.65,i%2?M.silver:M.concreteDark,12,[Math.PI/2,0,0]);
 }
 for(let i=0;i<4;i++)box(scene,[-14+i*.62,.22,7.9],[.48,.35,1.25],M.wood,.02);
 // Palm trees and low shade trees frame the far skyline without crowding the courtyard.
 for(const [x,z,h,s] of [[-22,-18,7.8,1.3],[22,-18,8,1.28],[-23,9,6,1],[23,8,6.4,1.1],[-21,-1,6.5,1.05],[21,-2,6.5,1.05]])addPalm(scene,x,z,h,s);
 addTree(scene,-23,-29,1.6);addTree(scene,23,-31,1.75);addTree(scene,-29,8,1.2);addTree(scene,29,5,1.25);
 // Low-rise silhouettes on a distant green ridge, intentionally subtle and non-distracting.
 const hillMat=mat(0x71816c);for(const [x,z,scale] of [[-31,-38,1],[-18,-44,1.2],[0,-47,1.1],[19,-44,1.3],[34,-37,1]]){
  const hill=new T.Mesh(new T.SphereGeometry(13,16,10),hillMat);hill.position.set(x,0,z);hill.scale.set(1,.32,1.3);hill.receiveShadow=true;scene.add(hill);
 }
 for(let i=0;i<11;i++){
  const x=-31+i*6.1,z=-34-(i%3)*3;
  box(scene,[x,2.1,z],[3.2,4.2,2.8],M.warm);
  box(scene,[x,4.35,z],[3.7,.16,3.3],M.greenRoof,.02);
  for(let j=-1;j<=1;j++)box(scene,[x+j*.8,2.3,z+1.43],[.48,.92,.07],M.glass);
 }
 const streetLights=[addLamp(scene,-17,8),addLamp(scene,17,8),addLamp(scene,-18,-16),addLamp(scene,18,-16)];
 const shopLights=wings.flatMap(w=>w.userData.nightLights||[]);
 // A narrow open arcade lane and tactile plaza fixtures.
 for(let x=-14;x<=14;x+=7){
  cylinder(scene,[x,.11,13.1],.15,.15,.22,M.concreteDark,12);
  cylinder(scene,[x,.24,13.1],.11,.11,.06,M.yellow,12);
 }
 const allNight=[...streetLights.map(o=>o.bulb),...shopLights];
 const litObjects=[...streetLights.map(o=>o.globe)];
 const nightMaterials=[M.glass,M.glassBlue];
 flushInstances();
 // Landmarks are actual 3D points projected as interactive DOM pins by app.js.
 const landmarks=[
  {id:'front-court',name:'Open forecourt',point:V(0,.12,4.2),description:'The broad paved centre of the plaza, used for access, loading and parking.'},
  {id:'west-arcade',name:'West shop gallery',point:V(-15.1,5.35,-2.2),description:'A two-storey run of storefronts with a continuous balcony and metal awnings.'},
  {id:'east-arcade',name:'East shop gallery',point:V(15.1,5.35,-2.2),description:'The opposite retail wing, framing the central forecourt.'},
  {id:'rear-block',name:'Rear market block',point:V(0,5.35,-19.2),description:'The far shop row closes the courtyard and gives the complex its U-shaped plan.'},
  {id:'parking',name:'Vehicle parking',point:V(4,.2,9.8),description:'A row of parked cars along the open edge of the forecourt.'},
  {id:'service-edge',name:'Market service edge',point:V(-12,1.2,7.6),description:'Stacked shop supplies and loading materials beside the storefronts.'},
  {id:'east-stall',name:'Open-air stall',point:V(12.6,2,-7.2),description:'A small covered stall positioned beside the eastern gallery.'}
 ];
 function setNight(night){
  sun.intensity=night?.34:3.15;ambient.intensity=night?.42:1.65;fill.intensity=night?.18:.55;
  sun.color.set(night?0x8ba6d0:0xffe5bf);scene.fog.color.set(night?0x17202b:0xc3d0d1);scene.background.set(night?0x17202b:0xc3d0d1);
  allNight.forEach(l=>{l.intensity=night?(l.distance===0?0:25):0});
  shopLights.forEach(l=>{l.intensity=night?2.6:0});
  litObjects.forEach(o=>o.material.color.set(night?0xffd49b:0x655e4e));
  nightMaterials.forEach(m=>{m.emissive.set(night?0x19252c:0x000000);m.emissiveIntensity=night?.42:0});
 }
 return {setNight,landmarks,wings,lights:allNight};
}
