import test from 'node:test';
import assert from 'node:assert/strict';
import {demo,project,scenarios} from './example.mjs';
import {presenceQuery} from './presence.mjs';
const prompt='百万现在在哪？';
test('later footage does not move the confirmed sighting',()=>{
  const result=demo(prompt);
  assert.match(result.answer,/09:15/);
  assert.match(result.answer,/11:40/);
  assert.match(result.answer,/还不能确定/);
  assert.ok(result.seen<result.clip);
});
test('yesterday can answer latest but cannot answer explicit today',()=>{
  assert.match(demo(prompt,1).answer,/05日 23:11，可能在沙发/);
  assert.doesNotMatch(demo('今天看到百万了吗',1).answer,/05日|走动|沙发/);
  assert.equal(demo('今天看到百万了吗',1).seen,null);
  assert.doesNotMatch(demo('百万昨天出现了吗',1).answer,/11:40/);
});
test('no sighting from a motion hint, delayed report or missing clip',()=>{
  for(const i of [2,3,4]) assert.equal(demo(prompt,i).seen,null);
  assert.ok(demo(prompt,2).clip);
  assert.equal(demo(prompt,3).clip,null);
  const [sample]=scenarios[0][1];
  for(const patch of [{stable:false},{visible:false},{identity:'different_cat'},{published:sample.end.replace('09:15','08:00')}])
    assert.equal(project([{...sample,...patch}],presenceQuery(prompt)).focusResult.latestObservation.lastConfirmed,null);
});
test('permission precedes parsing and controls never become reads',()=>{
  assert.equal(demo(prompt,-1,'group').read,false);
  assert.equal(demo('打开摄像头看看百万',-1).read,false);
  assert.equal(demo('那昨天呢').read,false);
  assert.match(demo('百万今天晚上出现了吗').answer,/还没开始/);
});
