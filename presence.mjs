// Standalone copy of the two production functions. The repository parity test detects drift.
const problem = code => new Error(code);
// Only single-purpose questions qualify. Location, open-ended, compound and
// device-control requests stay with the regular scoped conversation.
export function presenceQuery(text, followup = false) {
  if (typeof text !== 'string' || text.length > 100) return null;
  let q = text.trim().replace(/[ \t，,]/gu,'').replace(/[。？?！!]+$/u,'')
    .replace(/^(?:百小万|小万|方百万)(?=帮|查|看|今天|昨天|最近|最后|现在|刚|百万|米家|摄像头)/u,'')
    .replace(/^(?:帮我|给我)?(?:查一下|看一下|查查|看看|查下|看下)/u,'');
  const date = q.match(/今天|昨天|前天/gu) ?? [];
  const lens = /(?:小米|米家)?(?:摄像头|监控|镜头|回放|画面)(?:里|中|上)?/u;
  const named = /百万|我家猫/u.test(q);
  const familiar = /^(?:今天|昨天|刚刚|现在|最近)?[她它](?:今天|昨天|刚刚|现在|最近)?(?:有没(?:有)?|又)?(?:出现|出镜|露面|入镜)(?:了|过)?(?:吗|没|没有|呢)?$/u.test(q)
    || /^(?:最后一次|最近一次|上次)(?:确认)?(?:看见|见到|看到|拍到)[她它](?:是)?(?:几点|什么时候|啥时候)/u.test(q);
  if (!named && !lens.test(q) && !followup && !familiar) return null;
  if (date.length > 1) return null;
  if (date[0]==='前天') return null;
  const day = date[0]==='昨天' ? 'yesterday' : 'today';
  const part = q.match(/上午|下午|晚上/u)?.[0];
  const window = ({上午:{start:'00:00',end:'12:00'},下午:{start:'12:00',end:'18:00'},
    晚上:{start:'18:00',end:'24:00'}})[part] ?? {};
  q = q.replace(lens,'').replace(/今天|昨天|前天/u,'').replace(/上午|下午|晚上/u,'');
  if (!named && !followup && !/她|它|猫咪|猫猫/u.test(q)) return null;
  const subject = /百万|我家猫|猫咪|猫猫|她|它/u;
  const last = /(?:最后|最近|上)一次|上次/u;
  const now = /现在|刚刚|刚才|最近|目前/u;
  if ((date.length || part) && now.test(q.replace(last,''))) return null;
  q = q.replace(subject,'').replace(last,'').replace(now,'').replace(/^(?:确认|能不能|能|可以|那)/u,'');
  if (named && /^(?:有|有没有|在|有没有在|在不在)(?:镜头|画面)?(?:里|中)?(?:吗|么|呢)?$/u.test(q)
      && lens.test(text)) q = '出现了吗';
  const seen = /^(?:有没(?:有)?|是否|有)?(?:再|又)?(?:看(?:到|见)|拍到|见到|认出|发现|出现|出镜|入镜|露面|在画面里|在镜头里)(?:过|了|到)?(?:是|在)?(?:几点(?:钟)?|什么时候|啥时候|何时|没|没有)?(?:了)?(?:吗|么|呢|呀|啊)?$/u;
  if (!seen.test(q) && !/^(?:什么时间|什么时候|几点)(?:看到|看见|拍到|出现)(?:的|了)?$/u.test(q)
      && !(named && /^(?:看看|看一下)(?:吧|呢)?$/u.test(text.trim().replace('百万','')))
      && !((named || followup) && /^(?:在哪儿?|在哪里|在哪个位置)(?:呢|呀|啊)?$/u.test(q))
      && !(followup && (date.length || part) && /^(?:那)?(?:呢|呀)?$/u.test(q))) return null;
  return {date:day,focus:'latest_observation',...window};
}

export function presenceAnswer(facts, input, text = '') {
  const latest = facts?.focusResult?.latestObservation;
  if (!latest || latest.currentState !== 'unknown') throw problem('pet_day_facts_invalid');
  const scoped = input.date !== 'today' || input.start || input.end || text.includes('今天');
  const label = stamp => stamp.slice(5,10).replace('-','月')+'日 '+stamp.slice(11,16);
  const when = ({yesterday:'昨天',day_before_yesterday:'前天'})[input.date] ?? '今天';
  const range = when + (({'00:00':'上午','12:00':'下午','18:00':'晚上'})[input.start] ?? '');
  const point = scoped && latest.sourceDate !== facts.date ? null : latest.lastConfirmed;
  const tail = facts.replay.lastObservedAt;
  if (!point) {
    if (tail) return `${range}的米家回放里，最近一段到 ${label(tail)}，还没认出百万。她在不在还说不准。`;
    if (facts.replay.availability==='not_started') return `${range}这个时段还没开始，暂时没有可查的画面。`;
    return `${scoped ? range : '这次'}没有查到可核实的米家回放，没法确认百万有没有出现，也不能据此判断摄像头开关。`;
  }
  const where = point.place ? (point.locationConfidence === 'inferred' ? '，可能在' : '，在')+point.place : '';
  const action = !point.occluded && ({walking:'走动',eating:'吃东西',playing:'玩耍'})[point.action];
  const line = `${scoped ? range : '米家回放里'}最后确认看到百万是 ${label(point.end)}${where}${action ? (where ? '' : '，她在')+action : ''}。`;
  const newer = tail && Date.parse(tail)>Date.parse(point.end) && label(tail)!==label(point.end)
    ? `回放到 ${label(tail)}，没有更晚的确认记录。` : '';
  return line+newer+(scoped ? '片段之间的情况还不清楚。' : '她现在在哪还不能确定。');
}
