const fs=require('fs');const THREE=require('/home/claude/nm/node_modules/three/build/three.cjs');const G={};
for(const f of ['model','layout'])new Function('globalThis','window','self','module',fs.readFileSync('/home/claude/p2g/src/'+f+'.js','utf8')).call(G,G,G,G,undefined);
const L=G.L2G,n=1200000,seg=new Float64Array(n*4),segL=new Uint32Array(n);let s=1;const R=()=>(s=(s*16807)%2147483647)/2147483647;
for(let i=0;i<n;i++){const x=R()*60000,y=R()*22000,l=R()*R()*3000,h=R()<.5;seg.set([x,y,h?x+l:x,h?y:y+l],i*4);segL[i]=i%6000===0?1:i%40===0?2:0}
const txt=[];for(let i=0;i<300;i++)txt.push({L:3,x:R()*60000,y:R()*22000,t:(200+50*Math.floor(R()*12))+'x300'});
const ins=[];for(let i=0;i<800;i++)ins.push({L:4,n:'SD-600',x:R()*6e4,y:R()*22e3,r:0,p:-1,lw:600,lh:600,cx:0,cy:0}); ins.forEach(r=>{r.cx=r.x;r.cy=r.y}); for(let i=0;i<18;i++)ins.push({L:4,n:'FCU-02',x:R()*6e4,y:R()*22e3,r:0,p:-1});
const flat={layers:['misc','M-DUCT-SUPPLY','A-WALL','M-DUCT-TEXT','M-DIFFUSER'],seg,segL,ins,txt,units:4};
const T=(k,f)=>{const t=Date.now(),r=f();console.log(k,Date.now()-t,'ms');return r};
const u=T('units',()=>L.detectUnits(flat));console.log(u);flat.u=u.u;flat.tagK=1;const crop=T('crop',()=>L.autoCrop(flat));const st=L.layerStats(flat,crop),roles={};flat.layers.forEach((x,i)=>roles[x]=L.guessRole(x,st[i]));console.log(roles);T('sugD',()=>L.suggestDucts(flat,crop,roles));T('sugW',()=>L.suggestWalls(flat,crop,roles));
const b=T('build',()=>L.build(THREE,flat,{crop,roles,P2G:G.P2G}));let tri=0,m=0;b.root.traverse(o=>{if(o.isMesh){m++;tri+=(o.geometry.index?o.geometry.index.count:o.geometry.attributes.position.count)/3}});console.log(JSON.stringify(b.stats),'tris',tri|0,'meshes',m);
for(const x of ['AHU-01','FAHU_2','xref$0$FCU03','VAV BOX','SD-600x600','RG 600','LSD-1200','MVCD','*U123','CHWP-1','DOOR','M_Fire Damper','FD1','CHAIR','WC-1','TREE'])process.stdout.write(x+'→'+L.blockKind(x)+'  ');
