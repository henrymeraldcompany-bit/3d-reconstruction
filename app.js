import * as T from './vendor/three.module.js';
import {OrbitControls} from './vendor/OrbitControls.js';
import {buildPlaza} from './model.js';
const $=id=>document.getElementById(id),canvas=$('scene'),mobile=matchMedia('(pointer:coarse)').matches||innerWidth<760,automated=!!navigator.webdriver;
let renderer,scene,camera,controls,plaza;
try{renderer=new T.WebGLRenderer({canvas,antialias:!mobile,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:true});}
catch(err){$('loader').querySelector('span').textContent='This device could not start WebGL. Open the site in Chrome with hardware acceleration enabled.';throw err;}
renderer.setPixelRatio(Math.min(devicePixelRatio,automated?.7:mobile?1.25:1.65));renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled=!automated;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.outputColorSpace=T.SRGBColorSpace;
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.16;
scene=new T.Scene();camera=new T.PerspectiveCamera(54,innerWidth/innerHeight,.08,180);camera.position.set(-3,2.45,47);
plaza=buildPlaza(scene);controls=new OrbitControls(camera,canvas);
controls.target.set(0,3.1,-13);controls.enableDamping=true;controls.dampingFactor=.075;controls.rotateSpeed=mobile?.58:.78;controls.zoomSpeed=.82;controls.panSpeed=.72;controls.minDistance=4.2;controls.maxDistance=60;controls.minPolarAngle=.16;controls.maxPolarAngle=Math.PI*.485;controls.screenSpacePanning=false;controls.update();
const views=[
{name:'Photo 01 · Main entrance',pos:[-3,2.45,47],target:[0,3.1,-16],fov:60},
{name:'Photo 02 · West approach',pos:[-8.5,2.9,28],target:[-18,4.1,-5],fov:54},
{name:'Photo 03 · Long elevation',pos:[-2.5,2.25,13],target:[-18,3.8,7],fov:50},
{name:'Photo 04 · Shopfront detail',pos:[0.5,2.25,10],target:[-18,3.8,10],fov:48},
{name:'Photo 05 · Far market end',pos:[-1,2.8,5],target:[0,5.2,-31],fov:54},
{name:'Photo 06 · Parking frontage',pos:[-1,2.5,34],target:[15,3.6,-5],fov:56},
{name:'Balcony detail',pos:[-9.2,4.5,10],target:[-18,5.2,2],fov:48},
{name:'Aerial overview',pos:[0,43,32],target:[0,1,-8],fov:49}
];
let current=0,night=false,walking=false,panorama=false,pinsOn=false,last=performance.now(),toastTimer=0,cameraTransition=null,panoYaw=0,panoPitch=0,renderNeeded=true;
const $views=$('views'),viewButtons=[];
for(let i=0;i<views.length;i++){const b=document.createElement('button');b.className='viewbtn'+(i===0?' active':'');b.textContent=views[i].name;b.onclick=()=>goto(i);$views.append(b);viewButtons.push(b);const o=document.createElement('option');o.value=String(i);o.textContent=views[i].name;$('view-select').append(o);}
function setPressed(id,on){$(id).setAttribute('aria-pressed',String(on));}
function toast(message){const el=$('toast');el.textContent=message;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2300);}
function hint(message){const h=$('hint');h.textContent=message;h.style.opacity='1';clearTimeout(hint.timer);hint.timer=setTimeout(()=>h.style.opacity='0',4500);}
function syncView(){viewButtons.forEach((b,i)=>b.classList.toggle('active',i===current&&!walking&&!panorama));$('view-select').value=String(current);}
function goto(index,options={}){current=(index+views.length)%views.length;const v=views[current];walking=false;panorama=false;controls.enabled=true;$('walkpad').classList.remove('show');setPressed('walk',false);setPressed('panorama',false);cameraTransition={fromPosition:camera.position.clone(),toPosition:new T.Vector3(...v.pos),fromTarget:controls.target.clone(),toTarget:new T.Vector3(...v.target),fromFov:camera.fov,toFov:v.fov,started:performance.now(),duration:760};renderNeeded=true;syncView();$('info-panel').classList.remove('show');hint(mobile?'Drag to orbit · Pinch to zoom · Two fingers to pan':'Drag to orbit · Scroll to zoom · Right-drag to pan');if(!options.silent)history.replaceState(null,'',location.pathname+(night?'?time=night':''));}
$('prev').onclick=()=>goto(current-1);$('next').onclick=()=>goto(current+1);$('home').onclick=()=>goto(0);$('view-select').onchange=e=>goto(Number(e.target.value));
$('zoom-in').onclick=()=>{if(walking||panorama)return;camera.position.lerp(controls.target,.12);controls.update();};$('zoom-out').onclick=()=>{if(walking||panorama)return;const d=camera.position.clone().sub(controls.target);camera.position.copy(controls.target).addScaledVector(d,1.18);controls.update();};
function setNight(on){night=on;plaza.setNight(on);setPressed('day',!on);setPressed('night',on);$('day').classList.toggle('active',!on);$('night').classList.toggle('active',on);renderer.toneMappingExposure=on?1.04:1.16;renderNeeded=true;history.replaceState(null,'',location.pathname+(on?'?time=night':''));}
$('day').onclick=()=>setNight(false);$('night').onclick=()=>setNight(true);
const pinEls=[];
for(const mark of plaza.landmarks){const el=document.createElement('button');el.className='pin';el.innerHTML='<i></i><span></span>';el.querySelector('span').textContent=mark.name;el.hidden=true;el.onclick=()=>{$('info-title').textContent=mark.name;$('info-copy').textContent=mark.description;$('info-panel').classList.add('show');toast('Landmark selected');};$('pin-layer').append(el);pinEls.push({el,mark});}
$('pins').onclick=()=>{pinsOn=!pinsOn;setPressed('pins',pinsOn);if(!pinsOn)$('info-panel').classList.remove('show');projectPins();toast(pinsOn?'Landmark labels are on':'Landmark labels are off');};
$('info-close').onclick=()=>$('info-panel').classList.remove('show');
function projectPins(){for(const {el,mark} of pinEls){if(!pinsOn||walking||panorama){el.hidden=true;continue;}const p=mark.point.clone().project(camera);if(p.z>1||p.z<0||Math.abs(p.x)>1.03||Math.abs(p.y)>1.03){el.hidden=true;continue;}const x=(p.x+1)*innerWidth/2,y=(1-p.y)*innerHeight/2;if(y<76||y>innerHeight-80){el.hidden=true;continue;}el.hidden=false;el.style.left=x+'px';el.style.top=y+'px';}}
const walkpad=$('walkpad'),nub=$('nub'),stick={x:0,y:0},keys=new Set();let walkYaw=0,walkPitch=-.04,walkPointer=null;
function enterWalk(on){renderNeeded=true;if(on){panorama=false;walking=true;controls.enabled=false;camera.position.set(0,1.72,26);walkYaw=0;walkPitch=-.04;camera.rotation.order='YXZ';camera.rotation.set(walkPitch,walkYaw,0);walkpad.classList.add('show');setPressed('walk',true);setPressed('panorama',false);$('info-panel').classList.remove('show');hint(mobile?'Drag to look · Use the joystick to walk':'W A S D to move · Drag to look · Arrow keys also move');}else{walking=false;walkpad.classList.remove('show');setPressed('walk',false);keys.clear();stick.x=stick.y=0;nub.style.transform='';goto(current,{silent:true});}}
$('walk').onclick=()=>enterWalk(!walking);
function updateStick(e){const r=walkpad.getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2,max=r.width*.34,len=Math.max(1,Math.hypot(dx,dy)),scale=Math.min(1,max/len);stick.x=dx/max*scale;stick.y=dy/max*scale;nub.style.transform='translate('+dx*scale+'px,'+dy*scale+'px)';}
walkpad.addEventListener('pointerdown',e=>{walkpad.setPointerCapture(e.pointerId);updateStick(e);});walkpad.addEventListener('pointermove',e=>{if(walkpad.hasPointerCapture(e.pointerId))updateStick(e);});walkpad.addEventListener('lostpointercapture',()=>{stick.x=stick.y=0;nub.style.transform='';});
window.addEventListener('keydown',e=>{if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();keys.add(e.code);if(e.code==='Escape')closeModal();if(e.code==='KeyN')setNight(!night);if(e.code==='Digit0')goto(0);});window.addEventListener('keyup',e=>keys.delete(e.code));window.addEventListener('blur',()=>keys.clear());
function moveWalker(dt){const f=(stick.y<-.12||keys.has('KeyW')||keys.has('ArrowUp')?1:0)-(stick.y>.12||keys.has('KeyS')||keys.has('ArrowDown')?1:0),s=(stick.x>.12||keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(stick.x<-.12||keys.has('KeyA')||keys.has('ArrowLeft')?1:0);if(!f&&!s)return;const speed=dt*3.3/Math.max(1,Math.hypot(f,s)),x=camera.position.x+speed*(f*Math.sin(walkYaw)+s*Math.cos(walkYaw)),z=camera.position.z+speed*(-f*Math.cos(walkYaw)+s*Math.sin(walkYaw)),blocked=(z< -24.5&&Math.abs(x)<12.5);if(x>-12.1&&x<12.1&&z>-26&&z<50&&!blocked){camera.position.x=x;camera.position.z=z;renderNeeded=true;}}
$('panorama').onclick=()=>{if(panorama){panorama=false;setPressed('panorama',false);goto(current,{silent:true});}else{walking=false;walkpad.classList.remove('show');setPressed('walk',false);camera.position.set(0,15,31);camera.rotation.order='YXZ';camera.lookAt(0,3,-5);controls.enabled=false;panorama=true;setPressed('panorama',true);$('info-panel').classList.remove('show');panoYaw=camera.rotation.y;panoPitch=camera.rotation.x;renderNeeded=true;hint('360° look-around · Drag to look in every direction');}};
canvas.addEventListener('pointerdown',e=>{if(walking||panorama){walkPointer={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);}});
canvas.addEventListener('pointermove',e=>{if(!walkPointer||walkPointer.id!==e.pointerId)return;const dx=e.clientX-walkPointer.x,dy=e.clientY-walkPointer.y;walkPointer={id:e.pointerId,x:e.clientX,y:e.clientY};if(panorama){panoYaw-=dx*.006;panoPitch=Math.max(-1.15,Math.min(1.15,panoPitch+dy*.004));camera.rotation.set(panoPitch,panoYaw,0,'YXZ');renderNeeded=true;}else if(walking){walkYaw-=dx*.0047;walkPitch=Math.max(-1.05,Math.min(1.05,walkPitch+dy*.0035));camera.rotation.set(walkPitch,walkYaw,0,'YXZ');renderNeeded=true;}});
canvas.addEventListener('lostpointercapture',()=>walkPointer=null);
function openModal(title,content){$('modal-title').textContent=title;$('modal-body').innerHTML='';$('modal-body').append(content);$('modal').classList.add('show');}
function closeModal(){$('modal').classList.remove('show');}
$('modal-close').onclick=closeModal;$('modal').addEventListener('click',e=>{if(e.target===$('modal'))closeModal();});
const gallery=document.createElement('div');gallery.id='gallery-grid';
for(let i=1;i<=6;i++){const b=document.createElement('button');b.className='photo-card';const img=document.createElement('div');img.className='photo-thumb';img.style.backgroundImage="url('./assets/plaza-gallery.webp')";img.style.backgroundPosition=((i-1)%3*50)+'% '+(Math.floor((i-1)/3)*100)+'%';const cap=document.createElement('span');cap.textContent='Reference photograph '+String(i).padStart(2,'0');b.append(img,cap);b.onclick=()=>openPhoto(i);gallery.append(b);}
function openPhoto(i){const wrap=document.createElement('div'),img=document.createElement('div');img.id='viewer-img';img.style.backgroundImage="url('./assets/plaza-gallery.webp')";img.style.backgroundPosition=((i-1)%3*50)+'% '+(Math.floor((i-1)/3)*100)+'%';const cap=document.createElement('div');cap.id='viewer-caption';cap.textContent='Reference photograph '+String(i).padStart(2,'0')+' · Original source image supplied for this reconstruction.';wrap.append(img,cap);openModal('Reference photograph '+String(i).padStart(2,'0'),wrap);}
$('gallery').onclick=()=>openModal('Original reference photographs',gallery);
$('help').onclick=()=>{const wrap=document.createElement('div');wrap.id='help-content';const cards=[['Orbit & inspect','Drag with one finger or mouse to orbit. Pinch or scroll to zoom. Right-drag or two-finger drag to pan.'],['Eight viewpoints','Use the bottom camera selector or arrows to jump between the courtyard, galleries, shopfront details and aerial overview.'],['Day & night','Switch between daylight and a warmer night setup. Shop and courtyard lamps illuminate after dark.'],['360° panorama','Enter a live panoramic view and drag to look in every direction. Tap 360° again to return.'],['Walk mode','Use WASD / arrow keys on desktop or the on-screen joystick on a phone. Drag the scene to look around at eye level.'],['Landmark pins','Turn on the pin control to see the main plaza zones. Tap a pin to read its scene note.'],['Reference photos','Open the photo gallery to inspect the six source images used to guide the reconstruction.'],['Save a view','Use the camera icon to save the current 3D canvas as a PNG image.']];for(const [title,body] of cards){const d=document.createElement('div');d.className='help-tile';const b=document.createElement('b');b.textContent=title;const p=document.createElement('p');p.textContent=body;d.append(b,p);wrap.append(d);}openModal('Explore Plaza 3D',wrap);};
$('fullscreen').onclick=async()=>{try{if(!document.fullscreenElement)await document.documentElement.requestFullscreen();else await document.exitFullscreen();}catch(e){toast('Fullscreen is not available in this browser.');}};
$('snapshot').onclick=()=>{try{renderer.render(scene,camera);const a=document.createElement('a');a.download='plaza-3d-view.png';a.href=canvas.toDataURL('image/png');a.click();toast('3D view saved as PNG');}catch(e){toast('Could not capture this view.');}};
window.addEventListener('resize',()=>{renderer.setPixelRatio(Math.min(devicePixelRatio,mobile?1.35:1.8,Math.sqrt(2600000/innerWidth/innerHeight)));renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderNeeded=true;});
controls.addEventListener('change',()=>{renderNeeded=true;});controls.addEventListener('start',()=>{cameraTransition=null;});
const params=new URLSearchParams(location.search);if(params.get('time')==='night')setNight(true);
if(params.get('view')==='panorama')$('panorama').click();else if(params.get('view')==='walk')enterWalk(true);else if(params.get('view')){const n=views.findIndex(v=>v.name.toLowerCase().replaceAll(' ','-')===params.get('view'));if(n>=0)goto(n,{silent:true});}
let lastRender=0;
function animate(now){
 requestAnimationFrame(animate);
 const dt=Math.min((now-last)/1000,.06);last=now;
 if(walking)moveWalker(dt);
 if(!walking&&!panorama&&cameraTransition){
  const t=Math.min(1,(now-cameraTransition.started)/cameraTransition.duration),ease=t*t*(3-2*t);
  camera.position.lerpVectors(cameraTransition.fromPosition,cameraTransition.toPosition,ease);
  controls.target.lerpVectors(cameraTransition.fromTarget,cameraTransition.toTarget,ease);
  camera.fov=cameraTransition.fromFov+(cameraTransition.toFov-cameraTransition.fromFov)*ease;
  camera.updateProjectionMatrix();renderNeeded=true;if(t>=1)cameraTransition=null;
 }
 if(!walking&&!panorama)controls.update();
 if(renderNeeded&&(now-lastRender>=1000/30||!lastRender)){
  renderer.render(scene,camera);renderNeeded=false;lastRender=now;
 }
 projectPins();
}
requestAnimationFrame(animate);if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});$('loader').classList.add('done');hint(mobile?'Drag to orbit · Pinch to zoom · Use the controls to explore':'Drag to orbit · Scroll to zoom · Right-drag to pan');
