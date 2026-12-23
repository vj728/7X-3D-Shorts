import * as T from './lib/three.js'
const R=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true}), S=new T.Scene(),C=new T.PerspectiveCamera(43,9/16,.06,350)
R.setSize(720,1280);document.body.append(R.domElement);R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap
const V=(...a)=>new T.Vector3(...a),pi=Math.PI,{sin,cos}=Math,cl=x=>Math.max(0,Math.min(1,x)),ease=x=>cl(x)**2*(3-2*cl(x)),mix=(a,b,t)=>a+(b-a)*t
let seed=405,rand=()=> (seed=seed*16807%2147483647)/2147483647
const tex=async(name,x=1,y=1)=>{let a=await new T.TextureLoader().loadAsync(name+'.jpg');a.wrapS=a.wrapT=T.RepeatWrapping;a.repeat.set(x,y);a.colorSpace=T.SRGBColorSpace;a.anisotropy=4;return a}
function surface(){
const N=512, a=new Uint8Array(N*N*4)
for(let y=0;y<N;y++)for(let x=0;x<N;x++){
let u=0,v=0
for(let i=1;i<=21;i++){
let k=Math.round(3+Math.pow(i,1.42)),m=Math.round(k*Math.sin(i*23.2)),n=Math.round(k*Math.cos(i*23.2))
let w=Math.sin(2*Math.PI*(m*x+n*y)/N+5*i)*.075
u+=w*m/k;v+=w*n/k}
const j=(x+y*N)*4
a[j]=255*cl(.5+u);a[j+1]=255*cl(.5+v);a[j+2]=255;a[j+3]=255}
let m=new T.DataTexture(a,N,N);m.wrapS=m.wrapT=T.RepeatWrapping;m.generateMipmaps=true;m.minFilter=T.LinearMipmapLinearFilter;m.magFilter=T.LinearFilter;m.needsUpdate=true;return m}
const [sky,bark,wood,sand,waves]=await Promise.all([tex('sky'),tex('bark_brown_02',1,3),tex('wood_table_001'),tex('aerial_beach_01',10,10),surface()])
waves.colorSpace=T.NoColorSpace;waves.anisotropy=10;S.backgroundIntensity=.84;sky.mapping=T.EquirectangularReflectionMapping; S.background=sky;S.backgroundRotation.y=2
S.fog=new T.FogExp2(0xc0daeb,.012)
function put(p,o,x=0,y=0,z=0){p.add(o);o.position.set(x,y,z);return o}
const group=(p,...a)=>put(p,new T.Group(),...a),mat=(color,map=null,opts={})=>new T.MeshStandardMaterial({color,map,roughness:.87,...opts})
function mesh(p,g,m,...a){let o=put(p,new T.Mesh(g,m.isMaterial?m:mat(m)),...a);o.castShadow=o.receiveShadow=true;return o}
const globe=new T.SphereGeometry(1,24,16),ball=(p,m,x,y,z,a,b=a,c=a)=>{let o=mesh(p,globe,m,x,y,z);o.scale.set(a,b,c);return o},box=(p,m,x,y,z,a,b,c)=>mesh(p,new T.BoxGeometry(a,b,c),m,x,y,z)
function bar(p,m,a,b,r,r2=r,n=14){let d=V(...b).sub(V(...a)),o=mesh(p,new T.CylinderGeometry(r2,r,d.length(),n),m,...V(...a).addScaledVector(d,.5).toArray());o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return o}
function line(p,m,pts,r=.016){return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(q=>V(...q))),pts.length*4,r,7,false),m)}
const sun=put(S,new T.DirectionalLight(0xffefd6,2.74),6,10,4);S.add(sun.target);sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-16,right:16,bottom:-16,top:16,near:.1,far:56});sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.012;sun.shadow.bias=-.00018
const hemi=put(S,new T.HemisphereLight(0xdeefff,0xb6b1a1,1.73))
let island=group(S)
const shoreMat=mat(0xfff6e8,sand,{bumpMap:sand,bumpScale:.055})
shoreMat.color.multiplyScalar(1.82)
sand.repeat.set(8,5)
let coast=new T.PlaneGeometry(34,22,156,100);coast.rotateX(-pi/2)
let coastP=coast.attributes.position
function ground(x,z){return 1.12-.0058*x*x-.015*z*z+.054*sin(.95*x+.74*z)+.05*cos(z*2.1+x*.23)}
for(let i=0;i<coastP.count;i++)coastP.setY(i,ground(coastP.getX(i),coastP.getZ(i))+.028*rand())
coast.computeVertexNormals()
let beach=mesh(island,coast,shoreMat);beach.castShadow=false
const leaves=[],colors=[],stem=mat(0xbda279,bark)
stem.color.multiplyScalar(2.18)
function tri(a,b,c,col){leaves.push(...a.toArray(),...b.toArray(),...c.toArray());for(let i=0;i<3;i++)colors.push(col.r,col.g,col.b)}
function palm(x,z,h,lean){
let pts=[]
for(let i=0;i<=10;i++){let t=i*.1;pts.push([x+lean*t*(1.55-.55*t),ground(x,z)-.12+h*t,z+.24*sin(t*3)])}
let top=V(...pts[10])
for(let i=0;i<10;i++)bar(island,stem,pts[i],pts[i+1],h*(.028-i*.00135),h*(.025-i*.00135),10)
for(let k=0;k<18;k++){
let az=k*2.4+lean,dir=V(cos(az),0,sin(az)),side=V(-sin(az),0,cos(az)),len=h*(.34+rand()*.17),slope=.28+k*.06,drop=.83+rand()*.23
let center=t=>top.clone().addScaledVector(dir,len*t*(1.15-.026*k)).add(V(0,len*(slope*t-drop*t*t),0))
let color=new T.Color([0x516629,0x728736,0x394e21,0x697933,0x789140][k%5]).multiplyScalar(.7+rand()*.7)
for(let i=0;i<25;i++){let t=i/25,a=center(t),b=center(t+.041)
for(let j of [-1,1]){
let w=len*(.13+.085*rand())*Math.pow(sin(pi*t),.55)
let tip=a.clone().addScaledVector(side,j*w).addScaledVector(dir,w*.6).add(V(0,-w*(.55+rand()*.84),0))
let m=a.clone().lerp(tip,.54);m.y+=w*.19
tri(a,m,b,color);tri(m,tip,b,color);tri(a,m,tip,color);
}}
}}
for(let p of [[-10,1,4.1,-1.8],[-8,2,5.7,-1.1],[-6.6,2,3.6,1.2],[-4,1,5.1,-1.28],[-1.5,-1,3.8,-1],[1.9,1.9,5.6,1.36],[4,2,4.2,1.07],[7.5,2,5,-.7],[9,-.6,3.45,1.5]])palm(...p)
for(let i=0;i<7;i++)palm(rand()*22-11,-3-rand()*2,2.8+rand()*2,rand()*2-1)
for(let i=0;i<280;i++){
let x=rand()*22-11,z=rand()*6-3.1,h=.32+rand()*1.05,base=V(x,ground(x,z)-.07,z)
for(let j=0;j<13;j++){let a=rand()*6.28,r=rand()*.75*h,tip=base.clone().add(V(r*cos(a),h*(.4+rand()*.6),r*sin(a))),m=base.clone().lerp(tip,.6),w=V(-sin(a)*.13,.09,cos(a)*.13),col=new T.Color([0x213d1c,0x647d2a,0x375023,0x536e22][i%4])
tri(base,m.clone().add(w),tip,col);tri(base,tip,m.clone().sub(w),col)}
}
let g=new T.BufferGeometry()
g.setAttribute('position',new T.Float32BufferAttribute(leaves,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals()
mesh(island,g,mat(0xffffff,null,{side:T.DoubleSide,vertexColors:true}))
for(let i=0;i<68;i++){let x=rand()*23-11.5,z=2.55+rand()*2.45,h=(.06+rand()**3*.51);let o=mesh(island,new T.DodecahedronGeometry(h,1),mat(0xbbbaa9,bark),x,ground(x,z),z);o.scale.set(1.54,.83,1);o.rotation.y=rand()*5}
seed=405

const boat=group(S),oak=mat(0xffdea3,wood),dark=mat(0xad7542,wood),hemp=mat(0xc59d62),iron=mat(0x424748),logmat=mat(0xffefdb,bark,{bumpMap:bark,bumpScale:.055}),logs=[],ties=[]
for(let i=-4;i<=4;i++){let z=i*.308,p=group(boat,0,0,z),l=4.3+rand()*.29;logs.push(p)
bar(p,logmat,[-l/2,0,0],[l/2,0,0],.153,.16,24)
for(let j of [-1,1]){bar(p,oak,[j*l/2,0,0],[j*(l/2+.008),0,0],.144,.144,24)
for(let r of [.045,.083,.12])mesh(p,new T.TorusGeometry(r,.002,4,24),dark,j*(l/2+.009),0,0).rotation.y=pi/2}}
for(let x of [-1.64,1.55]){let p=group(boat,x);ties.push(p);bar(p,dark,[0,.21,-1.425],[0,.21,1.425],.066)
for(let i=-4;i<=4;i++)for(let j=-1;j<=1;j++){let pts=[];for(let k=0;k<=20;k++){let a=k*pi/10;pts.push([.035*j+.092*cos(a),.058+.239*sin(a),.308*i+.161*cos(a)])}line(p,hemp,pts,.017)}}
oak.color.multiplyScalar(3.4);dark.color.multiplyScalar(2.1);logmat.color.multiplyScalar(1.18)
const mast=group(boat,.61,.16,0);bar(mast,oak,[0,0,0],[0,4.24,0],.075,.049);ball(mast,dark,0,4.24,0,.074)
for(let i=0;i<7;i++)mesh(mast,new T.TorusGeometry(.087,.015,7,18),hemp,0,.02+i*.029,0).rotation.x=pi/2
const rig=group(mast,0,1.28,0);bar(rig,oak,[.11,0,0],[-2.55,0,0],.044)
const cloth=new T.PlaneGeometry(1,1,52,42), sail=mesh(rig,cloth,mat(0xfff7dd,null,{side:T.DoubleSide}))
sail.frustumCulled=false
sail.material.emissive.set(0x8d887a)
const board=group(boat,.04,0,.154);box(board,oak,0,-.57,0,.76,1.73,.089);box(board,dark,0,.29,0,.88,.1,.16)
const helm=group(boat,-2.34,0,0)
box(helm,dark,.22,.206,0,.71,.105,.16);bar(helm,iron,[0,-.48,0],[0,.6,0],.041)
let rudder=group(helm);box(rudder,oak,-.31,-.12,0,.63,1.14,.074).rotation.z=-.14;bar(rudder,dark,[0,.57,0],[1.11,.6,.28],.044)
for(let y of [-.26,.18])box(rudder,iron,-.098,y,0,.29,.059,.102)
const sheet=group(boat);line(sheet,hemp,[[-1.83,1.44,0],[-1.52,.8,.32],[-.94,.511,.485]],.019)
for(let i=0;i<5;i++)mesh(sheet,new T.TorusGeometry(.15+i*.017,.012,6,32),hemp,-.91,.18,.62).rotation.x=pi/2
const seaMat=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{clock:{value:0},normalTex:{value:waves},boat:{value:V()},speed:{value:0}},vertexShader:`
uniform float clock;varying vec3 wp;
void main(){wp=(modelMatrix*vec4(position,1.)).xyz;wp.y+=.026*sin(wp.z*4.+clock*1.7+sin(wp.x*2.))+.018*sin(wp.x*6.-clock*2.+wp.z);gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
fragmentShader:`
uniform sampler2D normalTex;uniform float clock,speed;uniform vec3 boat;varying vec3 wp;
void main(){
vec2 uv=wp.xz;float t=clock*.024;
vec3 v=cameraPosition-wp;float d=length(v);v/=d;
vec3 w=(texture2D(normalTex,uv*.071+vec2(t,t*.5)).rgb+texture2D(normalTex,uv*.158-vec2(t,t*.4)).rgb+texture2D(normalTex,uv.yx*.421+t*.65).rgb)/3.;
vec3 n=normalize(vec3((w.r-.5)*1.72,1.,(w.g-.5)*1.72));vec3 ref=reflect(-v,n);
vec2 b=uv-boat.xz+(w.rg-.5)*.56;
float f=pow(1.-clamp(dot(n,v),0.,1.),3.);float s=pow(max(dot(ref,normalize(vec3(.48,.65,-.71))),0.),130.);
float shallow=1.-smoothstep(2.,15.,uv.y+.03*uv.x*uv.x);
float fres=pow(1.-max(0.,dot(n,v)),4.);
vec3 col=mix(vec3(.018,.247,.408),vec3(.024,.583,.615),shallow)+.15*(w.g-.5);
vec3 refl=mix(vec3(.78,.831,.91),vec3(.26,.54,.81),smoothstep(.0,.6,ref.y));
col=mix(col,refl,.046+.69*fres);col+=s*1.23+pow(max(0.,w.g+.29),16.)*.75;
float grove=(1.-smoothstep(-6.,-.55,uv.y+(w.r-.5)*4.4+.02*uv.x*uv.x+max(clock-7.,0.)*4.))*(1.-smoothstep(8.,13.,abs(uv.x)));
col=mix(col,vec3(.079,.285,.256),grove*.56*(1.-smoothstep(7.,9.6,clock)));
float shadow=1.-smoothstep(.8,1.23,max(abs(b.x+.2)/2.33,abs(b.y+.14)/1.49));col*=1.-.58*shadow;
float trail=abs(abs(b.y)-1.28+min(b.x,0.)*.24);
float foam=(1.-smoothstep(.0,.49,trail))*smoothstep(-8.,-.8,b.x)*(1.-smoothstep(1.8,2.48,b.x));
col=mix(col,vec3(.91,1.,1.),foam*speed*smoothstep(.35,.64,w.x));
if(v.y<0.){col=vec3(.19,.69,.77)+.83*(w.r-.45)+pow(max(0.,w.g+.34),11.);gl_FragColor=vec4(mix(col,vec3(.071,.38,.48),smoothstep(3.,13.,d)),1.);return;}
gl_FragColor=vec4(mix(col,vec3(.63,.71,.8),smoothstep(26.,128.,d)),1.);}`})
let sea=mesh(S,new T.PlaneGeometry(380,380,220,220),seaMat);sea.rotation.x=-pi/2;sea.castShadow=false
const man=group(boat,-1.21,.31,.736)
import {GLTFLoader} from './lib/loaders/GLTFLoader.js'
const body=(await new GLTFLoader().loadAsync('sailor.glb')).scene
man.add(body);body.rotation.y=pi/2;body.position.set(.045,-.981,0)
const bones={},rest={}
body.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;o.frustumCulled=false;o.material.metalness=0
o.material.onBeforeCompile=shader=>{
shader.vertexShader='varying vec3 originalPos;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\noriginalPos=position;')
shader.fragmentShader='varying vec3 originalPos;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
vec3 dc=diffuseColor.rgb;
float cotton=(1.-smoothstep(.14,.32,abs(dc.r-dc.b)/(.04+dc.g)))*smoothstep(.815,.912,originalPos.y)*(1.-smoothstep(1.48,1.54,originalPos.y));
diffuseColor.rgb=mix(dc,vec3(.94,.98,1.)*pow(dc.g,.80)*4.25,cotton);`)
}}
if(o.isBone){bones[o.name]=o;rest[o.name]=o.quaternion.clone()}})
const Q=()=>new T.Quaternion(),world=o=>o.getWorldPosition(V()),local=o=>man.worldToLocal(world(o))
function turn(name,axis,a){
let o=bones[name],q=o.parent.getWorldQuaternion(Q()),r=man.getWorldQuaternion(Q())
o.quaternion.premultiply(q.clone().invert().multiply(Q().setFromAxisAngle(axis.applyQuaternion(r),a)).multiply(q))}
function point(name,child,to){
let o=bones[name],d=local(bones[child]).sub(local(o)).normalize(),dest=to.clone().normalize()
let axis=d.clone().cross(dest).normalize()
if(axis.length()>.1)turn(name,axis,d.angleTo(dest))}
function pose(t,row,stroke,e){
for(let name in bones)bones[name].quaternion.copy(rest[name])
man.updateWorldMatrix(true,true)
turn('Spine02',V(0,0,1),-.105+.125*row*cos(stroke)+.023*sin(3*t))
turn('Head',V(0,1,0),-.16+.23*sin(1.7*t))
turn('neck',V(0,0,1),.055*sin(t*3)+.28*e(7,9)*(1-e(10,11)))
for(let j of [-1,1]){
let k=j<0?'Left':'Right',A=k+'Arm',B=k+'ForeArm',H=k+'Hand'
point(k+'UpLeg',k+'Leg',V(.37,.169+.025*j,j*.052))
point(k+'Leg',k+'Foot',V(.335,-.117-.025*j,j*.029))
point(k+'Foot',k+'ToeBase',V(.11,.074,j*.01))
let a=local(bones[A]),c=V(.335,.134+.025*j,j*.177)
c.lerp(V(0,j>0?.014:.548,0).applyMatrix4(paddle.matrix).sub(V(j>0?.059:.037,j>0?-.043:.024,j>0?-.033:0)),row)
if(j<0)c.lerp(V(.012,.223,-.395),e(21.65,22.44))
if(j>0)c.lerp(V(.242,.186,.065),e(24,25))
let d=c.clone().sub(a),len=Math.min(.511,d.length()),perp=V(-.32,-1,j*.57)
d.normalize();perp.addScaledVector(d,-perp.dot(d)).normalize()
let mid=d.multiplyScalar(len*.5).addScaledVector(perp,Math.sqrt(.258**2-len**2*.25))
point(A,B,mid);point(B,H,c.clone().sub(local(bones[B])))
turn(H,V(0,0,1),-.18+(j>0?.23:-.31)*row)
}
}

