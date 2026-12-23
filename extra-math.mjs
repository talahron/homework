// New topics keep the existing integer-answer contract. The expressions
// printed below are constructed alongside their answers, not parsed or eval'd.
export function orderExercise(pick, level) {
  if (level === 'easy') {
    const a=pick(2,12), b=pick(2,7), c=pick(2,5);
    switch(pick(0,3)) {
      case 0: return [a+' + '+b+' × '+c,a+b*c];
      case 1: return ['('+a+' + '+b+') × '+c,(a+b)*c];
      case 2: return [b+' × '+c+' + '+a,b*c+a];
      default: return [b*c+' ÷ '+c+' + '+a,b+a];
    }
  }
  if (level === 'medium') {
    const a=pick(12,45), b=pick(2,11), c=pick(2,12), d=pick(1,20);
    switch(pick(0,4)) {
      case 0: return ['('+a+' − '+b+') × '+c+' + '+d,(a-b)*c+d];
      case 1: {const sub=Math.min(d,a+b*c-1);return [a+' + '+b+' × '+c+' − '+sub,a+b*c-sub];}
      case 2: return [a*c+' ÷ '+c+' + '+b+' × '+d,a+b*d];
      case 3: return ['('+a*c+' + '+b*c+') ÷ '+c,a+b];
      default: return [a+' × '+b+' − '+c+' + '+d,a*b-c+d];
    }
  }
  const a=pick(15,80),b=pick(3,12),c=pick(3,15),d=pick(2,15),e=pick(1,20);
  switch(pick(0,5)) {
    case 0: return ['('+a*b+' ÷ '+b+' + '+c+') × '+d+' − '+e,(a+c)*d-e];
    case 1: return [a+' × '+b+' + '+c+' × '+d+' − '+e,a*b+c*d-e];
    case 2: return ['('+a+' + '+b+') × ('+c+' + '+d+')',(a+b)*(c+d)];
    case 3: return ['('+a*b+' − '+b*c+') ÷ '+b+' + '+d,a-c+d];
    case 4: {const times=Math.min(e,Math.floor((a*(b+c)-1)/d));return [a+' × ('+b+' + '+c+') − '+d+' × '+times,a*(b+c)-d*times];}
    default: return [a*b*c+' ÷ '+b+' ÷ '+c+' + '+d,a+d];
  }
}

export function fractionExercise(pick, level) {
  const denominators = level === 'easy' ? [2,4] : level === 'medium' ? [2,3,4,5,6,8,10] : [3,4,5,6,7,8,9,10,11,12];
  const d=denominators[pick(0,denominators.length-1)];
  const n=level==='easy' ? 1 : pick(level==='hard'?2:1,d-1);
  const part=level==='easy'?pick(1,12):level==='medium'?pick(3,25):pick(10,80);
  return [n+'/'+d+' × '+d*part,n*part];
}

// Use a single blank, leaving enough visible terms to recognise the rule.
export function sequenceExercise(pick,level) {
  const values=[];
  let blank;
  if(level==='easy'){
    const step=pick(1,5),start=pick(1,20),sign=pick(0,1)?1:-1;
    for(let i=0;i<5;i++) values.push(start+step*(sign===1?i:4-i));
    blank=4;
  }else if(level==='medium'){
    const kind=pick(0,2),start=pick(2,25),step=pick(3,25);
    for(let i=0;i<6;i++)values.push(kind===0?start+step*i:kind===1?start+step*(5-i):start*2**i);
    blank=pick(0,1)?5:pick(1,4);
  }else{
    const kind=pick(0,2),start=pick(2,45),step=pick(2,12),other=step+pick(2,9),increment=pick(1,4);
    values.push(start);
    for(let i=0;i<6;i++) values.push(kind===0?values[i]+step+i*increment:kind===1?values[i]+(i%2?other:step):values[i]*(i%2?3:2));
    blank=pick(0,1)?6:pick(2,4);
  }
  const answer=values[blank];
  return [values.map((n,i)=>i===blank?'□':n).join(', '),answer];
}
