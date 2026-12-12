import test from 'node:test';
import assert from 'node:assert/strict';
import {exercises,assess,judgment} from './review.mjs';

test('direction needs consistent displacement within the same clip',()=>{
  const {frames}=exercises[0];
  assert.equal(assess(frames).direction,'right');
  const left=frames.map((s,i)=>({...s,box:frames[2-i].box}));
  assert.equal(assess(left).direction,'left');
  for(const i of [1,3,4])assert.equal(assess(exercises[i].frames).direction,null);
  for(const change of [{frame:frames[0].frame},{ms:0},{source:'other'},{box:[.95,.1,.99,.4]},
    {stable:false},{box:[.9,.1,.2,.8]},{action:'sleep'},{occluded:true}])
    assert.equal(assess([frames[0],{...frames[1],...change},frames[2]]).direction,null);
});

test('single-cat context cannot manufacture a sighting, a direction or certainty',()=>{
  const {frames}=exercises[2];
  assert.equal(assess(frames).identity,'unknown');
  assert.equal(assess(frames,true).identity,'probable');
  assert.equal(assess(frames,true).direction,null);
  assert.equal(assess(exercises[4].frames,true).identity,'unknown');
  assert.equal(assess(frames.map(s=>({...s,identity:'other'})),true).identity,'unknown');
  const blocked=frames.map((s,i)=>({...s,visible:i===0,occluded:true}));
  assert.equal(assess(blocked,true).identity,'unknown');
});

test('a judgment can be revised without editing the original',()=>{
  const sample=structuredClone(exercises[1].frames);
  const before=assess(sample);
  for(const bad of ['','  ','x'.repeat(121),'a\nb'])assert.equal(judgment('wrong',bad),null);
  assert.equal(judgment('execute'),null);
  assert.deepEqual(judgment('wrong','  看不清方向 '),{choice:'wrong',answer:'看不清方向'});
  assert.deepEqual(judgment('right','ignored'),{choice:'right',answer:''});
  assert.deepEqual(before,assess(sample));
});