const paddle=group(man,.42,.2,.63);bar(paddle,oak,[0,-1,0],[0,.61,0],.024);bar(paddle,dark,[-.086,.6,0],[.086,.6,0],.028);ball(paddle,oak,0,-.843,0,.111,.303,.029)
function bone(o,a,b){let d=b.clone().sub(a);o.position.lerpVectors(a,b,.5);o.scale.y=d.length();o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize())}
const arrows=group(boat),yellow=new T.MeshBasicMaterial({color:0xffdb77})
for(let x of [-1,0,1]){bar(arrows,yellow,[x,.28,1.48],[x,.28,2.38],.039);bar(arrows,yellow,[x,.28,2.38],[x,.28,2.76],.153,0)}
const yacht=group(S)
for(let j of [-1,1]){bar(yacht,0xf9f9f6,[-3,.47,j*.76],[3,.47,j*.76],.58,.46);box(yacht,0x203846,0,.54,j*1.25,5,.16,.06)}
box(yacht,0xffffff,0,.64,0,6,.76,2.52);ball(yacht,0xffffff,2.76,.66,0,1.87,.48,1.31);box(yacht,0xe8e8e4,-.26,1.19,0,4.7,.55,2.14);box(yacht,0x203746,-.46,1.61,0,3.88,.4,2.01);box(yacht,0xffffff,-.58,1.86,0,4.4,.13,2.26);bar(yacht,iron,[0,1.87,0],[-.4,2.83,0],.046);ball(yacht,0xfffefa,-.4,2.82,0,.18)
for(let j of [-1,1]){
for(let i=0;i<6;i++)ball(yacht,0x183144,-2.36+i*.84,.81,j*1.28,.125,.079,.04)
for(let i=0;i<=10;i++)bar(yacht,iron,[-2.9+i*.69,1,j*1.1],[-2.9+i*.69,1.31,j*1.1],.015)
bar(yacht,iron,[-2.9,1.31,j*1.1],[4,1.31,j*1.1],.02)
for(let i=0;i<5;i++)box(yacht,0xf1f5ff,-2.33+i*.88,1.61,j*1.011,.058,.41,.032).rotation.z=.28
}
ball(yacht,0xf9f9fa,-.6,1.93,0,1.53,.25,.88)
let spray=group(boat)
for(let i=0;i<45;i++)ball(spray,0xd4f8ff,0,0,0,.012+rand()*.017)
let bubbles=group(S)
for(let i=0;i<140;i++)ball(bubbles,new T.MeshBasicMaterial({color:0xa9faff,transparent:true,opacity:.34}),rand()*9-4.5,-rand()*5,rand()*4-2,.003+rand()*.012)

