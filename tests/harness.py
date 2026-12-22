import json,os
from playwright.sync_api import sync_playwright
APP=os.environ.get('APP_URL','http://127.0.0.1:4173/index.html')
MOCK='''(()=>{const store={};const subs={};window.__store=store;
const mk=(path)=>({
 onSnapshot(f,e){store[path]=store[path]||{};const go=()=>f({docs:Object.entries(store[path]).map(([id,d])=>({id,data:()=>JSON.parse(JSON.stringify(d))})),empty:false});(subs[path]=subs[path]||[]).push(go);setTimeout(go,5);return()=>{}},
 doc:id=>({collection:n=>mk(path+'/'+id+'/'+n),
   set:async(d,o)=>{store[path]=store[path]||{};const old=store[path][id]||{};d=Object.fromEntries(Object.entries(d).map(([k,v])=>[k,v&&v.__inc!==undefined?(+old[k]||0)+v.__inc:v]));store[path][id]=(o&&o.merge)?Object.assign({},old,d):d;(subs[path]||[]).forEach(s=>s())},
   update:async()=>{},delete:async()=>{delete store[path][id];(subs[path]||[]).forEach(s=>s())},
   onSnapshot(f){setTimeout(()=>f({exists:false,data:()=>({})}),5);return()=>{}},get:async()=>{const d=(store[path]||{})[id];return{exists:!!d,data:()=>d}}}),
 limit:()=>({get:async()=>({empty:true})}),where:()=>mk(path)});
const fsx={enablePersistence:()=>Promise.resolve(),collection:n=>mk(n),batch:()=>{const ops=[];return{set(r,d,o){ops.push(['s',r,d,o])},delete(r){ops.push(['d',r])},commit:async()=>{for(const [k,r,d,o] of ops){if(k==='d')await r.delete();else await r.set(d,o)}}}}};
const fire=()=>fsx;fire.FieldValue={delete:()=>'__del',serverTimestamp:()=>1,increment:n=>({__inc:n})};fire.FieldPath={documentId:()=>'id'};
window.firebase={initializeApp(){},auth:()=>({onAuthStateChanged(){},signOut(){},currentUser:{uid:'u1',getIdToken:async()=>'t'}}),firestore:fire};
})();'''
def page(p,errs):
    pg=p.chromium.launch().new_page(viewport={'width':393,'height':852},device_scale_factor=2)
    pg.on('pageerror',lambda e:errs.append('PE '+str(e)));pg.on('dialog',lambda d:(errs.append('DLG '+d.message),d.dismiss()))
    pg.route('**/*gstatic.com/**',lambda r:r.fulfill(body='',content_type='text/javascript'))
    pg.route('**/*cdnjs*/**',lambda r:r.fulfill(body='',content_type='text/javascript'))
    pg.route('**/fonts.googleapis.com/**',lambda r:r.fulfill(body='',content_type='text/css'))
    pg.route('**/generativelanguage.googleapis.com/**',lambda r:r.fulfill(status=200,content_type='application/json',headers={'access-control-allow-origin':'*'},body=json.dumps({'candidates':[{'content':{'parts':[{'text':'دفعت ناصر 450 علف'}]}}]})))
    pg.add_init_script('');pg.add_init_script(MOCK);pg.goto(APP);pg.wait_for_timeout(800)
    pg.evaluate("""()=>{FID='f1';setFarm({id:'f1',name:'مراح',members:{p1:{name:'ناصر',order:1,share:50},p2:{name:'عبدالعزيز',order:2,share:50}}});startData();document.getElementById('boot')&&(document.getElementById('boot').style.display='none');document.getElementById('login')&&document.getElementById('login').classList.remove('on')}""")
    pg.wait_for_timeout(300);return pg

def store(pg,col):
    return pg.evaluate("(c)=>Object.entries(window.__store['farms/f1/'+c]||{}).map(([id,d])=>({id,...d}))",col)
def seed(pg,ops):
    pg.evaluate("(o)=>commit(o)",ops);pg.wait_for_timeout(300)
