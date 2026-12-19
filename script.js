(function(){
  var mode='in', log=[], KEY='gcash-log-v1', armClear=false, sel=dkey(new Date()), view=new Date();
  var $=function(id){return document.getElementById(id)};
  var peso=function(n){return '₱'+n.toLocaleString('en-PH',{minimumFractionDigits:2,maximumFractionDigits:2})};
  var pesoS=function(n){return '₱'+n.toLocaleString('en-PH',{maximumFractionDigits:2})};

  try{var raw=localStorage.getItem(KEY); if(raw){log=JSON.parse(raw)||[]}}catch(e){log=[]}
  function persist(){try{localStorage.setItem(KEY,JSON.stringify(log))}catch(e){}}

  [5,10,15,20,25,30,40,50].forEach(function(v){
    var b=document.createElement('button');b.type='button';b.textContent='₱'+v;
    b.onclick=function(){$('chg').value=v;update()};$('chips').appendChild(b);
  });

  function setMode(transactionType){
    mode=transactionType;
    $('bIn').className=transactionType==='in'?'on':'';
    $('bOut').className=transactionType==='out'?'on':'';
    $('bIn').setAttribute('aria-pressed',String(transactionType==='in'));
    $('bOut').setAttribute('aria-pressed',String(transactionType==='out'));
    update();
  }
  $('bIn').onclick=function(){setMode('in')};
  $('bOut').onclick=function(){setMode('out')};
  $('quickIn').onclick=function(){setMode('in')};
  $('quickOut').onclick=function(){setMode('out')};
  $('amt').oninput=update;$('chg').oninput=update;$('ref').oninput=update;

  function read(){
    var a=parseFloat($('amt').value), c=parseFloat($('chg').value);
    return {a:isNaN(a)?0:a,c:isNaN(c)?0:c,aSet:$('amt').value!=='',cSet:$('chg').value!=='',ref:$('ref').value.replace(/\s+/g,'')};
  }
  function valid(r){
    if(!r.aSet||r.a<=0)return {ok:false,msg:''};
    if(!r.cSet)return {ok:false,msg:''};
    if(r.c<0)return {ok:false,msg:'Charge can’t be negative.'};
    if(r.c%5!==0)return {ok:false,msg:'Charge must be divisible by 5 (₱5, ₱10, ₱15…).'};
    if(mode==='out'){
      if(!r.ref)return {ok:false,msg:'Enter the reference number for this cash out.'};
      if(!/^\d{4}$/.test(r.ref))return {ok:false,msg:'Enter the last 4 digits of the reference number.'};
      var dup=log.some(function(x){return x.t==='out'&&String(x.ref||'').slice(-4)===r.ref&&x.a===r.a&&dkey(new Date(x.at))===sel});
      if(dup)return {ok:false,msg:'Already saved on this day with the same amount and last 4 digits.'};
    }
    return {ok:true,msg:''};
  }
  function update(){
    var transaction=read();
    var validation=valid(transaction);
    var total=transaction.a+transaction.c;

    $('refBox').hidden=mode!=='out';
    $('err').textContent=validation.msg;
    $('sAmt').textContent=peso(transaction.a);
    $('sChg').textContent=peso(transaction.c);

    if(mode==='in'){
      $('hint').textContent='Send '+pesoS(transaction.a)+' to the customer’s GCash and collect '+pesoS(total)+' in cash.';
    }else{
      $('hint').textContent='Receive '+pesoS(total)+' in GCash and hand over '+pesoS(transaction.a)+' in cash.';
    }

    $('save').disabled=!validation.ok;
  }

  $('save').onclick=function(){
    var r=read();if(!valid(r).ok)return;
    var now=new Date(),sd=fromKey(sel);sd.setHours(now.getHours(),now.getMinutes(),now.getSeconds());
    log.unshift({id:Date.now(),t:mode,a:r.a,c:r.c,ref:mode==='out'?r.ref:'',note:mode==='out'?$('note').value.trim().slice(0,80):'',at:sd.toISOString()});
    persist();$('amt').value='';$('ref').value='';$('note').value='';update();render();$('amt').focus();
  };
  $('clear').onclick=function(){
    var has=log.some(function(x){return dkey(new Date(x.at))===sel});if(!has)return;
    if(!armClear){armClear=true;$('clear').textContent='Tap again to confirm';
      setTimeout(function(){armClear=false;$('clear').textContent='Clear this day'},3000);return}
    log=log.filter(function(x){return dkey(new Date(x.at))!==sel});persist();armClear=false;$('clear').textContent='Clear this day';render();
  };

  function dkey(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
  function fromKey(k){var p=k.split('-');return new Date(+p[0],+p[1]-1,+p[2])}
  function short(n){return n>=1000?(n/1000).toFixed(1).replace('.0','')+'k':String(n)}
  function renderCal(){
    var y=view.getFullYear(),m=view.getMonth(),first=new Date(y,m,1),n=new Date(y,m+1,0).getDate();
    var map={},mc=0,mn=0,mi=0,mo=0,yi2=0,yo2=0,yc2=0,todayK=dkey(new Date());
    log.forEach(function(x){var d=new Date(x.at);if(d.getFullYear()===y){if(x.t==='in')yi2+=x.a;else yo2+=x.a;yc2+=x.c}if(d.getFullYear()===y&&d.getMonth()===m){var k=dkey(d);map[k]=map[k]||{c:0,n:0};map[k].c+=x.c;map[k].n++;mc+=x.c;mn++;if(x.t==='in')mi+=x.a;else mo+=x.a}});
    $('calTitle').textContent=first.toLocaleDateString('en-PH',{month:'long',year:'numeric'});
    var g=$('grid');g.innerHTML='';
    ['S','M','T','W','T','F','S'].forEach(function(w){var e=document.createElement('div');e.className='wd';e.textContent=w;g.appendChild(e)});
    for(var i=0;i<first.getDay();i++){var bl=document.createElement('div');bl.className='d blank';g.appendChild(bl)}
    for(var day=1;day<=n;day++){(function(day){
      var k=dkey(new Date(y,m,day)),b=document.createElement('button');b.type='button';
      b.className='d'+(map[k]?' has':'')+(k===todayK?' today':'')+(k===sel?' sel':'');
      b.innerHTML=day+(map[k]?'<small>₱'+short(map[k].c)+'</small>':'');
      b.onclick=function(){sel=k;render()};g.appendChild(b);
    })(day)}
    $('tIn').textContent=pesoS(mi);$('tOut').textContent=pesoS(mo);$('tChg').textContent=pesoS(mc);
    $('mLbl').textContent=first.toLocaleDateString('en-PH',{month:'long',year:'numeric'});
    $('yLbl').textContent=String(y);
    $('yIn').textContent=pesoS(yi2);$('yOut').textContent=pesoS(yo2);$('yChg').textContent=pesoS(yc2);
    $('mStat').textContent=mn+' transaction'+(mn===1?'':'s')+' · charges '+pesoS(mc);
    var sd=fromKey(sel);
    $('save').textContent='Save to '+sd.toLocaleDateString('en-PH',{month:'short',day:'numeric'});
  }
  $('prev').onclick=function(){view=new Date(view.getFullYear(),view.getMonth()-1,1);renderCal()};
  $('next').onclick=function(){view=new Date(view.getFullYear(),view.getMonth()+1,1);renderCal()};
  $('today').onclick=function(){sel=dkey(new Date());view=new Date();render()};

  function render(){
    var tin=0,tout=0,tc=0;
    var tk=dkey(new Date()),yi=0,yo=0,yc=0;
    log.forEach(function(x){if(x.t==='in')tin+=x.a;else tout+=x.a;tc+=x.c;if(dkey(new Date(x.at))===tk){if(x.t==='in')yi+=x.a;else yo+=x.a;yc+=x.c}});
    $('dIn').textContent=pesoS(yi);$('dOut').textContent=pesoS(yo);$('dChg').textContent=pesoS(yc);
    $('tIn').textContent=pesoS(tin);$('tOut').textContent=pesoS(tout);$('tChg').textContent=pesoS(tc);
    armClear=false;$('clear').textContent='Clear this day';
    renderCal();
    var day=log.filter(function(x){return dkey(new Date(x.at))===sel});
    var di=0,dout=0,dc=0;
    day.forEach(function(x){if(x.t==='in')di+=x.a;else dout+=x.a;dc+=x.c});
    var sdt=fromKey(sel);
    $('dayTitle').textContent=sdt.toLocaleDateString('en-PH',{weekday:'short',month:'short',day:'numeric'});
    $('dayStat').textContent=day.length+' transaction'+(day.length===1?'':'s')+' · In '+pesoS(di)+' · Out '+pesoS(dout)+' · Charges '+pesoS(dc);
    var L=$('list');L.innerHTML='';
    if(!day.length){L.innerHTML='<div class="empty">Nothing saved on this day.</div>';return}
    day.forEach(function(x){
      var d=new Date(x.at),row=document.createElement('div');row.className='item';
      var when=d.toLocaleDateString('en-PH',{month:'short',day:'numeric'})+' · '+d.toLocaleTimeString('en-PH',{hour:'numeric',minute:'2-digit'});
      row.innerHTML='<div class="l"><span class="tag '+x.t+'">'+(x.t==='in'?'IN':'OUT')+'</span><b>'+pesoS(x.a)+'</b> + '+pesoS(x.c)+' charge<small>'+when+(x.ref?' · Ref '+String(x.ref).slice(-4):'')+'</small></div>';
      var b=document.createElement('button');b.className='x';b.type='button';b.setAttribute('aria-label','Delete');b.textContent='×';
      b.onclick=function(){log=log.filter(function(y){return y.id!==x.id});persist();render()};
      if(x.note){var nt=document.createElement('small');nt.textContent='Note: '+x.note;row.firstChild.appendChild(nt)}
      row.appendChild(b);L.appendChild(row);
    });
  }
  function flash(m,bad){var e=$('bkMsg');e.textContent=m;e.style.color=bad?'var(--bad)':'var(--ok)'}
  $('mk').onclick=function(){
    var t='GCASH-BACKUP-v1\n'+JSON.stringify(log),ta=$('bk');
    ta.value=t;ta.focus();ta.select();
    function done(ok){flash(ok?'Backup copied ('+log.length+' records). Paste it into Notes or send it to yourself.':'Backup is in the box. Press and hold to select all, then copy ('+log.length+' records).',false)}
    function fallback(){var ok=false;try{ok=document.execCommand('copy')}catch(e){}done(ok)}
    try{
      if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t).then(function(){done(true)},fallback)}else{fallback()}
    }catch(e){fallback()}
  };
  $('rs').onclick=function(){
    var t=$('bk').value.trim();
    if(!t){flash('Paste your backup text in the box first.',true);return}
    var i=t.indexOf('['),data;
    try{data=JSON.parse(t.slice(i<0?0:i))}catch(e){data=null}
    if(!Array.isArray(data)){flash('That doesn’t look like a valid backup.',true);return}
    var ids={},added=0;
    log.forEach(function(x){ids[x.id]=1});
    data.forEach(function(x){
      if(x&&typeof x.id==='number'&&(x.t==='in'||x.t==='out')&&typeof x.a==='number'&&typeof x.c==='number'&&typeof x.at==='string'&&!isNaN(new Date(x.at))&&!ids[x.id]){
        log.push({id:x.id,t:x.t,a:x.a,c:x.c,ref:x.t==='out'?String(x.ref||'').replace(/\D/g,'').slice(-4):'',note:x.t==='out'&&typeof x.note==='string'?x.note.slice(0,80):'',at:x.at});
        ids[x.id]=1;added++;
      }
    });
    log.sort(function(p,q){return new Date(q.at)-new Date(p.at)});
    persist();render();
    flash(added+' record'+(added===1?'':'s')+' restored, '+(data.length-added)+' skipped (already here or invalid).',false);
  };
  update();render();
})();
