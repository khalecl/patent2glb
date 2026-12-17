// every rod stays on its crank pin, pistons reach the top when the cylinder fires, order = published firing order
const fs=require('fs'),THREE=require('/home/claude/nm/node_modules/three/build/three.cjs');const G={};new Function('globalThis','window','self',fs.readFileSync('/home/claude/p2g/src/model.js','utf8')).call(G,G,G,G);const P2G=G.P2G;
const ORD={4:'1-3-4-2',6:'1-5-3-6-2-4',8:'1-2-7-3-4-5-6-8',12:'1-12-9-4-5-8-11-2-3-10-7-6',16:'1-2-5-6-3-4-9-10-15-16-11-12-13-14-7-8'},S={4:.12,6:.169,8:.19,12:.19,16:.19};
for(const n of [4,6,8,12,16]){const b=P2G.build(THREE,{parts:[{id:'x',type:'genset',size:[],params:{cylinders:n}}],flows:{}}),c=b.clips.find(k=>k.name==='FlueGas'),m=new THREE.AnimationMixer(b.root);m.clipAction(c).play();const ck=b.root.getObjectByName('crankshaft (turns)'),r=S[n]/2,l=S[n]*2,rod={},flash={};
b.root.traverse(o=>{let q=/^connecting rod (\d+)$/.exec(o.name);if(q&&!o.isMesh)rod[q[1]]=o;q=/^combustion, cylinder (\d+)$/.exec(o.name);if(q)flash[q[1]]=o});
const cyl=Object.keys(rod).map(Number),N=720,Y={},F={};let maxE=0;cyl.forEach(k=>{Y[k]=[];F[k]=[]});
for(let i=0;i<N;i++){m.setTime(c.duration*i/N+1e-9);b.root.updateMatrixWorld(true);for(const k of cyl){const e=ck.worldToLocal(rod[k].localToWorld(new THREE.Vector3(0,-l,0)));maxE=Math.max(maxE,Math.abs(Math.hypot(e.y,e.z)-r));Y[k].push(rod[k].position.y);if(flash[k])F[k].push(flash[k].scale.x)}}
// both top positions of every piston in the 720° cycle; the published order must fit them with rising angles
const tops={};cyl.forEach(k=>{const mx=Math.max(...Y[k]);tops[k]=[];for(let i=0;i<N;i++)if(Y[k][i]>mx-2e-4&&Y[k][i]>=Y[k][(i+N-1)%N]&&Y[k][i]>=Y[k][(i+1)%N])if(!tops[k].length||i-tops[k][tops[k].length-1]>20)tops[k].push(i)});
let last=-1,ok=true;const seq=ORD[n].split('-').map(k=>{const a=tops[k].map(v=>v>715?0:v).sort((x,y)=>x-y).find(v=>v>last);if(a===undefined)ok=false;else last=a;return k+'@'+a});
const fl=Object.keys(flash).map(k=>[+k,F[k].indexOf(Math.max(...F[k]))]).sort((a,b)=>a[1]-b[1]).map(v=>v[0]).join('-'),wantF=ORD[n].split('-').filter(k=>flash[k]).join('-');
console.log(n,'cylinders:',cyl.length,'rods, rod-to-pin error',(maxE*1000).toFixed(2),'mm; order fits:',ok,'| top positions',seq.join(' '),'| flashes',fl===wantF?'in order':'WRONG '+fl);}
