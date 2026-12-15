const fs=require('fs'),THREE=require('/home/claude/nm/node_modules/three/build/three.cjs');
const G={};new Function('globalThis','window','self',fs.readFileSync('/home/claude/p2g/src/model.js','utf8')).call(G,G,G,G);
const P2G=G.P2G||globalThis.P2G;
const V=JSON.parse(fs.readFileSync('/home/claude/work/variants.json'));
for(const [n,p] of V){const t0=Date.now();const r=P2G.build(THREE,{parts:[Object.assign({id:'x'},p)],flows:{}});let nm=0,tri=0;r.root.traverse(o=>{if(o.isMesh){nm++;const g=o.geometry;tri+=(g.index?g.index.count:g.attributes.position.count)/3;const a=g.attributes.position.array;for(let i=0;i<a.length;i++)if(!Number.isFinite(a[i])){console.log('NaN',n,o.name);break;}}});
const bb=new THREE.Box3().setFromObject(r.root),s=bb.getSize(new THREE.Vector3());let bad=0;r.clips.forEach(c=>c.tracks.forEach(t=>{if(!t.validate())bad++}));
console.log(n.padEnd(22),'mesh',nm,'tri',Math.round(tri/1000)+'k','size',s.toArray().map(v=>v.toFixed(2)).join('×'),'clips',r.clips.map(c=>c.name+':'+c.tracks.length).join(' '),'lab',r.labels.length-1,'ports',Object.keys(r.info.x.mports||{}).join(','),r.warnings.map(w=>w.msg).join('|'),bad?'BADTRACK '+bad:'',Date.now()-t0+'ms');}
