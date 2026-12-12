"""A bounded scheduling hint. A moving region is never a cat observation."""


def motion_windows(raw, listed_duration):
    stride = 160 * 90
    if len(raw) % stride or not 3 <= len(raw) // stride <= 50:
        return []
    duration = min(int(listed_duration*1000), len(raw)//stride * 200)
    if duration < 600:
        return []
    changes = []
    for i in range(stride, len(raw), stride):
        # Ignore the overlaid clock. Suppress whole-scene changes and noise.
        current = raw[i+12*160:i+stride]
        prev = raw[i-stride+12*160:i]
        points = [j for j,(a,b) in enumerate(zip(prev,current)) if abs(a-b)>25]
        if 9 <= len(points) <= len(current)*.22:
            changes.append((i//stride*200,len(points),round(sum(p%160 for p in points)/len(points))))
    if not changes:
        return []
    length=min(1200,duration-60)
    windows=[]
    for center,_,_ in changes:
        left=max(0,min(center-length//2,duration-length-30))
        right=left+length
        hits=[(n,x) for t,n,x in changes if left<t<right]
        if len(hits)<2:continue
        # Weight persistent motion rather than one abrupt lighting change.
        score=sum(min(n,600) for n,x in hits)
        windows.append(dict(startMs=left,endMs=right,score=score,centers=[x for n,x in hits]))
    return sorted(windows,key=lambda x:(-x['score'],x['startMs']))[:1]


def best_span(parts, unit_ms):
    eligible=[]
    for part in parts:
        for row in part['windows']:
            base=round(part['delta']*1000)
            a,b=base+row['startMs'],base+row['endMs']
            if 0<=a<b<=unit_ms and 500<=b-a<=1200:
                eligible.append((row['score'],-a,b))
    if eligible:
        _,neg,end=max(eligible)
        return -neg,end
    return None


def apply_choice(plan, record, unit, iso):
    if not record or plan.get('planId')!=record.get('original'):return plan
    if (unit['sourceIndexSHA']!=record['sourceIndexSHA'] or plan['unitId']!=record['unitId']
            or plan['reason']!='initial_after_watch_trigger'):
        raise ValueError('overview_binding_changed')
    span=best_span(record['parts'],int(unit['duration']*1000))
    if not span:return plan
    return dict(plan,start=iso(unit['createTime']+span[0]),end=iso(unit['createTime']+span[1]))