window.frame=t=>{
const e=(a,b)=>ease((t-a)/(b-a)),f=(a,b)=>cl((t-a)/(b-a)),under=(t>=15.52&&t<19.27)||(t>=23.26&&t<24.75)
let x=.17*t+Math.max(t-10,0)*.65+Math.max(t-25,0)*2,z=3.8+1.32*e(2.9,7)+6*e(11.9,16)+3*e(23,29)
let launch=1;island.position.set(-1-22*e(7.5,13),0,-12-22*e(7,13));island.visible=t<12.27;boat.position.set(x,.052+.035*sin(3*t),z);
boat.rotation.set(.032*launch*sin(t*2)+.092*e(12,13)*(1-e(14,15)),.07*sin(t*1.2)-.33*e(22,24)+.29*e(26,29),.017*launch*sin(t*2.6))
sun.position.set(x+13,19.5,z-10.84);sun.target.position.set(x,0,z);sea.position.set(x,0,z)
let u=seaMat.uniforms;u.clock.value=t;u.boat.value.copy(boat.position);u.speed.value=.32+.55*e(9,11)+.27*e(25,27)
S.background=under?new T.Color(0x12617b):sky;S.fog.color.set(under?0x14718a:0xc0daeb);S.fog.density=under?.137:.012;hemi.color.set(under?0x9bffff:0xdeefff)
bubbles.visible=under;bubbles.position.set(x,t%10*.16-.9,z)
logs.forEach((p,i)=>{let a=i>=5&&i<=7?0:1-e(.37+i*.183,1.16+i*.183);p.position.x=a* (i%2?4:-4)*(.4+randFixed(i));p.position.z=(i-4)*.308+a*(i-4)*.43;p.rotation.y=.09*a*sin(4*i)})
function randFixed(i){return .5+.5*cos(i*7)}
ties.forEach((p,i)=>{p.visible=t>2.09+i*.17;p.scale.z=.001+.999*e(2.09+i*.17,2.88+i*.18)})
man.visible=true;mast.scale.y=.001+.999*e(7.32,8.73);rig.visible=t>8.68
let lift=e(8.72,10.41),spread=e(8.67,9.29)
rig.rotation.y=-.49-.13*sin(t*2.3)*(1-e(24,26))+.36*e(24.5,26.7);rig.scale.x=.003+.997*spread
let pos=cloth.attributes.position
for(let j=0;j<=42;j++)for(let i=0;i<=52;i++){let a=i/52,b=j/42,h=lift*(1-b),billow=sin(a*pi)*b;pos.setXYZ(j*53+i,-.067-a*(.08+2.31*b),.04+2.82*h+.028*sin(32*a+4*t)*b,.03+billow*(.54+.063*sin(4*t+5*b))+.016*sin(49*a+3*b+3*t)*b)}
pos.needsUpdate=true;cloth.computeVertexNormals()
board.children[0].material.emissive.set(under?0x75421e:0x100700);board.visible=t>=14.51;board.position.y=1.54*(1-e(14.51,17.32));helm.visible=t>=20.78;helm.position.y=1.58*(1-e(20.78,22.41));rudder.rotation.y=.72*sin((t-22.15)*3.4)*e(22,22.46)
sheet.visible=t>=24.8;sheet.rotation.y=rig.rotation.y;sheet.position.set(.61*(1-cos(rig.rotation.y)),0,.61*sin(rig.rotation.y));sheet.scale.y=.001+.999*e(24.83,25.73)
arrows.visible=t>=12.36&&t<14.33;arrows.position.z=.33*sin(t*7)
let row=e(3.98,4.52)*(1-e(6.57,7.24)),stroke=t*5.6

paddle.visible=row>.01;paddle.scale.setScalar(.004+.996*row);paddle.rotation.set(-.71,0,.49*cos(stroke));paddle.position.set(.378+.094*cos(stroke),.245+.08*sin(stroke),.387)
spray.visible=row>.2
spray.children.forEach((o,i)=>{let a=(t*2+i*.023)%1;o.position.set(-.9+.38*cos(5.6*t-2.8*a)-a*.26,.55*a*(1-a)+.026,1.56+.23*a+.17*sin(i*33));o.scale.setScalar(.008*(1-a)*row)})
paddle.updateMatrix();pose(t,row,stroke,e)
yacht.visible=t>26.56;yacht.position.set(x-14+f(26.56,29.55)*25,0,z-6)
let cam=(a,b,d,h=0,k=0,l=0)=>{C.position.set(x+a,b,z+d);C.lookAt(x+h,k,z+l)}
if(t<3.94)cam(5.1-t*.97,4.25-.61*t,12.9-.31*t,0,.57)
else if(t<7.32)cam(1.7-(t-4)*.87,1.48,5.88+(t-4)*.8,-.82,.535,.43)
else if(t<12.27)cam(4.6-(t-7.32)*1.86,2.21+.36*(t-7.32),11.36,0,1.92)
else if(t<14.45)cam(-2.77,13.23,5.4,0,1,1.12)
else if(t<15.52)cam(1.29,2.11-(t-14.45)*1.65,5.8,0,.79)
else if(under&&t<19.27)cam(1.96-(t-15.52)*.94,-1.86+.09*(t-15.52),4.5+.32*(t-15.52),0,-.59)
else if(t<20.75)cam(-10.25,4.47,4.95-(t-19.27)*1.8,0,1.54)
else if(under)cam(-4.67,-1.13,2.77+(t-23.26)*.5,-2.47,-.31);else if(t<24.75)cam(-5.74+.66*(t-20.75),1.21+.39*cos(t*2),2.88+.57*(t-20.75),-1.91,.31)
else if(t<26.64)cam(-4.7,2.2,5.6,-.76,1.11)
else cam(-2.55+(t-26.64)*1.62,2.41+(t-26.64)*.54,10.92+(t-26.64)*.71,0,1.89)
R.render(S,C);return R.domElement.toDataURL('image/jpeg',.954).split(',')[1]}
window.ready=true





