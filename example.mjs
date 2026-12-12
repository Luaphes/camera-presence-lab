import {presenceAnswer,presenceQuery} from './presence.mjs';

// Synthetic inputs. A production host must bind, authenticate and validate
// evidence before projection. Never accept a caller's claim of access.
const stamp = time => '2026-04-'+time+':00+08:00';
const clip = (end,identity,publication,extra={}) => ({
  end:stamp(end),published:stamp(publication),identity,stable:true,visible:true,
  place:'沙发',action:'walking',occluded:false,locationConfidence:'observed',...extra,
});
const found=clip('06T09:15','target_confirmed','06T09:19');
const empty=clip('06T11:40','uncertain','06T11:42',{visible:false});
const past=clip('05T23:11','target_confirmed','05T23:20',{locationConfidence:'inferred',occluded:true});
export const scenarios = [
  ['后续空镜',[found,empty]],
  ['跨日回看',[past,empty]],
  ['身份不明',[{...found,identity:'uncertain'}]],
  ['迟到的报告',[{...found,published:stamp('06T12:15')}]],
  ['没有录像',[]],
];
const questionAt=stamp('06T12:00');
export function project(clips,input) {
  const day=input.date==='yesterday'?'2026-04-05':'2026-04-06';
  const begin=day+'T'+(input.start??'00:00');
  const end=day+'T'+(input.end??'24:00');
  const inScope=c=>c.end>=begin && c.end<end;
  const visible=clips.filter(c=>c.end<questionAt && c.end<=c.published && c.published<=questionAt)
    .sort((a,b)=>a.end.localeCompare(b.end));
  const samples=visible.filter(inScope);
  const fallback=input.date==='today' && !input.start && !input.end;
  const latest=visible.findLast(c=>(inScope(c) || fallback && c.end.startsWith('2026-04-05T'))
    && c.identity==='target_confirmed' && c.visible===true && c.stable===true)??null;
  const replay={lastObservedAt:samples.at(-1)?.end??null,
    availability:begin>=questionAt.slice(0,16)?'not_started':samples.length?'available':'unavailable'};
  return {date:day,replay,focusResult:{latestObservation:{lastConfirmed:latest,
    sourceDate:latest?.end.slice(0,10)??null,currentState:'unknown'}}};
}
export function demo(text,scenario=0,role='owner') {
  if (role!=='owner') return {answer:'这里没有家庭观察权限。',read:false};
  const query=presenceQuery(text);
  if (!query) return {answer:'这句话交给普通对话处理。示例没有执行任何操作。',read:false};
  const facts=project(scenarios[scenario][1],query);
  const latest=facts.focusResult.latestObservation;
  const hidePrior=text.includes('今天') && latest.sourceDate!==facts.date;
  return {answer:presenceAnswer(facts,query,text),read:true,query,
    clip:facts.replay.lastObservedAt,seen:hidePrior?null:latest.lastConfirmed?.end??null};
}
