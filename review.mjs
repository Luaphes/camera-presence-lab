// Synthetic points sampled from a single 1.2 second clip. The browser only
// draws these coordinates. No detector, camera or messaging API is involved.
function lane(xs, changes={}) {
  return xs.map((x,i)=>({
    frame:'sample-'+i, source:'clip-A', ms:i*600, stable:true, visible:true, occluded:false,
    identity:'confirmed', action:'walk', box:[x-.09,.47,x+.09,.79], ...changes[i],
  }));
}
export const exercises=[
  {name:'向右走', frames:lane([.22,.44,.68])},
  {name:'走到一半被挡住', frames:lane([.19,.47,.76],{1:{occluded:true}}),barrier:true},
  {name:'只认出猫', frames:lane([.75,.54,.38],{0:{identity:'uncertain'},1:{identity:'uncertain'},2:{identity:'uncertain'}})},
  {name:'中途折返', frames:lane([.34,.64,.45])},
  {name:'只有移动提示', frames:lane([.24,.45,.62],{0:{visible:false},1:{visible:false},2:{visible:false}})},
  {name:'椅面误判',frames:lane([.48,.5,.51]).map(s=>({...s,action:'rest'})),chair:true,
    prediction:'示例模型判断 · 猫坐在椅子上'},
];

function validBox(box) {
  return Array.isArray(box) && box.length===4 && box.every(v=>Number.isFinite(v)&&v>=0&&v<=1)
    && box[0]<box[2] && box[1]<box[3];
}

// In a real deployment check the signed-in user, scope, source, report version
// and publication clock before calling this pure function.
export function assess(frames, singleCat=false) {
  const unknown=reason=>({identity:'unknown',direction:null,needsReview:true,reason});
  if (!Array.isArray(frames)||frames.length!==3||!frames.every(s=>s&&s.frame&&s.source&&Number.isSafeInteger(s.ms)&&s.ms>=0))
    return unknown('需要同一片段的三张独立画面。');
  if (new Set(frames.map(s=>s.frame)).size!==3||new Set(frames.map(s=>s.source)).size!==1
      ||frames[0].ms>=frames[1].ms||frames[1].ms>=frames[2].ms||frames[2].ms-frames[0].ms>5000)
    return unknown('画面重复、来源不同或时间不连续。');
  if (!frames.every(s=>s.stable===true))return unknown('视角在变化，移动方向不可靠。');
  const cats=frames.filter(s=>s.visible===true && validBox(s.box));
  if (!cats.length)return unknown('只收到移动提示，无法确认猫是否出现。');
  if (cats.some(s=>!['confirmed','uncertain'].includes(s.identity)))return unknown('出现不同身份的线索。');
  if (!cats.every(s=>s.identity==='confirmed')) {
    if (singleCat===true && (cats.length>=2 || cats[0].occluded===false))
      return {identity:'probable',direction:null,needsReview:true,reason:'只认出了猫。结合单猫前提，大概率是百万。'};
    return unknown('画面里有猫，还不能确认是哪一只。');
  }
  const result=direction=>({identity:'confirmed',direction,needsReview:!direction,
    reason:direction?'三帧连续移动，画面之外的去向未知。':'有遮挡或位移不连贯，无法给出单一方向。'});
  if (cats.length!==3||!cats.every(s=>s.occluded===false&&s.action==='walk'))return result(null);
  const [[x,y],[u,v],[w,z]]=cats.map(({box:b})=>[(b[0]+b[2])/2,b[3]]);
  if (Math.max(Math.abs(u-x),Math.abs(w-u),Math.abs(v-y),Math.abs(z-v))>.35)return result(null);
  if (Math.min(u-x,w-u)>=.015 && w-x>=.04)return result('right');
  if (Math.max(u-x,w-u)<=-.015 && x-w>=.04)return result('left');
  return result(null);
}

// The correction never becomes evidence or a command.
export function judgment(choice, answer='') {
  if(!['right','wrong','unsure'].includes(choice)||typeof answer!=='string')return null;
  const text=answer.trim();
  if (choice==='wrong' && (!text || text.length>120 || /[\r\n]/u.test(text)))return null;
  return {choice, answer:choice==='wrong'?text:''};
}
