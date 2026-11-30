const v=require('gltf-validator'),fs=require('fs');
const f=process.argv[2]||'out.glb',buf=new Uint8Array(fs.readFileSync(f));
v.validateBytes(buf).then(r=>{const i=r.issues;console.log('errors',i.numErrors,'warnings',i.numWarnings,'infos',i.numInfos,'hints',i.numHints);
i.messages.filter(m=>m.severity<=1).slice(0,15).forEach(m=>console.log(m.severity,m.code,m.pointer,m.message));
const info=r.info;console.log('animations',info.animationCount,'nodes',info.nodeCount,'meshes',info.meshCount,'materials',info.materialCount,'prims',info.totalTriangleCount);
// read JSON chunk for names
const dv=new DataView(buf.buffer),len=dv.getUint32(12,true),j=JSON.parse(Buffer.from(buf.slice(20,20+len)).toString());
console.log('animation names',j.animations.map(a=>a.name+'('+a.channels.length+' ch)').join(', '));
console.log('sample node',j.nodes.find(n=>n.extras&&n.extras.ref==='30'));});
