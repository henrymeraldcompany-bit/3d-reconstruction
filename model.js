import * as T from './vendor/three.module.js';

const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
let seed=24681357;
const rnd=(a=0,b=1)=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return a+(b-a)*(seed/4294967296);};
const choose=a=>a[Math.floor(rnd(0,a.length))];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const mat=(color,roughness=.82,metalness=0,extra={})=>new T.MeshStandardMaterial({color,roughness,metalness,...extra});
const B={
 plaster:null, concrete:null, dirt:null, roof:null, awning:null, shutter:null,
 tile:null, rust:null, wood:null, glass:mat(0x1b292b,.2,.25,{color:0x304448,metalness:.2,roughness:.2}),
 iron:mat(0x373936,.48,.72), steel:mat(0x858a84,.36,.7), cream:mat(0xbdb4a0,.87),
 dark:mat(0x171b1a,.92), black:mat(0x111514,.92), white:mat(0xd7d4c9,.4,.22),
 rubber:mat(0x191b1a,.94), chrome:mat(0xa9aaa3,.25,.85), red:mat(0x8e382c,.46,.18),
 blue:mat(0x344e5e,.38,.25), yellow:mat(0xc79c4e,.53,.12), leaf:mat(0x425a35,.91),
 leaf2:mat(0x596d40,.91), leaf3:mat(0x293f2b,.94), bark:null, sack:null,
};
function valueNoise(x,y,grid,period){
 const xx=x*period, yy=y*period, xi=Math.floor(xx), yi=Math.floor(yy), u=xx-xi,v=yy-yi;
 const smooth=t=>t*t*(3-2*t), sx=smooth(u),sy=smooth(v);
 const at=(a,b)=>grid[((b%period+period)%period)*period+((a%period+period)%period)];
 return (at(xi,yi)*(1-sx)+at(xi+1,yi)*sx)*(1-sy)+(at(xi,yi+1)*(1-sx)+at(xi+1,yi+1)*sx)*sy;
}
function surfaceTexture(kind,size=512){
 const grids=[];
 for(let p=4;p<=64;p*=2)grids.push({p,data:Float32Array.from({length:p*p},()=>rnd(-1,1))});
 const h=new Float32Array(size*size),pixels=new Uint8ClampedArray(size*size*4);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=x/size,v=y/size, i=y*size+x;
  let n=0,amp=1,total=0;
  for(const g of grids){n+=valueNoise(u,v,g.data,g.p)*amp;total+=amp;amp*=.48;}
  h[i]=n/total;
 }
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const i=y*size+x,u=x/size,v=y/size,n=h[i],grain=rnd(-1,1);
  let r=160,g=130,b=102,rough=220,height=.45;
  if(kind==='plaster'){
   const damp=clamp((1-v)*.42+.12,0,.5),stain=(Math.sin(u*39+n*2)+Math.sin(u*111+n*4))*.5;
   const base=142+n*17+grain*7-stain*5-damp*12;
   r=base+12;g=base-36;b=base-59;rough=220+n*9;height=.46+n*.08;
   if(rnd()<.012){r-=30;g-=24;b-=17;}
  }else if(kind==='concrete'){
   const stain=(Math.sin(u*44+n*3)+Math.cos(v*33+n*2))*.5;
   const base=143+n*23+grain*12+stain*8;
   r=base+4;g=base+1;b=base-5;rough=235;height=.42+n*.09;
  }else if(kind==='roof'){
   const corr=(Math.sin(u*size/13)*.5+.5), pat=corr>.86?28:corr>.79?-11:0;
   const base=184+n*14+grain*5+pat;
   r=base+3;g=base+8;b=base+1;rough=150+n*28;height=.43+n*.04+pat*.002;
  }else if(kind==='awning'){
   const corr=(Math.sin(u*size/12)*.5+.5),edge=Math.sin(u*size/5)*.5;
   const base=104+n*18+grain*8+corr*9+edge*2;
   r=base+5;g=base+3;b=base-2;rough=188;height=.48+n*.06;
   if(rnd()<.006){r+=42;g+=25;b+=8;}
  }else if(kind==='shutter'){
   const slat=(Math.sin(v*size/10)*.5+.5);
   const base=53+n*14+grain*5+slat*10;
   r=base+7;g=base+1;b=base-5;rough=205;height=.42+n*.05;
  }else if(kind==='tile'){
   const row=Math.floor(v*18), col=Math.floor(u*29+(row%2)*.5), fu=(u*29+(row%2)*.5)%1, fv=(v*18)%1;
   const seam=fu<.045||fv<.055;
   const palette=[[157,119,85],[181,145,108],[124,91,69],[196,161,122],[145,133,116],[177,111,76]];
   const c=palette[(col*7+row*11+Math.floor((n+1)*2))%palette.length];
   const shade=seam?-35:n*10+grain*6;
   r=c[0]+shade;g=c[1]+shade;b=c[2]+shade;rough=210;height=seam?.25:.55+n*.03;
  }else if(kind==='wood'){
   const grainline=Math.sin(v*size/6+n*5)*8+Math.sin(v*size/27)*7;
   const base=93+n*18+grain*7+grainline;
   r=base+25;g=base+6;b=base-13;rough=205;height=.47+n*.08;
  }else if(kind==='bark'){
   const grooves=Math.sin(u*size/8+n*3)*15+Math.sin(u*size/29)*9;
   const base=88+n*18+grooves+grain*5;
   r=base+18;g=base+4;b=base-10;rough=235;height=.54+n*.1;
  }else if(kind==='dirt'){
   const stone=(rnd()<.007)?rnd(-32,42):0;
   const base=164+n*21+grain*18+stone;
   r=base+7;g=base+2;b=base-6;rough=250;height=.48+n*.13+stone*.004;
   if(rnd()<.002){r-=52;g-=54;b-=50;}
  }else if(kind==='sack'){
   const weave=Math.sin(u*size/4)*3+Math.sin(v*size/4)*3;
   const base=160+n*13+weave+grain*4;
   r=base+8;g=base-3;b=base-19;rough=246;height=.52+n*.05;
  }
  pixels[i*4]=clamp(r,0,255);pixels[i*4+1]=clamp(g,0,255);pixels[i*4+2]=clamp(b,0,255);pixels[i*4+3]=255;
 }
 const image=(data)=>{const c=document.createElement('canvas');c.width=c.height=size;const ctx=c.getContext('2d');const id=ctx.createImageData(size,size);id.data.set(data);ctx.putImageData(id,0,0);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=data===pixels?T.SRGBColorSpace:T.NoColorSpace;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.anisotropy=8;return t;};
 const bump=new Uint8ClampedArray(size*size*4),roughMap=new Uint8ClampedArray(size*size*4);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const i=y*size+x, left=h[y*size+(x-1+size)%size],right=h[y*size+(x+1)%size],up=h[((y-1+size)%size)*size+x],down=h[((y+1)%size)*size+x];
  const dx=(right-left)*42,dy=(down-up)*42;
  bump[i*4]=bump[i*4+1]=bump[i*4+2]=Math.round(clamp(127+dx-dy,0,255));bump[i*4+3]=255;
  const rv=kind==='roof'?150+h[i]*28:kind==='awning'?190:kind==='glass'?70:220+h[i]*20;
  roughMap[i*4]=roughMap[i*4+1]=roughMap[i*4+2]=Math.round(clamp(rv,0,255));roughMap[i*4+3]=255;
 }
 const map=image(pixels),bumpMap=image(bump),roughnessMap=image(roughMap);
 map.colorSpace=T.SRGBColorSpace;bumpMap.colorSpace=T.NoColorSpace;roughnessMap.colorSpace=T.NoColorSpace;
 return {map,bumpMap,roughnessMap};
}
function initMaterials(){
 for(const key of ['plaster','concrete','dirt','roof','awning','shutter','tile','wood','bark','sack']){
  const phone=matchMedia('(pointer:coarse)').matches;const tex=surfaceTexture(key,key==='dirt'||key==='roof'?(phone?384:512):(phone?256:384));
  B[key]=new T.MeshStandardMaterial({map:tex.map,bumpMap:tex.bumpMap,bumpScale:key==='dirt'?.12:key==='tile'?.065:key==='plaster'?.035:.022,
   roughnessMap:tex.roughnessMap,roughness:key==='roof'?.84:key==='awning'?.86:.91,metalness:key==='roof'?.14:key==='awning'?.28:0});
 }
 B.glass=new T.MeshPhysicalMaterial({color:0x304349,roughness:.19,metalness:.22,clearcoat:.75,clearcoatRoughness:.2});
}
const boxBatches=new Map(),rodBatches=new Map();
function keyFor(parent,material,type){return parent.uuid+'|'+material.uuid+'|'+type;}
function box(parent,p,d,material,rot=0,cast=true){
 const k=keyFor(parent,material,'box'+(cast?'c':'n'));let batch=boxBatches.get(k);
 if(!batch){batch={parent,material,cast,items:[]};boxBatches.set(k,batch);}
 batch.items.push({p,d,rot});
}
function rod(parent,a,b,r,material,segments=8){
 const av=V(...a),bv=V(...b),delta=bv.clone().sub(av),length=delta.length(),dir=delta.clone().normalize();
 const k=keyFor(parent,material,'rod'+segments);let batch=rodBatches.get(k);
 if(!batch){batch={parent,material,segments,items:[]};rodBatches.set(k,batch);}
 batch.items.push({mid:av.add(bv).multiplyScalar(.5),dir,length,r});
}
function flushBatches(){
 const d=new T.Object3D();
 for(const b of boxBatches.values()){
  const m=new T.InstancedMesh(new T.BoxGeometry(1,1,1),b.material,b.items.length);m.castShadow=b.cast;m.receiveShadow=true;
  b.items.forEach((o,i)=>{d.position.set(...o.p);d.rotation.set(0,o.rot,0);d.scale.set(...o.d);d.updateMatrix();m.setMatrixAt(i,d.matrix);});
  m.instanceMatrix.needsUpdate=true;m.computeBoundingSphere();b.parent.add(m);
 }
 for(const b of rodBatches.values()){
  const m=new T.InstancedMesh(new T.CylinderGeometry(1,1,1,b.segments),b.material,b.items.length);m.castShadow=true;m.receiveShadow=true;
  b.items.forEach((o,i)=>{d.position.copy(o.mid);d.quaternion.setFromUnitVectors(V(0,1,0),o.dir);d.scale.set(o.r,o.length,o.r);d.updateMatrix();m.setMatrixAt(i,d.matrix);});
  m.instanceMatrix.needsUpdate=true;m.computeBoundingSphere();b.parent.add(m);
 }
 boxBatches.clear();rodBatches.clear();
}
function meshBox(parent,p,dims,material,rotation=0,tileSize=1.7){
 const [w,h,dep]=dims,geo=new T.BoxGeometry(w,h,dep),pos=geo.attributes.position,norm=geo.attributes.normal,uv=geo.attributes.uv;
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),nx=Math.abs(norm.getX(i)),ny=Math.abs(norm.getY(i)),nz=Math.abs(norm.getZ(i));
  let u,v;if(ny>nx&&ny>nz){u=(x+w/2)/tileSize;v=(z+dep/2)/tileSize;}else if(nx>nz){u=(z+dep/2)/tileSize;v=(y+h/2)/tileSize;}else{u=(x+w/2)/tileSize;v=(y+h/2)/tileSize;}
  uv.setXY(i,u,v);
 }
 uv.needsUpdate=true;geo.computeVertexNormals();
 const m=new T.Mesh(geo,material);m.position.set(...p);m.rotation.y=rotation;m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
}
function quad(parent,points,material,uvScale=1){
 const [a,b,c,d]=points,geo=new T.BufferGeometry();
 const positions=[...a,...b,...c,...a,...c,...d],uv=[0,0,uvScale,0,uvScale,uvScale,0,0,uvScale,uvScale,0,uvScale];
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals();
 const m=new T.Mesh(geo,material);m.material.side=T.DoubleSide;m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
}
function plane(parent,w,h,material,p,rotation=[-Math.PI/2,0,0],repeat=[1,1]){
 const geo=new T.PlaneGeometry(w,h);geo.attributes.uv.setXY(0,0,0);geo.attributes.uv.setXY(1,repeat[0],0);geo.attributes.uv.setXY(2,repeat[0],repeat[1]);geo.attributes.uv.setXY(3,0,repeat[1]);geo.attributes.uv.needsUpdate=true;
 const m=new T.Mesh(geo,material);m.position.set(...p);m.rotation.set(...rotation);m.receiveShadow=true;parent.add(m);return m;
}
function makeMainRoof(g,L,D,frontZ,backZ,yFront=7.95,yBack=8.75){
 const x=L/2,front=frontZ+.42,back=backZ-.35;
 quad(g,[[-x,yBack,back],[x,yBack,back],[x,yFront,front],[-x,yFront,front]],B.roof,L/2.5);
 for(let i=0;i<=Math.floor(L/.18);i++){
  const px=-x+i*.18;
  rod(g,[px,yBack+.035,back],[px,yFront+.035,front],.009,B.steel,5);
 }
 box(g,[0,yFront-.035,front],[L+.8,.11,.18],B.steel);
 box(g,[0,yBack-.035,back],[L+.8,.11,.18],B.steel);
 box(g,[0,yBack+.02,back-.12],[L+.4,.08,.18],B.steel);
}
function addVents(parent,x,z,y){
 for(let i=0;i<3;i++){
  const h=0.08+i*.02;
  const v=new T.Mesh(new T.SphereGeometry(h,10,7),B.dark);v.scale.set(1,.7,.25);v.position.set(x+(i-1)*.23,y,z);parent.add(v);
 }
}
function addShutter(parent,x,y,z,w,h,material=B.shutter){
 meshBox(parent,[x,y,z],[w,h,.12],B.dark,0,1.2);
 meshBox(parent,[x,y,z+.075],[w-.12,h-.1,.055],material,0,.9);
 // Actual horizontal slat edges make the shutters read as separate rolled or louvered strips.
 for(let yy=y-h*.44;yy<y+h*.46;yy+=.105)box(parent,[x,yy,z+.118],[w-.16,.018,.018],material===B.wood?B.dark:B.iron,0,false);
 rod(parent,[x-w*.44,y-h*.48,z+.15],[x+w*.44,y-h*.48,z+.15],.021,B.steel,6);
}
function addBalconyRail(parent,x0,x1,z,y){
 rod(parent,[x0,y,z],[x1,y,z],.035,B.iron);
 rod(parent,[x0,y-.48,z],[x1,y-.48,z],.027,B.iron);
 rod(parent,[x0,y-.9,z],[x1,y-.9,z],.025,B.iron);
 const count=Math.ceil((x1-x0)/1.6);
 for(let i=0;i<=count;i++){const x=x0+(x1-x0)*i/count;rod(parent,[x,y-.9,z],[x,y,z],.018,B.iron,6);}
}
function makeAwning(parent,x,w,frontZ,variant=0){
 const back=frontZ-.05,front=frontZ+1.82+rnd(-.18,.18),backY=3.72,frontY=3.08+rnd(-.16,.12);
 const roofMat=variant%4===0?B.awning:B.roof;
 quad(parent,[[x-w/2,backY,back],[x+w/2,backY,back],[x+w/2,frontY,front],[x-w/2,frontY,front]],roofMat,w/3);
 const ribCount=Math.max(2,Math.ceil(w/.9));
 for(let i=0;i<=ribCount;i++){
  const xx=x-w/2+i*w/ribCount;
  rod(parent,[xx,backY+.04,back],[xx,frontY+.04,front],.014,B.iron,5);
 }
 box(parent,[x,(frontY+backY)/2,front],[w+.1,.1,.16],B.iron);
 for(const s of [-1,1])rod(parent,[x+s*w*.4,3.65,back],[x+s*w*.4,frontY-.1,front],.035,B.iron,6);
}
function makeTileStep(parent,x,w,z,variant=0){
 const top=.42,depth=1.65+rnd(-.15,.25);
 meshBox(parent,[x,top/2,z+depth/2],[w,.16,depth],B.concrete,0,1.1);
 meshBox(parent,[x,.22,z+.2],[w,.44,.4],B.tile,0,.55);
 meshBox(parent,[x,.22,z+depth-.12],[w,.44,.24],B.concrete,0,.7);
 // Thin stone border band on the nosing.
 box(parent,[x,.45,z+depth-.08],[w,.045,.09],B.cream,0,false);
 if(variant%3===0){
  for(const side of [-1,1]){
   const px=x+side*(w*.42);
   rod(parent,[px,.32,z+.15],[px,.95,z+.55],.035,B.steel,8);
   rod(parent,[px,.95,z+.55],[px,.95,z+depth-.12],.035,B.steel,8);
  }
 }
}
function addPlasticChair(parent,x,y,z,color=0x315d55){
 const chair=mat(color,.82,0);
 meshBox(parent,[x,y+.47,z],[.46,.085,.44],chair,0,.6);
 meshBox(parent,[x,y+.76,z-.16],[.46,.58,.075],chair,-.05,.6);
 for(const sx of [-1,1])for(const sz of [-1,1])rod(parent,[x+sx*.17,y+.42,z+sz*.16],[x+sx*.17,y+.05,z+sz*.16],.025,chair,6);
}
function addShopProps(parent,x,z,variant=0){
 // Shadowed, deliberately low-contrast stock: sacks, timber crates, stools and shelving.
 const wood=mat(0x644d39,.94),crate=mat(0x765a3e,.95),sack=mat(0xa99a7e,.98);
 meshBox(parent,[x-.55,.68,z],[.65,.62,.62],crate,0,.55);
 meshBox(parent,[x+.42,.48,z+.08],[.5,.45,.48],wood,0,.5);
 for(let j=0;j<3;j++){
  const bag=new T.Mesh(new T.SphereGeometry(.23,10,8),sack);
  bag.scale.set(1,.72,.76);bag.position.set(x-.08+j*.2,.35+(j%2)*.19,z+.38);parent.add(bag);
 }
 meshBox(parent,[x,1.18,z-.32],[1.45,.09,.5],wood,0,.55);
 for(let j=0;j<4;j++)meshBox(parent,[x-.5+j*.33,1.43,z-.32],[.28,.36,.25],j%2?crate:sack,0,.4);
}
function makeWing(scene,pos,rotation,L,D,tag){
 const g=new T.Group();g.position.set(...pos);g.rotation.y=rotation;scene.add(g);
 const front=D/2,back=-D/2,bays=Math.round(L/3.15),bay=L/bays;
 // Back and end walls; the front is opened into real shop bays and upper balcony recesses.
 meshBox(g,[0,4.0,back],[L,8.0,.34],B.plaster,0,2.5);
 meshBox(g,[-L/2+.15,4.0,0],[.3,8.0,D],B.plaster,0,2.3);
 meshBox(g,[L/2-.15,4.0,0],[.3,8.0,D],B.plaster,0,2.3);
 meshBox(g,[0,7.63,0],[L,.32,D],B.concrete,0,2.4);
 // Light, weathered galvanized soffit keeps the underside readable from the courtyard.
 meshBox(g,[0,7.435,0],[L-.4,.025,D-.4],B.concrete,0,2.4);
 meshBox(g,[0,.20,0],[L,.38,D],B.concrete,0,2.4);
 // The ground arcade is a deep shadowed recess with exposed reinforced-concrete columns.
 for(let i=0;i<bays;i++){
  const x=-L/2+bay*(i+.5),w=bay-.32;
  meshBox(g,[x,1.82,front-.17],[w,2.95,.32],B.dark,0,.9);
  // Interior shutter and a shallow recessed perimeter frame.
  addShutter(g,x,1.72,front+.015,w*.78,2.45,(i%4===0)?B.shutter:B.wood);
  // Some units are visibly open or partly open; the inside remains dark and undefined.
  if(i%5===2){
   meshBox(g,[x,1.5,front+.09],[w*.78,2.0,.035],B.black,0,1);
   addShopProps(g,x,front+.46,i);
   addPlasticChair(g,x-.62,.02,front+1.13,0x3e675b);
   addPlasticChair(g,x+.62,.02,front+1.13,0x466d5d);
  }else if(i%7===4){
   meshBox(g,[x,1.0,front+.35],[1.15,.95,.62],B.wood,0,.65);
   for(let j=0;j<3;j++)meshBox(g,[x-.38+j*.38,1.65,front+.4],[.3,.24,.25],B.sack,0,.45);
  }
  // Ground columns at each shop bay edge.
  for(const edge of [-1,1]){
   const xx=x+edge*bay*.49;
   meshBox(g,[xx,1.91,front+.05],[.34,3.82,.55],B.concrete,0,.7);
   meshBox(g,[xx,3.76,front+.06],[.52,.15,.68],B.concrete,0,.55);
   meshBox(g,[xx,.18,front+.06],[.48,.28,.64],B.concrete,0,.55);
  }
  // Steel and galvanized canopy broken into individual shop-bay awnings.
  if(i%4!==1)makeAwning(g,x,w+.18,front,i);
  // upper floor: warm rust-red recessed bays, deep reveals, shutter doors and ventilation vents.
  const upperFront=front-.33,uy=5.73;
  meshBox(g,[x,5.78,upperFront],[w*.68,2.14,.22],B.shutter,0,.9);
  addShutter(g,x,5.65,upperFront+.14,w*.66,1.78,B.wood);
  // Upper story piers are thick plastered/painted wall returns with the characteristic chamfered head.
  for(const edge of [-1,1]){
   const xx=x+edge*bay*.49;
   meshBox(g,[xx,5.85,front+.08],[.4,3.55,.52],B.plaster,0,.8);
   meshBox(g,[xx,7.58,front+.08],[.56,.16,.65],B.plaster,0,.8);
   // diagonal shoulder brackets under the high lintel
   const a=[xx-edge*.22,7.18,front+.16],b=[xx,7.48,front+.16];
   rod(g,a,b,.052,B.plaster,6);
  }
  // Shallow lintel with chamfered shoulders, matching the stepped upper-storey openings.
  meshBox(g,[x,6.92,front+.17],[w*.74,.18,.28],B.plaster,0,.8);
  for(const side of [-1,1]){
   const start=[x+side*w*.37,6.85,front+.17],end=[x+side*w*.26,7.17,front+.17];
   rod(g,start,end,.07,B.plaster,6);
  }
  addVents(g,x,front+.24,7.05);
  // Continuous narrow upper corridor balcony, stone edge and plain tubular rail.
  meshBox(g,[x,4.06,front+.52],[w,.16,1.15],B.concrete,0,.75);
  addBalconyRail(g,x-w*.49,x+w*.49,front+1.05,4.75);
  // Worn fascia panels and small utility plates; no unsupported business names are invented.
  if(i%3!==1){
   const fascia=i%4===0?B.cream:B.dark;
   meshBox(g,[x,3.34,front+.26],[Math.min(w*.68,2.05),.31,.07],fascia,0,.65);
   box(g,[x,3.34,front+.305],[Math.min(w*.5,1.45),.018,.018],i%4===0?B.blue:B.steel,0,false);
  }
  // Individual wall lanterns and small numbering/utility plate without invented shop names.
  meshBox(g,[x,2.76,front+.28],[.16,.22,.035],B.dark,0,.3);
  // Recess shadows and fascia.
  meshBox(g,[x,3.58,front+.02],[w,.11,.13],B.concrete,0,.7);
  if(i%2===0)makeTileStep(g,x,w*.9,front+.3,i);
 }
 // A raised continuous stone walkway along each entrance line.
 for(let i=0;i<bays;i++){
  const x=-L/2+bay*(i+.5);
  meshBox(g,[x,.18,front+1.1],[bay-.06,.32,1.35],B.tile,0,.7);
 }
 // Roof and gutters. The roof slopes away toward the rear, as visible in the photographs.
 makeMainRoof(g,L,D,front,back,7.98,8.78);
 // Main roof fascia, gutter and downpipes at intervals.
 box(g,[0,7.88,front+.42],[L+.7,.12,.24],B.steel,0,false);
 for(let x=-L/2+1.5;x<L/2;x+=12){
  rod(g,[x,7.9,front+.5],[x,6.8,front+.5],.045,B.steel,7);
  rod(g,[x,6.8,front+.5],[x,0,front+.5],.04,B.steel,7);
 }
 // Stair access at end bays, with a small exposed concrete ramp landing.
 for(const x of [-L/2+bay*.5,L/2-bay*.5]){
  const z=front+2.1;
  for(let n=0;n<5;n++)meshBox(g,[x,.08+n*.08,z+n*.28],[1.25,.16+n*.16,.36],B.concrete,0,.55);
  rod(g,[x-.62,.6,z-.3],[x-.62,1.1,z+1.4],.03,B.steel,7);
  rod(g,[x+.62,.6,z-.3],[x+.62,1.1,z+1.4],.03,B.steel,7);
 }
 g.userData.tag=tag;return g;
}
function addVehicle(scene,pos,rotation,color,kind='car'){
 const g=new T.Group();g.position.set(...pos);g.rotation.y=rotation;scene.add(g);
 const body=mat(color,.34,.18), glass=new T.MeshPhysicalMaterial({color:0x26383c,roughness:.16,metalness:.18,clearcoat:.8});
 if(kind==='car'||kind==='suv'){
  const s=new T.Shape();s.moveTo(-2.15,.55);s.lineTo(2.1,.55);s.lineTo(2.2,.84);s.lineTo(1.63,1.1);s.lineTo(.96,1.18);s.lineTo(.42,1.8);s.lineTo(-.95,1.8);s.lineTo(-1.42,1.13);s.lineTo(-1.96,1.02);s.lineTo(-2.2,.82);s.closePath();
  const geo=new T.ExtrudeGeometry(s,{depth:1.78,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:.06,bevelThickness:.05,curveSegments:8});
  geo.translate(0,0,-.89);
  const shell=new T.Mesh(geo,body);shell.castShadow=true;shell.receiveShadow=true;g.add(shell);
  // Side windows are separate, dark, slightly reflective glass polygons.
  for(const side of [-1,1]){
   const win=new T.Shape();win.moveTo(-1.26,1.16);win.lineTo(-.78,1.69);win.lineTo(.27,1.69);win.lineTo(.76,1.17);win.closePath();
   const win2=new T.Mesh(new T.ShapeGeometry(win),glass);win2.position.z=side*.902;win2.castShadow=false;g.add(win2);
   rod(g,[-1.36,1.12,side*.91],[.82,1.12,side*.91],.023,B.iron,5);
   rod(g,[-.35,.85,side*.93],[.45,.85,side*.93],.018,B.iron,5);
   const mirror=new T.Mesh(new T.BoxGeometry(.18,.11,.14),B.chrome);mirror.position.set(.72,1.12,side*.96);g.add(mirror);
   for(const xx of [-1.42,1.36]){
    const wheel=new T.Mesh(new T.CylinderGeometry(.4,.4,.22,24),B.rubber);wheel.rotation.x=Math.PI/2;wheel.position.set(xx,.43,side*.83);wheel.castShadow=true;g.add(wheel);
    const hub=new T.Mesh(new T.CylinderGeometry(.20,.20,.23,16),B.chrome);hub.rotation.x=Math.PI/2;hub.position.set(xx,.43,side*.84);g.add(hub);
   }
  }
  const windShape=new T.Shape();windShape.moveTo(-.72,1.16);windShape.lineTo(-.42,1.72);windShape.lineTo(.42,1.72);windShape.lineTo(.72,1.16);windShape.closePath();
  const windshield=new T.Mesh(new T.ShapeGeometry(windShape),glass);windshield.position.set(.56,0,0);windshield.rotation.y=Math.PI/2;g.add(windshield);
  const rearWinShape=new T.Shape();rearWinShape.moveTo(-.62,1.16);rearWinShape.lineTo(-.35,1.72);rearWinShape.lineTo(.35,1.72);rearWinShape.lineTo(.62,1.16);rearWinShape.closePath();
  const rearGlass=new T.Mesh(new T.ShapeGeometry(rearWinShape),glass);rearGlass.position.set(-1.08,0,0);rearGlass.rotation.y=Math.PI/2;g.add(rearGlass);
  box(g,[2.08,.88,.57],[.06,.2,.22],B.white,0,false);box(g,[2.08,.88,-.57],[.06,.2,.22],B.white,0,false);
  box(g,[-2.08,.82,.58],[.06,.17,.2],B.red,0,false);box(g,[-2.08,.82,-.58],[.06,.17,.2],B.red,0,false);
  if(kind==='suv')meshBox(g,[0,1.83,0],[2.2,.14,1.65],body,0,1);
 }else if(kind==='van'){
  // Long-roof commercial passenger minibus with a separate glazed cabin and sliding-door seams.
  meshBox(g,[0,.93,0],[4.35,1.25,1.88],body,0,1.1);
  meshBox(g,[-.05,1.65,0],[3.35,.62,1.82],body,0,1.1);
  for(const side of [-1,1]){
   for(let i=0;i<4;i++){
    const xx=-1.28+i*.78;
    meshBox(g,[xx,1.68,side*.948],[.58,.38,.045],glass,0,.8);
    rod(g,[xx-.31,1.43,side*.97],[xx+.31,1.43,side*.97],.014,B.iron,5);
   }
   for(const x of [-1.35,1.42]){
    const wheel=new T.Mesh(new T.CylinderGeometry(.39,.39,.21,24),B.rubber);wheel.rotation.x=Math.PI/2;wheel.position.set(x,.42,side*.96);wheel.castShadow=true;g.add(wheel);
    const hub=new T.Mesh(new T.CylinderGeometry(.19,.19,.22,16),B.chrome);hub.rotation.x=Math.PI/2;hub.position.set(x,.42,side*.97);g.add(hub);
   }
   const mirror=new T.Mesh(new T.BoxGeometry(.18,.12,.2),B.chrome);mirror.position.set(1.75,1.35,side*1.02);g.add(mirror);
  }
  meshBox(g,[2.12,1.34,0],[.08,.62,1.4],glass,0,.8);
  box(g,[2.19,.88,.62],[.07,.18,.24],B.white,0,false);
  box(g,[2.19,.88,-.62],[.07,.18,.24],B.white,0,false);
  box(g,[-2.19,.85,.62],[.07,.18,.22],B.red,0,false);
  box(g,[-2.19,.85,-.62],[.07,.18,.22],B.red,0,false);
 }else if(kind==='truck'){
  meshBox(g,[-.4,.95,0],[2.4,1.2,1.85],body,0,1);
  meshBox(g,[-.25,1.67,0],[1.4,.35,1.75],body,0,1);
  meshBox(g,[.63,1.42,0],[1.1,.95,1.8],glass,0,1);
  meshBox(g,[-2.05,1.35,0],[1.1,1.95,2.0],B.white,0,1);
  for(const side of [-1,1])for(const x of [-1.2,1.5]){
   const wheel=new T.Mesh(new T.CylinderGeometry(.38,.38,.2,22),B.rubber);wheel.rotation.x=Math.PI/2;wheel.position.set(x,.4,side*.96);wheel.castShadow=true;g.add(wheel);
  }
 }else if(kind==='cargo'){
  // Three-wheeled cargo tricycle with an open rear bed, tubular frame and wrapped loads.
  for(const [x,z] of [[-.82,-.72],[-.82,.72],[1.0,0]]){
   const w=new T.Mesh(new T.CylinderGeometry(.36,.36,.17,20),B.rubber);w.rotation.x=Math.PI/2;w.position.set(x,.38,z);w.castShadow=true;g.add(w);
   const hub=new T.Mesh(new T.CylinderGeometry(.12,.12,.18,14),B.chrome);hub.rotation.x=Math.PI/2;hub.position.set(x,.38,z);g.add(hub);
  }
  meshBox(g,[-.82,.95,0],[1.65,.75,1.42],B.black,0,1);
  meshBox(g,[-.82,1.45,0],[1.65,.08,1.42],B.iron,0,1);
  for(const x of [-1.6,-.1])for(const z of [-.66,.66])rod(g,[x,1.48,z],[x,2.2,z],.035,B.iron,6);
  for(const z of [-.66,.66])rod(g,[-1.6,2.2,z],[-.1,2.2,z],.035,B.iron,6);
  meshBox(g,[.8,1.05,0],[1.3,.85,1.25],B.black,0,1);
  meshBox(g,[.8,1.54,0],[1.15,.08,1.1],B.iron,0,1);
  // Cargo sacks are irregular, visibly heaped rather than a single cuboid.
  for(let i=0;i<5;i++){const sack=new T.Mesh(new T.SphereGeometry(.34,12,10),B.sack);sack.scale.set(1.1,.68,.8);sack.position.set(-1.12+rnd(-.22,.22),1.72+rnd(-.1,.12),rnd(-.42,.42));sack.castShadow=true;g.add(sack);}
  rod(g,[.05,1.9,-.52],[.25,1.9,.52],.035,B.steel,6);
 }
 return g;
}
function addMotorcycle(scene,x,z,rotation=0,paint=0x2f5062){
 const g=new T.Group();g.position.set(x,0,z);g.rotation.y=rotation;scene.add(g);
 const body=mat(paint,.38,.16),seat=mat(0x242522,.88);
 for(const xx of [-.82,.82]){
  const wheel=new T.Mesh(new T.CylinderGeometry(.34,.34,.15,24),B.rubber);wheel.rotation.x=Math.PI/2;wheel.position.set(xx,.37,0);wheel.castShadow=true;g.add(wheel);
  const rim=new T.Mesh(new T.CylinderGeometry(.19,.19,.16,18),B.chrome);rim.rotation.x=Math.PI/2;rim.position.set(xx,.37,0);g.add(rim);
  const hub=new T.Mesh(new T.CylinderGeometry(.07,.07,.17,12),B.iron);hub.rotation.x=Math.PI/2;hub.position.set(xx,.37,0);g.add(hub);
 }
 rod(g,[-.82,.37,0],[-.12,.72,0],.035,B.steel,7);
 rod(g,[-.12,.72,0],[.82,.37,0],.032,B.iron,7);
 rod(g,[.82,.37,0],[.63,1.12,0],.028,B.steel,7);
 rod(g,[.63,1.12,0],[.84,1.22,0],.028,B.iron,7);
 rod(g,[-.82,.37,0],[-.42,.91,0],.032,B.iron,7);
 const tank=new T.Mesh(new T.SphereGeometry(.34,16,12),body);tank.scale.set(1.3,.72,.76);tank.position.set(.08,.91,0);tank.castShadow=true;g.add(tank);
 meshBox(g,[-.48,.79,0],[.62,.18,.48],B.dark,0,.7);
 const saddle=new T.Mesh(new T.BoxGeometry(.58,.13,.48),seat);saddle.position.set(-.4,1.08,0);saddle.rotation.z=-.06;g.add(saddle);
 const motor=new T.Mesh(new T.BoxGeometry(.5,.48,.42),B.iron);motor.position.set(-.05,.54,0);g.add(motor);
 rod(g,[.65,1.18,-.32],[.65,1.18,.32],.026,B.iron,7);
 for(const side of [-1,1]){
  rod(g,[.65,1.15,side*.32],[.58,.56,side*.32],.03,B.steel,7);
  const mirror=new T.Mesh(new T.SphereGeometry(.065,10,8),B.chrome);mirror.position.set(.5,1.46,side*.35);g.add(mirror);
  rod(g,[.58,1.26,side*.32],[.5,1.43,side*.35],.018,B.iron,6);
 }
 const exhaust=new T.Mesh(new T.CylinderGeometry(.055,.07,.86,12),B.chrome);exhaust.rotation.z=Math.PI/2;exhaust.position.set(-.28,.48,.22);g.add(exhaust);
 const lamp=new T.Mesh(new T.SphereGeometry(.14,14,10),new T.MeshPhysicalMaterial({color:0xd8d0a8,roughness:.25,metalness:.08,emissive:0x242019}));lamp.position.set(.88,1.02,0);g.add(lamp);
 box(g,[.98,.66,.22],[.14,.12,.14],B.red,0,false);
 return g;
}
function addPerson(scene,pos,rotation=0,shirt=0x905d49,pose=0){
 const g=new T.Group();g.position.set(...pos);g.rotation.y=rotation;scene.add(g);
 const fabric=mat(shirt,.94,0),pants=mat(0x353a38,.92),skin=mat(0x754c39,.93),shoe=mat(0x1d1e1c,.96);
 const torso=new T.Mesh(new T.CapsuleGeometry(.22,.56,5,8),fabric);torso.position.set(0,1.25,0);torso.castShadow=true;g.add(torso);
 const head=new T.Mesh(new T.SphereGeometry(.155,12,10),skin);head.position.set(0,1.88,0);head.castShadow=true;g.add(head);
 // Clothing silhouettes with natural proportions; people are small scene-scale actors.
 for(const s of [-1,1]){
  const leg=new T.Mesh(new T.CapsuleGeometry(.075,.58,4,7),pants);leg.position.set(s*.1,.55,pose? s*.1:0);leg.rotation.z=pose?s*.13:0;g.add(leg);
  const arm=new T.Mesh(new T.CapsuleGeometry(.06,.48,4,7),fabric);arm.position.set(s*.29,1.25,0);arm.rotation.z=s*.22;g.add(arm);
  const hand=new T.Mesh(new T.SphereGeometry(.07,8,8),skin);hand.position.set(s*.31,.98,0);g.add(hand);
 }
 const foot=new T.Mesh(new T.BoxGeometry(.2,.11,.36),shoe);foot.position.set(0,.13,.06);g.add(foot);
 return g;
}
function addPalm(scene,x,z,h=7,scale=1){
 const g=new T.Group();g.position.set(x,0,z);scene.add(g);
 const trunkMat=B.bark;
 const trunk=new T.Mesh(new T.CylinderGeometry(.22*scale,.36*scale,h,11,5),trunkMat);trunk.position.y=h/2;trunk.castShadow=true;g.add(trunk);
 for(let i=0;i<11;i++){
  const a=i*Math.PI*2/11,dx=Math.sin(a),dz=Math.cos(a),reach=(2.4+rnd(-.25,.4))*scale;
  const start=V(0,h,0),middle=V(dx*reach*.54,h+.25*scale,dz*reach*.54),tip=V(dx*reach,h-.75*scale,dz*reach);
  rod(g,start.toArray(),middle.toArray(),.055*scale,B.leaf2,6);
  rod(g,middle.toArray(),tip.toArray(),.018*scale,B.leaf,5);
  // Curved palm pinnae arranged in alternating feather rows.
  for(let j=1;j<11;j++){
   const t=j/11,p=start.clone().lerp(middle,t),len=(.7*(1-t)+.2)*scale;
   const v1=p.clone().add(V(dz*len,-.27*scale,-dx*len)),v2=p.clone().add(V(-dz*len,-.27*scale,dx*len));
   rod(g,p.toArray(),v1.toArray(),.021*scale,B.leaf3,4);rod(g,p.toArray(),v2.toArray(),.021*scale,B.leaf2,4);
  }
 }
 return g;
}
function addBroadleaf(scene,x,z,height=5,radius=2.2){
 const g=new T.Group();g.position.set(x,0,z);scene.add(g);
 const trunk=new T.Mesh(new T.CylinderGeometry(.16,.3,height*.48,10),B.bark);trunk.position.y=height*.24;trunk.castShadow=true;g.add(trunk);
 for(let i=0;i<16;i++){
  const a=i*2.4,rr=radius*rnd(.4,1),yy=height*.5+rnd(-.2,1.1);
  const leaf=new T.Mesh(new T.IcosahedronGeometry(rnd(.5,.95),2),choose([B.leaf,B.leaf2,B.leaf3]));
  leaf.position.set(Math.cos(a)*rr,yy,Math.sin(a)*rr);leaf.scale.set(1.1,.7,.9);leaf.castShadow=true;g.add(leaf);
 }
 return g;
}
function addMarketBlock(scene){
 const g=new T.Group();g.position.set(0,0,-31);scene.add(g);
 const W=22,D=11,front=D/2;
 meshBox(g,[0,5.4,-D/2],[W,10.8,.4],B.plaster,0,2.2);
 meshBox(g,[0,.3,0],[W,.6,D],B.concrete,0,2);
 for(let floor=0;floor<3;floor++){
  const y=1.9+floor*3.45;
  for(let i=0;i<7;i++){
   const x=-W/2+2+i*3;
   meshBox(g,[x,y,front+.15],[1.72,2.15,.1],B.dark,0,.9);
   meshBox(g,[x,y,front+.22],[1.3,1.65,.05],B.glass,0,1);
   box(g,[x,y-1.22,front+.55],[2,.13,.7],B.concrete,0,false);
  }
  for(let x=-W/2+.2;x<=W/2;x+=3.1)meshBox(g,[x,y,front+.18],[.3,3.25,.44],B.plaster,0,.8);
 }
 makeMainRoof(g,W,D,front,-D/2,11.45,12.1);
 // Exterior metal service stair and landing on the east end, visible in the far distance.
 for(let floor=0;floor<3;floor++){
  const y=2+floor*3.45;
  meshBox(g,[W/2+1,y+.6,0],[1.6,.15,2.4],B.iron,0,.9);
  for(let n=0;n<12;n++)meshBox(g,[W/2+1,y+n*.25,-1.1+n*.18],[1.1,.1,.22],B.steel,0,.8);
  for(const z of [-1,1])rod(g,[W/2+.35,y, z],[W/2+1.6,y+2.8,z],.025,B.iron,6);
 }
 return g;
}
function makeSkyTexture(){
 const c=document.createElement('canvas');c.width=1024;c.height=512;const ctx=c.getContext('2d');
 const g=ctx.createLinearGradient(0,0,0,512);g.addColorStop(0,'#aabac4');g.addColorStop(.48,'#c5cfd0');g.addColorStop(.82,'#d4d5cf');g.addColorStop(1,'#d6d0c4');ctx.fillStyle=g;ctx.fillRect(0,0,1024,512);
 const image=ctx.getImageData(0,0,1024,512),data=image.data;
 for(let y=0;y<512;y++)for(let x=0;x<1024;x++){
  const i=(y*1024+x)*4,u=x/1024,v=y/512;
  const cloud=(Math.sin(u*17+Math.sin(v*9)*1.8)+Math.sin(u*39+v*16)+Math.sin(u*73-v*21))*.11;
  const wisps=Math.max(0,cloud-.09)*(v>.15&&v<.82?1:.22);
  data[i]=clamp(data[i]+wisps*66,0,255);data[i+1]=clamp(data[i+1]+wisps*62,0,255);data[i+2]=clamp(data[i+2]+wisps*55,0,255);
 }
 ctx.putImageData(image,0,0);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.mapping=T.EquirectangularReflectionMapping;tex.needsUpdate=true;return tex;
}
function addForegroundFence(scene,x,z,length=5){
 for(const px of [-length/2,length/2]){
  rod(scene,[x+px,0,z],[x+px,1.18,z],.052,B.iron,8);
  const cap=new T.Mesh(new T.SphereGeometry(.11,10,8),B.yellow);cap.position.set(x+px,1.24,z);scene.add(cap);
 }
 rod(scene,[x-length/2,1.0,z],[x+length/2,1.0,z],.04,B.iron,8);
 rod(scene,[x-length/2,.14,z],[x+length/2,.14,z],.03,B.iron,8);
 for(let i=0;i<11;i++){
  const px=x-length/2+.3+i*(length-.6)/10;
  rod(scene,[px,.15,z],[px,.98,z],.02,B.iron,6);
  const ring=new T.Mesh(new T.TorusGeometry(.15,.022,6,14),B.iron);ring.position.set(px,.57,z);scene.add(ring);
 }
}
function addHillAndHorizon(scene){
 const verts=[],indices=[],cols=[],segments=64;
 for(let z=0;z<=18;z++)for(let x=0;x<=64;x++){
  const px=-90+x*2.8,pz=-51-z*2.5;
  const ridge=4.5+Math.sin(px*.075)*2.8+Math.sin(px*.21+1.8)*1.5+Math.sin(pz*.12)*.8;
  const yy=ridge+Math.sin(px*.22+pz*.14)*.35;
  verts.push(px,yy,pz);const c=new T.Color().setHSL(.27+rnd(-.02,.035),.18+rnd(0,.06),.24+rnd(0,.09));cols.push(c.r,c.g,c.b);
  if(x<64&&z<18){const i=z*65+x;indices.push(i,i+65,i+1,i+1,i+65,i+66);}
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setAttribute('color',new T.Float32BufferAttribute(cols,3));geo.setIndex(indices);geo.computeVertexNormals();
 const hills=new T.Mesh(geo,new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:1,side:T.DoubleSide}));hills.receiveShadow=true;scene.add(hills);
 // Distant low-rise blocks and a few taller apartment silhouettes match the far skyline.
 const distantBuildings=[
  {x:-31,z:-67,w:9,d:7,h:13,base:4.6},
  {x:-13,z:-73,w:11,d:8,h:17,base:5.2},
  {x:12,z:-70,w:10,d:8,h:14,base:4.8},
  {x:31,z:-65,w:8,d:7,h:11,base:4.3}
 ];
 for(const b of distantBuildings){
  meshBox(scene,[b.x,b.base+b.h/2,b.z],[b.w,b.h,b.d],B.concrete,0,3.2);
  meshBox(scene,[b.x,b.base+b.h+.12,b.z],[b.w+.25,.24,b.d+.25],B.cream,0,2.5);
  for(let floor=0;floor<Math.floor(b.h/2.55);floor++){
   const yy=b.base+1.25+floor*2.55;
   for(let bay=0;bay<Math.max(3,Math.floor(b.w/2.2));bay++){
    const xx=b.x-b.w*.38+bay*(b.w*.76/Math.max(1,Math.floor(b.w/2.2)-1));
    meshBox(scene,[xx,yy,b.z+b.d/2+.04],[.92,1.2,.055],B.glass,0,.85);
    box(scene,[xx,yy-.66,b.z+b.d/2+.08],[1.04,.06,.08],B.concrete,0,false);
   }
  }
 }
 // Slender lattice masts appear on the distant skyline in two source views.
 for(const [x,z,h] of [[-43,-63,17],[34,-71,14]]){
  rod(scene,[x,4,z],[x,4+h,z],.045,B.iron,6);
  for(let y=6;y<h+2;y+=3){
   rod(scene,[x-.82,y,z],[x+.82,y,z],.018,B.iron,5);
   rod(scene,[x,y,z-.82],[x,y,z+.82],.018,B.iron,5);
   rod(scene,[x-.82,y-1,z],[x+.82,y+1,z],.014,B.iron,5);
   rod(scene,[x+.82,y-1,z],[x-.82,y+1,z],.014,B.iron,5);
  }
 }
 // distant tree crown clusters soften the skyline; they are silhouettes, not invented foreground landscaping.
 for(let i=0;i<90;i++){
  const x=rnd(-85,85),z=rnd(-65,-82),y=5+Math.sin(x*.075)*2.8+Math.sin(x*.21+1.8)*1.5;
  const leaf=new T.Mesh(new T.IcosahedronGeometry(rnd(.5,1.8),1),choose([B.leaf,B.leaf2,B.leaf3]));leaf.position.set(x,y,z);leaf.scale.set(1.6,.8,1.2);scene.add(leaf);
 }
}
export function buildPlaza(scene){
 initMaterials();
 const sky=new T.HemisphereLight(0xd8e6f4,0x8b725c,1.25);scene.add(sky);
 const sun=new T.DirectionalLight(0xffdfbd,2.45);sun.position.set(-35,48,25);sun.castShadow=true;
 const phone=matchMedia('(pointer:coarse)').matches,qa=!!navigator.webdriver;sun.shadow.mapSize.set(qa?1024:phone?768:2048,qa?1024:phone?768:2048);sun.shadow.camera.left=-42;sun.shadow.camera.right=42;sun.shadow.camera.top=34;sun.shadow.camera.bottom=-34;sun.shadow.camera.near=1;sun.shadow.camera.far=140;sun.shadow.normalBias=.035;sun.shadow.bias=-.00015;scene.add(sun);
 const fill=new T.DirectionalLight(0xd6e3ef,.38);fill.position.set(28,20,-36);scene.add(fill);
 const skyTexture=makeSkyTexture();scene.background=skyTexture;scene.environment=navigator.webdriver?null:skyTexture;scene.fog=new T.FogExp2(0xc4cecf,.0018);
 // Dusty hard-packed yard, with a lightly undulating surface and worn wheel paths.
 const groundGeo=new T.PlaneGeometry(110,130,144,168);groundGeo.rotateX(-Math.PI/2);
 const gp=groundGeo.attributes.position,guv=groundGeo.attributes.uv;
 for(let i=0;i<gp.count;i++){const x=gp.getX(i),z=gp.getZ(i);gp.setY(i,Math.sin(x*.25+z*.12)*.025+Math.sin(z*.51)*.018+rnd(-.009,.009));guv.setXY(i,(x+55)/2.3,(z+65)/2.3);}
 guv.needsUpdate=true;groundGeo.computeVertexNormals();
 const ground=new T.Mesh(groundGeo,B.dirt);ground.position.set(0,-.12,-5);ground.receiveShadow=true;scene.add(ground);
 const rutMat=new T.MeshStandardMaterial({color:0x6e6357,roughness:1,transparent:true,opacity:.18,depthWrite:false});
 const crackMat=new T.MeshStandardMaterial({color:0x514b44,roughness:1,transparent:true,opacity:.24,depthWrite:false});
 function groundLine(points,radius,material){
  const curve=new T.CatmullRomCurve3(points.map(p=>V(...p)));
  const tube=new T.Mesh(new T.TubeGeometry(curve,Math.max(24,points.length*8),radius,5,false),material);
  tube.position.y=0;tube.castShadow=false;tube.receiveShadow=false;scene.add(tube);
 }
 groundLine([[-11,-.08,22],[-8,-.08,12],[-7.8,-.08,4],[-3,-.08,-5],[0,-.08,-18]],.035,rutMat);
 groundLine([[-9.4,-.08,22],[-6.1,-.08,12],[-5.9,-.08,4],[-1.1,-.08,-5],[2,-.08,-18]],.03,rutMat);
 groundLine([[8,-.08,23],[6.8,-.08,13],[7.2,-.08,3],[11,-.08,-7]],.032,rutMat);
 groundLine([[-22,-.08,9],[-14,-.08,8.5],[-6,-.08,8],[2,-.08,7]],.012,crackMat);
 groundLine([[3,-.08,-1],[5,-.08,-2.3],[6.3,-.08,-5],[8.5,-.08,-6]],.012,crackMat);
 const gritGeo=new T.IcosahedronGeometry(.055,0),grit=new T.InstancedMesh(gritGeo,mat(0x777065,.98),280),dummy=new T.Object3D();
 for(let i=0;i<280;i++){dummy.position.set(rnd(-32,32),-.04+rnd(-.012,.012),rnd(-38,27));const sc=rnd(.25,1.1);dummy.scale.set(sc,rnd(.2,.65)*sc,rnd(.35,1.2)*sc);dummy.rotation.set(rnd(0,Math.PI),rnd(0,Math.PI),rnd(0,Math.PI));dummy.updateMatrix();grit.setMatrixAt(i,dummy.matrix);}
 grit.instanceMatrix.needsUpdate=true;grit.castShadow=false;grit.receiveShadow=true;scene.add(grit);
 // Paired long retail elevations, aligned to the photographed open market yard.
 const west=makeWing(scene,[-18,0,12],Math.PI/2,80,9.8,'West shop row');
 const east=makeWing(scene,[18,0,12],-Math.PI/2,80,9.8,'East shop row');
 const rear=addMarketBlock(scene);
 // A few lower distant retail blocks are visible beyond the main end building.
 for(const [x,z,w,d] of [[-19,-43,15,8],[19,-43,18,9],[0,-52,31,8]]){
  const b=new T.Group();b.position.set(x,0,z);scene.add(b);
  meshBox(b,[0,2.0,-d/2],[w,4,d],B.plaster,0,2);
  meshBox(b,[0,.24,0],[w,.45,d],B.concrete,0,2);
  for(let i=0;i<Math.floor(w/3);i++){const xx=-w/2+1.5+i*3;addShutter(b,xx,1.7,d/2+.1,2.2,2.6);box(b,[xx,3.8,d/2+.2],[2.8,.18,.45],B.iron);}
  makeMainRoof(b,w,d,d/2,-d/2,4.0,4.5);
 }
 // Foreground: loose pipes, steel sections, pallets and stacked building supplies are visible in the source views.
 const pipeMat=B.steel;
 for(let i=0;i<9;i++){
  const z=18.2+i*.18,x=-10.6+rnd(-.3,.35);
  const pipe=new T.Mesh(new T.CylinderGeometry(.11,.11,8.4,12),pipeMat);pipe.rotation.z=Math.PI/2;pipe.position.set(x, .28+i*.09,z);pipe.castShadow=true;scene.add(pipe);
 }
 for(let i=0;i<7;i++){
  const bar=new T.Mesh(new T.CylinderGeometry(.035,.035,7.6,8),B.iron);bar.rotation.z=Math.PI/2;bar.position.set(-9.2+rnd(-.3,.3),.22+i*.06,19.9+rnd(-.3,.3));bar.castShadow=true;scene.add(bar);
 }
 // Sheet stacks and pallets.
 for(let stack=0;stack<3;stack++){
  const x=-11.1+stack*1.4,z=15.2-stack*.45;
  for(let n=0;n<8;n++){const m=meshBox(scene,[x,.1+n*.075,z],[1.65,.07,2.15],n%2?B.steel:B.awning,0,1);m.rotation.z=.035;}
 }
 for(let i=0;i<7;i++)meshBox(scene,[10.2+i*.38,.35,9.2],[.34,.68,.55],i%2?B.wood:B.sack,0,.7);
 // Vehicles and traffic positions follow the visible foreground/parking arrangements.
 addVehicle(scene,[-12.1,0,8.6],0,0xd7d6cf,'truck');
 addVehicle(scene,[-8.1,0,8.2],0,0xe4e1d7,'car');
 addVehicle(scene,[-4.1,0,8.0],0,0x30383d,'suv');
 addVehicle(scene,[0,0,8.15],0,0x989e9f,'car');
 addVehicle(scene,[4.2,0,8.35],0,0x202a31,'car');
 addVehicle(scene,[8.4,0,8.6],0,0x59636a,'suv');
 addVehicle(scene,[12.4,0,8.85],0,0xd5d2c8,'car');
 addVehicle(scene,[15.4,0,25.5],Math.PI*.5,0x232725,'cargo');
 addVehicle(scene,[1.2,0,-12],Math.PI*.5,0xc4a44f,'van');
 // Parked motorcycles appear beside tiled shop thresholds in the source photographs.
 addMotorcycle(scene,-10.7,15.8,.08,0x29455d);
 addMotorcycle(scene,12.1,4.6,Math.PI*.92,0x1d252b);
 // Small human figures stay at the real scale and density visible in the source photographs.
 addPerson(scene,[-9.2,.0,3.6],-.2,0x9b6a53);
 addPerson(scene,[-11.1,.0,5.2],.15,0x965e87);
 addPerson(scene,[-8.3,.0,6.0],-.4,0xc39253);
 addPerson(scene,[14.5,.0,4.0],Math.PI,0x455e56);
 addPerson(scene,[0.8,.0,22.3],.3,0x72534b);
 addPerson(scene,[-4.1,.0,-2.2],.1,0x5a6f71);
 addForegroundFence(scene,14.5,33.3,5.2);
 // Far hillside and sparse palms, consistent with the distant green ridge in the photographs.
 addHillAndHorizon(scene);
 addPalm(scene,-28,-21,8.2,1.1);addPalm(scene,28,-24,7.8,1.05);
 const lamps=[];
 for(const [x,z] of [[-18,14],[18,14],[-18,-19],[18,-19]]){
  rod(scene,[x,0,z],[x,5.6,z],.08,B.iron);rod(scene,[x,5.6,z],[x+.6,5.8,z],.045,B.iron);
  const light=new T.PointLight(0xffd1a0,0,12,2);light.position.set(x+.6,5.6,z);scene.add(light);lamps.push(light);
 }
 flushBatches();
 const landmarks=[
  {id:'west-row',name:'West retail row',point:V(-18,6,-6),description:'Long two-storey shop façade with upper shutters and a continuous metal balcony rail.'},
  {id:'east-row',name:'East retail row',point:V(18,5,-5),description:'Opposing line of retail units with a long roof and shaded ground-floor frontage.'},
  {id:'far-block',name:'Far market block',point:V(0,8,-31),description:'The taller block visible at the distant end of the open yard.'},
  {id:'yard',name:'Open trading yard',point:V(0,.2,1),description:'The broad hard-packed yard used for loading, parking and movement between the shop rows.'},
  {id:'parking',name:'Parking and loading',point:V(11,.4,18),description:'Vehicle parking and loading near the open forecourt.'},
  {id:'materials',name:'Construction materials',point:V(-10,.8,18),description:'Pipes and metal sections resting beside the market frontage.'}
 ];
 function setNight(on){
  sun.intensity=on?.32:2.45;sky.intensity=on?.5:1.25;fill.intensity=on?.15:.38;
  scene.background=on?new T.Color(0x151d23):skyTexture;scene.environment=on?null:skyTexture;scene.fog.color.set(on?0x151d23:0xc4cecf);
  lamps.forEach(l=>l.intensity=on?22:0);
 }
 return {setNight,landmarks,wings:[west,east,rear],lights:lamps};
}
