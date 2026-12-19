import fs from 'node:fs';
import * as espree from 'espree';
import * as scope from 'eslint-scope';
const dir='src/js/';const files=fs.readdirSync(dir).filter(f=>f.endsWith('.js')&&f!=='main.js');
const exp={};const asts={};
for(const f of files){const src=fs.readFileSync(dir+f,'utf8');const ast=espree.parse(src,{ecmaVersion:2022,sourceType:'module',range:true});asts[f]=ast;
  for(const st of ast.body){if(st.type==='ExportNamedDeclaration'&&st.declaration){const d=st.declaration;if(d.type==='FunctionDeclaration')exp[d.id.name]=f;else for(const x of d.declarations){const w=n=>{if(n.type==='Identifier')exp[n.name]=f;else if(n.type==='ObjectPattern')n.properties.forEach(p=>w(p.value||p.argument));else if(n.type==='ArrayPattern')n.elements.forEach(e=>e&&w(e))};w(x.id)}}}}
// eval-time uses: top-level declarations' initializers (not inside functions) referencing imported names
const out={};
for(const f of files){const ast=asts[f];const imps=new Map();for(const st of ast.body)if(st.type==='ImportDeclaration')st.specifiers.forEach(s=>imps.set(s.local.name,st.source.value));
  const hits=new Set();
  const visit=(n,top)=>{if(!n||typeof n.type!=='string')return;if(/Function/.test(n.type)&&n.type!=='FunctionDeclaration'||n.type==='FunctionDeclaration')return; // لا ندخل الدوال
    if(n.type==='Identifier'&&imps.has(n.name))hits.add(n.name+'<-'+imps.get(n.name));
    for(const k in n){if(k==='range'||k==='loc')continue;const v=n[k];if(Array.isArray(v))v.forEach(x=>visit(x,top));else if(v&&typeof v.type==='string')visit(v,top)}};
  for(const st of ast.body){if(st.type==='ImportDeclaration'||st.type==='FunctionDeclaration')continue;
    if(st.type==='ExportNamedDeclaration'&&st.declaration?.type==='FunctionDeclaration')continue;
    // الأثر داخل __fx.push(()=>...) يتأجل، فنتجاهله
    if(st.type==='ExpressionStatement'&&st.expression.callee?.object?.name==='__fx')continue;
    visit(st);}
  if(hits.size)out[f]=[...hits];}
// وقت التحميل: أي تعريف يستخدم شي من وحدة ثانية لازم تكون تلك الوحدة من الوحدات الأساسية (بدون استيراد)
const base = new Set(['partners.js']);
let bad = 0;
for (const [f, hits] of Object.entries(out)) for (const h of hits) {
  const from = h.split('<-./')[1];
  if (!base.has(from)) { console.error('استخدام وقت التحميل من وحدة غير أساسية:', f, h); bad++; }
}
for (const b of base) { const imps = asts[b].body.filter(n => n.type === 'ImportDeclaration'); if (imps.length) { console.error(b, 'لازم ما تستورد شي (تُقيَّم أول وحدة):', imps.map(i => i.source.value)); bad++; } }
if (bad) process.exit(1);
console.log('ترتيب التقييم سليم');
