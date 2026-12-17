// checks the counts and speeds that must follow the parameters (run: node electrical2_check.js <path to three.cjs>)
const fs=require('fs'),path=require('path'),THREE=require(process.argv[2]||'three');const G={};new Function('globalThis','window','self',fs.readFileSync(path.join(__dirname,'../../../src/model.js'),'utf8')).call(G,G,G,G);const P2G=G.P2G||globalThis.P2G;
const b=(type,params)=>{const r=P2G.build(THREE,{parts:[{id:'x',type,size:[],params}],flows:{}});const n=[];r.root.traverse(o=>n.push(o.name||''));return{n,l:r.labels.map(x=>x.text).join('\n')}};let bad=0;const ok=(c,m)=>{if(!c)bad++;console.log(c?'ok  ':'BAD ',m)};
for(const p of[4,6,8]){const r=b('synchronous_generator',{poles:p});ok(r.n.filter(x=>/^pole \d+ \(/.test(x)).length===p&&r.l.includes(120*60/p+' rpm'),`generator ${p} poles → ${7200/p} rpm`)}
for(const p of[1,2,3,4]){const r=b('mccb',{poles:p});ok(r.n.filter(x=>/^pole /.test(x)).length===p,`mccb ${p} poles`)}
for(const p of[3,4]){const r=b('acb',{poles:p});ok(r.n.filter(x=>/^pole [NL]/.test(x)).length===p,`acb ${p} poles`)}
for(const k of['live_tank','dead_tank'])for(const p of[1,3]){const r=b('sf6_breaker',{kind:k,poles:p});ok(r.n.filter(x=>k==='live_tank'?/^breaker pole/.test(x):/^bushing (line|load)/.test(x)).length===(k==='live_tank'?p:2*p),`${k} ${p} pole(s)`)}
{const r=b('wind_turbine',{});ok(/88 poles/.test(r.n.join())&&r.n.filter(x=>/^blade \d mounting/.test(x)).length===3,'wind turbine 3 blades, 88 poles')}
{const r=b('surge_protector',{});ok(/12 modules = 210 mm/.test(r.l),'surge protector 12 modules = 210 mm')}
process.exit(bad?1:0);
