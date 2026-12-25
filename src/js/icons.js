import { set_icoOf } from './partners.js';
import { TI } from './herd-features.js';

/* ================= أيقونات التطبيق =================
   كل أيقونة مرسومة بنفس الخط. الرموز اللي في النصوص (💉 🧾 …) مفاتيح تتحول لأيقونة وقت الرسم */
const P={
 paste:'<rect x="8" y="3" width="8" height="4" rx="1.2"/><path d="M16 5h2a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h2M8 12h8M8 16h5"/>',
 dots:'<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>',
 camera:'<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
 image:'<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><circle cx="9" cy="10" r="1.6"/><path d="m4 17 5-4 4 3 3-2.5 4.5 3.5"/>',
 pill:'<rect x="2.5" y="8" width="19" height="8" rx="4" transform="rotate(-45 12 12)"/><path d="m9.2 9.2 5.6 5.6"/>',
 pin:'<path d="M9 3h6l-1 6 3 3.5H7L10 9zM12 12.5V21"/>',
 cart:'<path d="M3 4h2.5l2.3 11h10l2-8H6.3"/><circle cx="9" cy="19" r="1.4"/><circle cx="17" cy="19" r="1.4"/>',
 doc:'<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>',
 wheat:'<path d="M12 21V9M12 9c-2.2-1.4-2.2-4 0-6 2.2 2 2.2 4.6 0 6zM12 14c-3 .2-4.8-1.4-5-4 2.8 0 4.8 1.4 5 4zM12 14c3 .2 4.8-1.4 5-4-2.8 0-4.8 1.4-5 4zM12 19c-3 .2-4.8-1.4-5-4 2.8 0 4.8 1.4 5 4zM12 19c3 .2 4.8-1.4 5-4-2.8 0-4.8 1.4-5 4z"/>',
 users:'<circle cx="9" cy="8.5" r="3.3"/><path d="M3 19.5a6 6 0 0 1 12 0M15.5 5.6a3.3 3.3 0 0 1 0 5.8M17.5 14.5a6 6 0 0 1 3.5 5"/>',
 tools:'<rect x="3" y="8" width="18" height="12" rx="2.5"/><path d="M9 8V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V8M3 13.5h18M12 12v3"/>',
 tag:'<path d="M3.5 11.5v-7a1 1 0 0 1 1-1h7l9 9-8 8z"/><circle cx="8" cy="8" r="1.3"/>',
 down:'<path d="M12 3.5v11.5M7 10.5l5 5 5-5M4.5 20.5h15"/>',
 up:'<path d="M12 15.5V4M7 8.5l5-5 5 5M4.5 20.5h15"/>',
 save:'<path d="M5 4h11l3.5 3.5V20H5zM8.5 4v5h6V4M8.5 20v-6h7v6"/>',
 door:'<path d="M14 4H5.5v16H14M10.5 12h10M17 8.5l3.5 3.5-3.5 3.5"/>',
 palette:'<path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.6 0 2-1 1.5-2.2-.6-1.5.3-2.8 2-2.8h2c1.8 0 3-1.2 3-3.2C20.5 7 16.7 3.5 12 3.5z"/><path d="M8 11h.01M11 7.5h.01M15.5 8.5h.01"/>',
 swap:'<path d="M4 8h14M14.5 4.5 18 8l-3.5 3.5M20 16H6M9.5 12.5 6 16l3.5 3.5"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 mail:'<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="m4 7.5 8 6 8-6"/>',
 warn:'<path d="M12 4 2.8 19.5h18.4zM12 10v4.5M12 17h.01"/>',
 bell:'<path d="M6 10a6 6 0 0 1 12 0c0 5 2 6.5 2 6.5H4S6 15 6 10M10 20a2.2 2.2 0 0 0 4 0"/>',
 sliders:'<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
 dot:'<circle cx="12" cy="12" r="4"/>',
 search:'<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
};
const E={'💉':'syringe','💊':'pill','🧪':'drop','🩺':'steth','🤒':'clip','📋':'clip','📌':'pin','📍':'pin','🐑':'sheep','🐏':'sheep','🐣':'sheep','🤰':'heart','💰':'coin','💸':'coin','🔔':'bell','🎛':'sliders','🍼':'bottle','⚖':'scale','🛒':'cart','🧾':'doc','📄':'doc','📝':'doc','📒':'book','🌾':'wheat','🌽':'wheat','🌱':'wheat','👷':'users','👥':'users','🤝':'users','🛠':'tools','🧰':'tools','🏷':'tag','📊':'chart','📥':'down','⬇':'down','📂':'down','📤':'up','⬆':'up','💾':'save','🏪':'barn','🏠':'barn','🏚':'barn','⏰':'bell','📅':'cal','🚪':'door','🎨':'palette','🔁':'swap','➕':'plus','✉':'mail','⚠':'warn','✏':'edit','🗑':'trash','🥀':'broken','💔':'broken','👯':'twins','⭕':'minus','🚫':'slash','⚥':'rings','⚙':'sliders','🔹':'dot','🔎':'search','🔍':'search','⚡':'sliders','🔪':'knife','💞':'rings','💚':'heart','➖':'minus','🟡':'dot'};
const RX=new RegExp('^\\s*('+Object.keys(E).join('|')+')\\uFE0F?\\s*');
export const svgOf=(k,s=22)=>'<svg viewBox="0 0 24 24" width="'+s+'" height="'+s+'" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(P[k]||TI[k]||TI.sheep)+'</svg>';
// نص يبدأ برمز معروف يرجع [أيقونة، باقي النص]
function split(t){const m=RX.exec(t);if(!m)return null;const i=document.createElement('span');i.className='mi';i.innerHTML=svgOf(E[m[1]]);const r=t.slice(m[0].length);if(!r){i.classList.add('solo');return [i]}return [i,document.createTextNode(r)]}
// للقوالب المكتوبة HTML
export function iconize(root){const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),L=[];while(w.nextNode())if(RX.test(w.currentNode.data)&&!w.currentNode.parentNode.closest('.emo,textarea,option,style'))L.push(w.currentNode);L.forEach(n=>n.replaceWith(...split(n.data)));return root}
export function init_icons(){set_icoOf(split)}
