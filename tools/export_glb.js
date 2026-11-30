const fs=require('fs'),vm=require('vm'),path=require('path');
const path2=require('path');const ROOT=path2.join(__dirname,'..');const NM=path2.join(ROOT,'node_modules')+'/';
const ctx={console,setTimeout,clearTimeout,Blob,TextEncoder,TextDecoder,Uint8Array,ArrayBuffer,DataView,Float32Array,Uint16Array,Uint32Array,Math,JSON,Promise,
 FileReader:class{readAsArrayBuffer(b){b.arrayBuffer().then(r=>{this.result=r;this.onloadend&&this.onloadend()})}readAsDataURL(b){b.arrayBuffer().then(r=>{this.result='data:application/octet-stream;base64,'+Buffer.from(r).toString('base64');this.onloadend&&this.onloadend()})}}};
ctx.globalThis=ctx;ctx.self=ctx;ctx.window=ctx;vm.createContext(ctx);
for(const f of ['three/build/three.min.js','three/examples/js/exporters/GLTFExporter.js'])vm.runInContext(fs.readFileSync(NM+f,'utf8'),ctx);
vm.runInContext('THREE.ColorManagement.legacyMode=false',ctx);vm.runInContext(fs.readFileSync(ROOT+'/src/model.js','utf8'),ctx);
const data=JSON.parse(fs.readFileSync(process.argv[2]||ROOT+'/src/example.json','utf8'));
ctx.__data=data;
const out=vm.runInContext(`(()=>{const r=P2G.build(THREE,__data);let tris=0;r.root.traverse(o=>{if(o.isMesh){const g=o.geometry;tris+=(g.index?g.index.count:g.attributes.position.count)/3}});
return {r,tris,clips:r.clips.map(c=>[c.name,c.duration,c.tracks.length]),labels:r.labels.length,routes:P2G.lastWaterRoutes}})()`,ctx);
console.log('tris',Math.round(out.tris),'clips',JSON.stringify(out.clips),'labels',out.labels,'routes',JSON.stringify(out.routes));
ctx.__r=out.r;
vm.runInContext(`new THREE.GLTFExporter().parse(__r.root,b=>{__done(b)},e=>{__err(e)},{binary:true,animations:__r.clips})`,
 Object.assign(ctx,{__done:b=>{const o=process.argv[3]||ROOT+'/out.glb';fs.writeFileSync(o,Buffer.from(b));console.log('wrote',o,b.byteLength);},__err:e=>{console.error('ERR',e);process.exit(1)}}));
