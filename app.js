/* ===================== 陈怡的工作台 · app.js ===================== */
'use strict';

const KEY = 'chenyi_workbench_v1';

const DEFAULT_STATE = {
  vocab: [],            // {id,en,zh,example,tag,mastery(0未学1学习2掌握),added}
  englishLog: {},       // {'2026-08-13': count}
  englishRes: [],       // {id,title,url,note,cat}
  fitness: { checkins: {} }, // {checkins:{'2026-08-13':note}}
  fitnessRes: [],       // {id,title,url,note}
  projects: [],         // {id,name,type,progress,note}
  createIdeas: [],      // {id,title,platform,note,tag}
  drafts: [],           // {id,title,content,platform,status}
  createData: [],       // {id,platform,date,followers,likes}
  moneyTracks: [],      // {id,name,stage(0-3),note}
  moneyIdeas: [],       // {id,title,note}
  income: [],           // {id,date,source,amount,note}
  moneyTools: [],       // {id,title,url,cat}
  moneyData: [],        // {id,platform,date,followers,revenue}
};

let S = load();

function load(){
  try{
    const raw = localStorage.getItem(KEY);
    if(raw){ return Object.assign({}, DEFAULT_STATE, JSON.parse(raw)); }
  }catch(e){}
  // 首次使用：种入有用的参考内容
  const d = JSON.parse(JSON.stringify(DEFAULT_STATE));
  d.moneyTracks.push({id:uid(), name:'AI漫剧', stage:1, note:'用 AI 出图+视频+配音做竖屏短剧，抖音/小红书分发；变现=平台分成→商单→卖模板/教学'});
  d.moneyTools.push(
    {id:uid(),title:'即梦 / Stable Diffusion',url:'https://jimeng.jianying.com',cat:'出图'},
    {id:uid(),title:'可灵 AI / Runway',url:'https://klingai.com',cat:'视频'},
    {id:uid(),title:'剪映 AI 配音',url:'https://lv.ulikecam.com',cat:'配音'},
    {id:uid(),title:'剪映',url:'https://lv.ulikecam.com',cat:'剪辑'},
    {id:uid(),title:'抖音 / 小红书创作者中心',url:'https://creator.douyin.com',cat:'发布'}
  );
  return d;
}
function save(){ localStorage.setItem(KEY, JSON.stringify(S)); }
function uid(){ return Date.now().toString(36)+Math.random().toString(36).slice(2,7); }
function today(){ const d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function objKeysSet(o){ return new Set(Object.keys(o||{}).filter(k=>o[k])); }

function calcStreak(set){
  let n=0; const d=new Date();
  // 若今天没打卡，从昨天起算（不算断）
  if(!set.has(fmt(d))) d.setDate(d.getDate()-1);
  while(set.has(fmt(d))){ n++; d.setDate(d.getDate()-1); }
  return n;
}
function fmt(d){ return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }

function toast(msg){
  const t=document.getElementById('toast'); t.textContent=msg; t.classList.add('show');
  clearTimeout(t._t); t._t=setTimeout(()=>t.classList.remove('show'),1800);
}

/* ===================== 外壳：问候 / 时钟 / 引用 ===================== */
const QUOTES = [
  '今天的你，也在认真生活呀。','慢慢来，比较快。','你比昨天的自己更靠近目标了。',
  '把小事做好，奇迹就会来找你。','允许自己偶尔放慢脚步。','行动是治愈焦虑的良药。',
  '你正在成为想成为的人。','每一份努力都算数。','先完成，再完美。',
  '今天的阳光和你的潜力一样好。','对自己温柔一点，也坚定一点。','种一棵树最好的时间是现在。',
  '专注当下，未来自会清晰。','你已经走了很远，别停。','热爱可抵岁月漫长。'
];
function dailyQuote(){
  const day=Math.floor((Date.now())/(1000*60*60*24));
  return QUOTES[day % QUOTES.length];
}
function tickClock(){
  const d=new Date();
  const h=d.getHours();
  const hi = h<6?'夜深了':h<11?'早上好':h<13?'中午好':h<18?'下午好':h<22?'晚上好':'夜深了';
  document.getElementById('greet-hi').textContent = hi+'，陈怡';
  document.getElementById('greet-sub').textContent = '今天也是为热爱努力的一天 ✨';
  const p=n=>String(n).padStart(2,'0');
  document.getElementById('clk-time').textContent = p(h)+':'+p(d.getMinutes())+':'+p(d.getSeconds());
  const wk=['周日','周一','周二','周三','周四','周五','周六'][d.getDay()];
  document.getElementById('clk-date').textContent = today().slice(5).replace('-','/')+' '+wk;
  document.getElementById('quote').textContent = dailyQuote();
}

/* ===================== 导航 ===================== */
const NAV = [
  {k:'overview',ico:'🏠',txt:'概览'},
  {k:'english',ico:'📚',txt:'学英语'},
  {k:'fitness',ico:'💪',txt:'健身'},
  {k:'projects',ico:'📁',txt:'项目'},
  {k:'create',ico:'✍️',txt:'创作'},
  {k:'money',ico:'💰',txt:'搞钱'},
];
let current='overview';
function buildNav(){
  const sb=document.getElementById('sidebar-nav');
  sb.innerHTML = NAV.map(n=>`<button class="nav-btn" data-k="${n.k}" onclick="go('${n.k}')"><span class="ico">${n.ico}</span><span class="txt">${n.txt}</span></button>`).join('');
  const foot=document.getElementById('side-foot');
  foot.innerHTML = `<button class="mini-btn" onclick="exportData()">⬇ 导出备份</button><button class="mini-btn" onclick="importData()">⬆ 导入数据</button><button class="mini-btn" onclick="if(confirm('确定清空所有数据？')){localStorage.removeItem(KEY);location.reload();}">🗑 清空</button>`;
}
function go(k){ current=k; document.querySelectorAll('.nav-btn').forEach(b=>b.classList.toggle('active',b.dataset.k===k)); render(); }
function render(){
  const m=document.getElementById('main');
  m.innerHTML = (VIEWS[current]||VIEWS.overview)();
}

/* ===================== 通用：增删辅助 ===================== */
function rm(arr,id){ const i=arr.findIndex(x=>x.id===id); if(i>=0)arr.splice(i,1); save(); render(); toast('已删除'); }
function addRes(arr){ // 通用素材收藏：从表单读取 title/url/note
  const t=document.getElementById('r-title').value.trim();
  const u=document.getElementById('r-url').value.trim();
  const n=document.getElementById('r-note').value.trim();
  if(!t){ toast('请填写标题'); return; }
  arr.push({id:uid(),title:t,url:u,note:n});
  save(); render(); toast('已收藏');
}

/* ===================== 视图：概览 ===================== */
function viewOverview(){
  const enTotal=S.vocab.length, enMastered=S.vocab.filter(v=>v.mastery===2).length;
  const enStreak=calcStreak(objKeysSet(S.englishLog));
  const fitStreak=calcStreak(objKeysSet(S.fitness.checkins));
  const fitMonth=Object.keys(S.fitness.checkins).filter(d=>d.startsWith(today().slice(0,7))).length;
  const projCount=S.projects.length;
  const projAvg=projCount?Math.round(S.projects.reduce((a,p)=>a+(p.progress||0),0)/projCount):0;
  const income=S.income.reduce((a,i)=>a+Number(i.amount||0),0);
  const tracks=S.moneyTracks.length;
  const enToday=(S.englishLog[today()]||0)>0;
  const fitToday=!!S.fitness.checkins[today()];
  const stageName=['想法','试做','起量','变现'];

  return `
  <div class="page-title">🌟 概览 <span style="font-size:13px;color:var(--muted);font-weight:600">一眼看全今天的状态</span></div>
  <div class="page-desc">陈怡，这是你的个人中枢。点左侧任意模块进入管理。</div>
  <div class="grid cols-3" style="margin-bottom:16px">
    <div class="stat en"><div class="emo">📚</div><div class="num">${enTotal}</div><div class="lbl">单词总量 · 已掌握 ${enMastered}</div></div>
    <div class="stat fit"><div class="emo">💪</div><div class="num">${fitStreak}</div><div class="lbl">健身连续打卡 · 本月 ${fitMonth} 次</div></div>
    <div class="stat proj"><div class="emo">📁</div><div class="num">${projCount}</div><div class="lbl">进行中项目 · 平均进度 ${projAvg}%</div></div>
    <div class="stat create"><div class="emo">✍️</div><div class="num">${S.createIdeas.length}</div><div class="lbl">创作灵感 · 草稿 ${S.drafts.length}</div></div>
    <div class="stat money"><div class="emo">💰</div><div class="num">¥${income.toFixed(0)}</div><div class="lbl">累计收入 · 赛道 ${tracks} 个</div></div>
    <div class="stat"><div class="emo">🔥</div><div class="num">${enStreak}</div><div class="lbl">英语连续学习天数</div></div>
  </div>
  <div class="panel">
    <h3>📌 今日状态</h3>
    <div class="list">
      <div class="item"><div class="body"><div class="t">学英语 ${enToday?'✅':'⬜'}</div><div class="m">${enToday?'今天已学习，继续保持！':'今天还没背单词，去记几个吧'}</div></div><button class="btn sm" onclick="go('english')">去学</button></div>
      <div class="item"><div class="body"><div class="t">健身打卡 ${fitToday?'✅':'⬜'}</div><div class="m">${fitToday?'今天已打卡，练肩/瘦脸安排上':'今天还没打卡，动一动'}</div></div><button class="btn sm green" onclick="go('fitness')">去打卡</button></div>
      <div class="item"><div class="body"><div class="t">搞钱赛道 · ${S.moneyTracks.length?esc(S.moneyTracks[0].name):'未设置'}</div><div class="m">${S.moneyTracks.length?('当前阶段：'+stageName[S.moneyTracks[0].stage]):'去添加一个赛道'}</div></div><button class="btn sm gold" onclick="go('money')">去搞钱</button></div>
    </div>
  </div>`;
}

/* ===================== 视图：学英语 ===================== */
function viewEnglish(){
  const tagFilter = S._enFilter || 'all';
  const list = S.vocab.filter(v=>tagFilter==='all'||v.tag===tagFilter);
  const enToday=S.englishLog[today()]||0;

  // 近7天活动
  const days=[]; const d=new Date();
  for(let i=6;i>=0;i--){ const x=new Date(d); x.setDate(d.getDate()-i); days.push(fmt(x)); }
  const maxv=Math.max(1,...days.map(dd=>(S.englishLog[dd]||0)));
  const bars=days.map(dd=>{ const v=S.englishLog[dd]||0; const h=Math.round(v/maxv*100); const isT=dd===today();
    return `<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:4px">
      <div style="width:100%;height:70px;display:flex;align-items:flex-end"><div style="width:100%;height:${Math.max(h,3)}%;background:${isT?'linear-gradient(180deg,#FFB199,#FF8FA3)':'#FFE0D3'};border-radius:6px 6px 0 0"></div></div>
      <div style="font-size:10px;color:var(--muted)">${dd.slice(5).replace('-','/')}</div></div>`;}).join('');

  const tags=['all','六级','雅思','其他'];
  const filterBar=tags.map(t=>`<button class="btn sm ${tagFilter===t?'':'ghost'}" onclick="setEnFilter('${t}')">${t==='all'?'全部':t}</button>`).join(' ');

  const items = list.length? list.slice().reverse().map(v=>`
    <div class="item">
      <div class="body">
        <div class="t">${esc(v.en)} <span class="chip en">${esc(v.tag)}</span></div>
        <div class="m">${esc(v.zh)}${v.example?' · 「'+esc(v.example)+'」':''}</div>
        <div class="mastery" style="margin-top:8px">
          <button class="mbtn ${v.mastery===0?'on0':''}" onclick="setMastery('${v.id}',0)">未学</button>
          <button class="mbtn ${v.mastery===1?'on1':''}" onclick="setMastery('${v.id}',1)">学习中</button>
          <button class="mbtn ${v.mastery===2?'on2':''}" onclick="setMastery('${v.id}',2)">已掌握</button>
        </div>
      </div>
      <button class="icon-btn" title="删除" onclick="rm(S.vocab,'${v.id}')">🗑</button>
    </div>`).join('') : `<div class="empty">还没有单词，添加你的第一个生词吧 👇</div>`;

  return `
  <div class="page-title">📚 学英语 <span class="chip en" style="font-size:11px">备考 六级 / 雅思</span></div>
  <div class="page-desc">单词本 + 进度可视化 + 素材收藏。今天已学 <b>${enToday}</b> 个词。</div>

  <div class="card" style="margin-bottom:16px">
    <h3>➕ 添加单词</h3>
    <div class="row">
      <input id="w-en" class="flex" placeholder="英文 word">
      <input id="w-zh" class="flex" placeholder="中文释义">
    </div>
    <div class="row">
      <input id="w-ex" class="flex" placeholder="例句（可选）">
      <select id="w-tag"><option>六级</option><option>雅思</option><option>其他</option></select>
      <button class="btn" onclick="addWord()">添加</button>
    </div>
  </div>

  <div class="card" style="margin-bottom:16px">
    <h3>📈 进度可视化 <span class="tag" style="background:var(--c-en)">近7天</span></h3>
    <div style="display:flex;gap:6px;align-items:flex-end">${bars}</div>
    <div class="grid cols-3" style="margin-top:14px">
      <div class="stat en"><div class="num">${S.vocab.length}</div><div class="lbl">单词总量</div></div>
      <div class="stat en"><div class="num">${S.vocab.filter(v=>v.mastery===2).length}</div><div class="lbl">已掌握</div></div>
      <div class="stat en"><div class="num">${calcStreak(objKeysSet(S.englishLog))}</div><div class="lbl">连续学习(天)</div></div>
    </div>
  </div>

  <div class="card" style="margin-bottom:16px">
    <h3>🗂 单词本 ${filterBar?'' :''}</h3>
    <div class="row">${filterBar}</div>
    <div class="list">${items}</div>
  </div>

  ${resCard('englishRes','📎 素材收藏夹','英语/雅思学习资源（播客·YouTube·文章）')}
  `;
}
function setEnFilter(t){ S._enFilter=t; render(); }
function addWord(){
  const en=document.getElementById('w-en').value.trim();
  const zh=document.getElementById('w-zh').value.trim();
  const ex=document.getElementById('w-ex').value.trim();
  const tag=document.getElementById('w-tag').value;
  if(!en||!zh){ toast('请填英文和中文'); return; }
  S.vocab.push({id:uid(),en,zh,example:ex,tag,mastery:0,added:today()});
  S.englishLog[today()]=(S.englishLog[today()]||0)+1;
  save(); render(); toast('已添加 +1');
}
function setMastery(id,m){ const v=S.vocab.find(x=>x.id===id); if(v){v.mastery=m; save(); render();} }

/* ===================== 通用素材卡片 ===================== */
function resCard(arrKey,title,desc){
  const arr=S[arrKey];
  const items=arr.length?arr.slice().reverse().map(r=>`
    <div class="item">
      <div class="body">
        <div class="t"><a href="${esc(r.url)}" target="_blank" style="color:inherit;text-decoration:none">${esc(r.title)} ↗</a></div>
        ${r.note?`<div class="m">${esc(r.note)}</div>`:''}
      </div>
      <button class="icon-btn" onclick="rm(S['${arrKey}'],'${r.id}')">🗑</button>
    </div>`).join('') : `<div class="empty">还没有收藏，添加第一个素材 👇</div>`;
  return `<div class="card"><h3>${title}</h3><div class="m" style="color:var(--muted);font-size:12.5px;margin-bottom:10px">${desc}</div>
    <div class="row"><input id="r-title" class="flex" placeholder="标题"><input id="r-url" class="flex" placeholder="链接 URL（可选）"></div>
    <div class="row"><input id="r-note" class="flex" placeholder="备注（可选）"><button class="btn" onclick="addRes(S['${arrKey}'])">收藏</button></div>
    <div class="list" style="margin-top:6px">${items}</div></div>`;
}

/* ===================== 视图：健身 ===================== */
function viewFitness(){
  const ck=S.fitness.checkins;
  const checkedToday=!!ck[today()];
  const streak=calcStreak(objKeysSet(ck));
  // 当月日历
  const now=new Date(); const y=now.getFullYear(),mo=now.getMonth();
  const first=new Date(y,mo,1).getDay(); const daysIn=new Date(y,mo+1,0).getDate();
  let cal=`<div class="cal">`;
  ['日','一','二','三','四','五','六'].forEach(w=>`<div class="wd">${w}</div>`);
  for(let i=0;i<first;i++) cal+=`<div class="d"></div>`;
  for(let d=1;d<=daysIn;d++){ const ds=`${y}-${String(mo+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
    const on=!!ck[ds]; const isT=ds===today();
    cal+=`<div class="d ${on?'on':''} ${isT?'today':''}" title="${ds}">${d}</div>`; }
  cal+=`</div>`;

  const items=S.fitnessRes.length?S.fitnessRes.slice().reverse().map(r=>`
    <div class="item"><div class="body"><div class="t"><a href="${esc(r.url)}" target="_blank" style="color:inherit;text-decoration:none">${esc(r.title)} ↗</a></div>${r.note?`<div class="m">${esc(r.note)}</div>`:''}</div>
    <button class="icon-btn" onclick="rm(S.fitnessRes,'${r.id}')">🗑</button></div>`).join('') : `<div class="empty">还没有健身素材，添加练肩/瘦脸的动作参考 👇</div>`;

  return `
  <div class="page-title">💪 健身 <span class="chip fit" style="font-size:11px">练肩 · 瘦脸</span></div>
  <div class="page-desc">打卡追踪你的坚持，收藏喜欢的训练素材。</div>

  <div class="card" style="margin-bottom:16px">
    <h3>✅ 今日打卡</h3>
    <div class="row" style="align-items:flex-start">
      <button class="btn green" onclick="toggleCheckin()">${checkedToday?'已打卡（点此取消）':'今日打卡'}</button>
      <input id="ck-note" class="flex" style="flex:2" placeholder="今天练了什么？（肩推 / 面部淋巴…）" value="${esc(ck[today()]||'')}">
    </div>
    <div class="grid cols-3" style="margin-top:6px">
      <div class="stat fit"><div class="num">${streak}</div><div class="lbl">连续打卡(天)</div></div>
      <div class="stat fit"><div class="num">${Object.keys(ck).length}</div><div class="lbl">累计打卡(天)</div></div>
      <div class="stat fit"><div class="num">${Object.keys(ck).filter(d=>d.startsWith(today().slice(0,7))).length}</div><div class="lbl">本月打卡</div></div>
    </div>
  </div>

  <div class="card" style="margin-bottom:16px">
    <h3>📅 打卡日历 <span class="tag" style="background:var(--c-fit)">${y}年${mo+1}月</span></h3>
    ${cal}
  </div>

  <div class="card"><h3>📎 健身素材收藏</h3>
    <div class="row"><input id="r-title" class="flex" placeholder="标题（如：肩颈拉伸跟练）"><input id="r-url" class="flex" placeholder="链接（可选）"></div>
    <div class="row"><input id="r-note" class="flex" placeholder="备注（可选）"><button class="btn green" onclick="addRes(S.fitnessRes)">收藏</button></div>
    <div class="list" style="margin-top:6px">${items}</div>
  </div>`;
}
function toggleCheckin(){
  const t=today();
  if(S.fitness.checkins[t]){ delete S.fitness.checkins[t]; toast('已取消打卡'); }
  else { S.fitness.checkins[t]=document.getElementById('ck-note')?document.getElementById('ck-note').value.trim():''; toast('打卡成功 💪'); }
  save(); render();
}

/* ===================== 视图：项目 ===================== */
function viewProjects(){
  const items=S.projects.length?S.projects.slice().reverse().map(p=>`
    <div class="item">
      <div class="body">
        <div class="t">${esc(p.name)} <span class="chip proj">${esc(p.type)}</span></div>
        ${p.note?`<div class="m">${esc(p.note)}</div>`:''}
        <div class="bar"><i style="width:${p.progress||0}%"></i></div>
        <div class="m" style="margin-top:4px">进度 ${p.progress||0}%</div>
      </div>
      <div style="display:flex;flex-direction:column;gap:6px;align-items:flex-end">
        <button class="icon-btn" onclick="rm(S.projects,'${p.id}')">🗑</button>
        <button class="btn sm blue" onclick="bump('${p.id}',10)">+10%</button>
        <button class="btn sm ghost" onclick="bump('${p.id}',-10)">-10%</button>
      </div>
    </div>`).join('') : `<div class="empty">还没有项目，添加一个小组作业或竞赛吧 👇</div>`;

  return `
  <div class="page-title">📁 项目 <span class="chip proj" style="font-size:11px">小组作业 · 学科竞赛</span></div>
  <div class="page-desc">项目看板 + 生产力工具箱，辅助你写论文 / 文档 / 表格 / PPT / 数据分析 / 收集数据。</div>

  <div class="card" style="margin-bottom:16px">
    <h3>➕ 新增项目</h3>
    <div class="row"><input id="p-name" class="flex" placeholder="项目名称"><select id="p-type"><option>小组作业</option><option>学科竞赛</option><option>个人作品</option><option>其他</option></select></div>
    <div class="row"><input id="p-note" class="flex" placeholder="备注（可选）"><input id="p-prog" type="number" min="0" max="100" value="0" style="width:90px" placeholder="进度%"><button class="btn blue" onclick="addProject()">添加</button></div>
  </div>

  <div class="card" style="margin-bottom:16px"><h3>🗂 项目看板</h3><div class="list">${items}</div></div>

  <div class="page-title" style="font-size:18px;margin-top:8px">🧰 生产力工具箱</div>
  <div class="page-desc">直接在页面里用的小工具，写文档/做表格/写论文都能帮上忙。</div>
  <div class="grid cols-2">
    ${toolCounter()}
    ${toolCite()}
    ${toolPicker()}
    ${toolTable()}
  </div>`;
}
function addProject(){
  const name=document.getElementById('p-name').value.trim();
  if(!name){ toast('请填项目名称'); return; }
  S.projects.push({id:uid(),name,type:document.getElementById('p-type').value,progress:Number(document.getElementById('p-prog').value)||0,note:document.getElementById('p-note').value.trim()});
  save(); render(); toast('已添加项目');
}
function bump(id,delta){ const p=S.projects.find(x=>x.id===id); if(p){ p.progress=Math.max(0,Math.min(100,(p.progress||0)+delta)); save(); render(); } }

/* 工具箱：字数统计 */
function toolCounter(){
  return `<div class="tool"><h4>🔢 字数 / 字符统计</h4>
    <textarea id="tc-in" placeholder="粘贴你的文字…"></textarea>
    <button class="btn sm" onclick="runCounter()">统计</button>
    <div class="out" id="tc-out">字符数 / 词数 / 行数 会显示在这里</div></div>`;
}
function runCounter(){
  const t=document.getElementById('tc-in').value;
  const chars=t.length, charsNo=(t.replace(/\s/g,'')).length;
  const words=(t.trim()?t.trim().split(/\s+/).length:0);
  const lines=t?t.split(/\n/).length:0;
  document.getElementById('tc-out').textContent=`字符(含空格)：${chars} ｜ 字符(去空格)：${charsNo} ｜ 词数：${words} ｜ 行数：${lines}`;
}
/* 工具箱：引用生成 GB/T 7714 */
function toolCite(){
  return `<div class="tool"><h4>📝 参考文献格式（GB/T 7714）</h4>
    <div class="row"><input id="ci-author" class="flex" placeholder="作者"><input id="ci-year" style="width:80px" placeholder="年份"></div>
    <div class="row"><input id="ci-title" class="flex" placeholder="文献标题"><input id="ci-src" class="flex" placeholder="来源/出版者"></div>
    <button class="btn sm" onclick="runCite()">生成</button>
    <div class="out" id="ci-out">作者. 标题. 出版者, 年份.</div></div>`;
}
function runCite(){
  const a=(document.getElementById('ci-author').value.trim())||'作者';
  const y=(document.getElementById('ci-year').value.trim())||'2024';
  const t=(document.getElementById('ci-title').value.trim())||'标题';
  const s=(document.getElementById('ci-src').value.trim())||'出版者';
  document.getElementById('ci-out').textContent=`${a}. ${t}. ${s}, ${y}.`;
}
/* 工具箱：随机抽签 */
function toolPicker(){
  return `<div class="tool"><h4>🎲 随机抽签（选题/分组）</h4>
    <textarea id="pk-in" placeholder="每行一个选项…"></textarea>
    <button class="btn sm" onclick="runPicker()">抽一个</button>
    <div class="out" id="pk-out">输入选项后点击抽签</div></div>`;
}
function runPicker(){
  const lines=document.getElementById('pk-in').value.split('\n').map(s=>s.trim()).filter(Boolean);
  if(!lines.length){ document.getElementById('pk-out').textContent='请先输入选项'; return; }
  document.getElementById('pk-out').textContent='🎯 '+lines[Math.floor(Math.random()*lines.length)];
}
/* 工具箱：Markdown 表格生成 */
function toolTable(){
  return `<div class="tool"><h4>📊 Markdown 表格生成</h4>
    <textarea id="tb-in" placeholder="第一行表头，之后每行用 | 分隔单元格：&#10;姓名|分数&#10;陈怡|95"></textarea>
    <button class="btn sm" onclick="runTable()">生成</button>
    <div class="out" id="tb-out">生成的表格会显示在这里，可复制</div></div>`;
}
function runTable(){
  const lines=document.getElementById('tb-in').value.split('\n').map(s=>s.trim()).filter(Boolean);
  if(lines.length<1){ document.getElementById('tb-out').textContent='请输入至少一行'; return; }
  const cells=l=>l.split('|').map(c=>c.trim());
  const head=cells(lines[0]);
  let md='| '+head.join(' | ')+' |\n';
  md+='| '+head.map(()=>'---').join(' | ')+' |\n';
  for(let i=1;i<lines.length;i++){ const c=cells(lines[i]); md+='| '+c.join(' | ')+' |\n'; }
  document.getElementById('tb-out').textContent=md;
}

/* ===================== 视图：创作运营 ===================== */
function viewCreate(){
  const ideas=S.createIdeas.length?S.createIdeas.slice().reverse().map(x=>`
    <div class="item"><div class="body"><div class="t">${esc(x.title)} <span class="chip create">${esc(x.platform)}</span> ${x.tag?`<span class="chip soft">${esc(x.tag)}</span>`:''}</div>${x.note?`<div class="m">${esc(x.note)}</div>`:''}</div>
    <button class="icon-btn" onclick="rm(S.createIdeas,'${x.id}')">🗑</button></div>`).join('') : `<div class="empty">还没有灵感，记一个选题吧 👇</div>`;

  const drafts=S.drafts.length?S.drafts.slice().reverse().map(x=>`
    <div class="item"><div class="body"><div class="t">${esc(x.title)} <span class="chip create">${esc(x.platform)}</span> <span class="chip soft">${esc(x.status)}</span></div>
    <div class="m" style="white-space:pre-wrap">${esc(x.content)||'（空草稿）'}</div></div>
    <div style="display:flex;flex-direction:column;gap:6px"><button class="btn sm purple" onclick="editDraft('${x.id}')">编辑</button><button class="icon-btn" onclick="rm(S.drafts,'${x.id}')">🗑</button></div></div>`).join('') : `<div class="empty">还没有草稿，写一篇初稿吧 👇</div>`;

  const explore=[
    ['你擅长/热爱什么？', '英语、健身、做项目、AI工具——这些都可以是内容方向。'],
    ['你能稳定产出什么？', '门槛低、能坚持的：学习vlog、健身打卡、AI工具测评。'],
    ['目标受众是谁？', '大学生、备考党、想搞副业的同龄人，共鸣强、涨粉快。'],
    ['从哪个平台切入？', '小红书重图文种草/搜索流量，抖音重算法推荐/短剧。'],
    ['先抄再超', '找 10 个你喜欢的同类账号，拆解它们的选题/标题/封面，再形成自己的风格。'],
  ];
  const exploreHtml=explore.map(e=>`<li><span class="q">${esc(e[0])}</span><br>${esc(e[1])}</li>`).join('');
  const trackSug=['AI漫剧短剧号','大学生自律/学习vlog','健身练肩瘦脸教程','英语备考（四六级/雅思）经验','AI工具实测测评','校园信息差（竞赛/实习）'];

  return `
  <div class="page-title">✍️ 创作运营 <span class="chip create" style="font-size:11px">小红书 · 抖音</span></div>
  <div class="page-desc">从零开始摸索赛道：收集灵感、写文案草稿、记数据、用探索助手找方向。</div>

  <div class="card" style="margin-bottom:16px">
    <h3>🧭 赛道探索助手</h3>
    <ul class="explore" style="padding-left:18px;margin:6px 0">${exploreHtml}</ul>
    <label class="fld">💡 给你几个可抄作业的赛道方向（点一下复制）</label>
    <div class="row">${trackSug.map(t=>`<button class="btn sm ghost" onclick="copyText('${esc(t)}')">${esc(t)}</button>`).join(' ')}</div>
  </div>

  <div class="card" style="margin-bottom:16px">
    <h3>💡 灵感收集板</h3>
    <div class="row"><input id="i-title" class="flex" placeholder="选题/灵感标题"><select id="i-plat"><option>小红书</option><option>抖音</option><option>其他</option></select></div>
    <div class="row"><input id="i-note" class="flex" placeholder="备注（可选）"><input id="i-tag" class="flex" placeholder="标签（可选）"><button class="btn purple" onclick="addIdea()">记录</button></div>
    <div class="list" style="margin-top:6px">${ideas}</div>
  </div>

  <div class="card" style="margin-bottom:16px">
    <h3>📝 文案草稿箱</h3>
    <div class="row"><input id="d-title" class="flex" placeholder="草稿标题"><select id="d-plat"><option>小红书</option><option>抖音</option><option>其他</option></select><select id="d-status"><option>想法</option><option>草稿</option><option>待发布</option><option>已发布</option></select></div>
    <div class="row"><textarea id="d-content" class="flex" placeholder="写你的文案初稿…"></textarea></div>
    <div class="row"><button class="btn purple" onclick="addDraft()">保存草稿</button></div>
    <div class="list" style="margin-top:6px">${drafts}</div>
  </div>

  ${dataCard('createData','📊 平台数据（简易）','平台','粉丝/互动',['小红书','抖音','其他'])}
  `;
}
function addIdea(){
  const t=document.getElementById('i-title').value.trim(); if(!t){toast('请填标题');return;}
  S.createIdeas.push({id:uid(),title:t,platform:document.getElementById('i-plat').value,note:document.getElementById('i-note').value.trim(),tag:document.getElementById('i-tag').value.trim()});
  save();render();toast('灵感已记录');
}
function addDraft(){
  const t=document.getElementById('d-title').value.trim(); if(!t){toast('请填标题');return;}
  S.drafts.push({id:uid(),title:t,content:document.getElementById('d-content').value.trim(),platform:document.getElementById('d-plat').value,status:document.getElementById('d-status').value});
  save();render();toast('草稿已保存');
}
function editDraft(id){ const d=S.drafts.find(x=>x.id===id); if(!d)return;
  const t=prompt('草稿标题',d.title); if(t===null)return;
  const c=prompt('文案内容',d.content||''); if(c===null)return;
  d.title=t; d.content=c; save(); render(); toast('已更新');
}
function copyText(t){ navigator.clipboard?.writeText(t); toast('已复制：'+t); }

/* 通用数据卡（创作/搞钱平台数据） */
function dataCard(arrKey,title,labelA,labelB,plats){
  const arr=S[arrKey];
  const items=arr.length?arr.slice().reverse().map(x=>`
    <div class="item"><div class="body"><div class="t">${esc(x.platform)} <span class="chip soft">${esc(x.date)}</span></div>
    <div class="m">${labelB}：${esc(x.followers||0)} ${x.likes?('｜ 互动 '+esc(x.likes)):''} ${x.revenue?('｜ 收益 ¥'+esc(x.revenue)):''}</div></div>
    <button class="icon-btn" onclick="rm(S['${arrKey}'],'${x.id}')">🗑</button></div>`).join('') : `<div class="empty">还没有数据记录 👇</div>`;
  return `<div class="card"><h3>${title}</h3>
    <div class="row"><select id="dd-plat">${plats.map(p=>`<option>${p}</option>`).join('')}</select><input id="dd-date" class="flex" value="${today()}" style="max-width:140px"><input id="dd-fol" type="number" placeholder="${labelB}数" class="flex"><input id="dd-rev" type="number" placeholder="收益¥(可选)" class="flex"><button class="btn" onclick="addData('${arrKey}')">记录</button></div>
    <div class="list" style="margin-top:6px">${items}</div></div>`;
}
function addData(arrKey){ const arr=S[arrKey];
  arr.push({id:uid(),platform:document.getElementById('dd-plat').value,date:document.getElementById('dd-date').value||today(),followers:Number(document.getElementById('dd-fol').value)||0,likes:0,revenue:Number(document.getElementById('dd-rev').value)||0});
  save();render();toast('已记录');
}

/* ===================== 视图：搞钱 ===================== */
function viewMoney(){
  const stageName=['想法','试做','起量','变现'];
  const tracks=S.moneyTracks.length?S.moneyTracks.slice().reverse().map(t=>`
    <div class="item"><div class="body"><div class="t">${esc(t.name)}</div>${t.note?`<div class="m">${esc(t.note)}</div>`:''}
      <div class="stage" style="margin-top:8px">${stageName.map((s,i)=>`<span class="s${i} ${t.stage===i?'on':''}" onclick="setStage('${t.id}',${i})" style="cursor:pointer">${s}</span>`).join('')}</div>
    </div><button class="icon-btn" onclick="rm(S.moneyTracks,'${t.id}')">🗑</button></div>`).join('') : `<div class="empty">还没有赛道，添加你的第一个搞钱方向 👇</div>`;

  const incomeTotal=S.income.reduce((a,i)=>a+Number(i.amount||0),0);
  const incomeItems=S.income.length?S.income.slice().reverse().map(i=>`
    <div class="item"><div class="body"><div class="t">¥${Number(i.amount).toFixed(2)} <span class="chip money">${esc(i.source)}</span> <span class="chip soft">${esc(i.date)}</span></div>${i.note?`<div class="m">${esc(i.note)}</div>`:''}</div>
    <button class="icon-btn" onclick="rm(S.income,'${i.id}')">🗑</button></div>`).join('') : `<div class="empty">还没有收入记录，赚到第一笔就记下来 🎉</div>`;

  const tools=S.moneyTools.length?S.moneyTools.slice().reverse().map(t=>`
    <div class="item"><div class="body"><div class="t"><a href="${esc(t.url)}" target="_blank" style="color:inherit;text-decoration:none">${esc(t.title)} ↗</a> <span class="chip money">${esc(t.cat)}</span></div></div>
    <button class="icon-btn" onclick="rm(S.moneyTools,'${t.id}')">🗑</button></div>`).join('') : `<div class="empty">还没有工具，添加 AI 漫剧工具链 👇</div>`;

  const ideas=S.moneyIdeas.length?S.moneyIdeas.slice().reverse().map(x=>`
    <div class="item"><div class="body"><div class="t">${esc(x.title)}</div>${x.note?`<div class="m">${esc(x.note)}</div>`:''}</div><button class="icon-btn" onclick="rm(S.moneyIdeas,'${x.id}')">🗑</button></div>`).join('') : `<div class="empty">记录你的搞钱点子 👇</div>`;

  return `
  <div class="page-title">💰 搞钱 <span class="chip money" style="font-size:11px">旗舰：AI漫剧</span></div>
  <div class="page-desc">赛道看板 + 灵感 + 收入账本 + 工具链 + 平台数据。累计收入 <b>¥${incomeTotal.toFixed(2)}</b>。</div>

  <div class="card" style="margin-bottom:16px">
    <h3>🚀 新增赛道</h3>
    <div class="row"><input id="mt-name" class="flex" placeholder="赛道名称（如：AI漫剧）"><input id="mt-note" class="flex" placeholder="说明（可选）"><button class="btn gold" onclick="addTrack()">添加</button></div>
  </div>

  <div class="card" style="margin-bottom:16px"><h3>🗂 赛道看板（点阶段切换）</h3><div class="list">${tracks}</div></div>

  <div class="grid cols-2">
    <div class="card"><h3>📌 收入账本</h3>
      <div class="row"><input id="inc-src" class="flex" placeholder="来源"><input id="inc-amt" type="number" step="0.01" placeholder="金额" style="width:110px"><input id="inc-date" value="${today()}" style="width:130px"><button class="btn gold" onclick="addIncome()">记一笔</button></div>
      <div class="row"><input id="inc-note" class="flex" placeholder="备注（可选）"></div>
      <div class="list" style="margin-top:6px">${incomeItems}</div>
    </div>
    <div class="card"><h3>💡 搞钱灵感库</h3>
      <div class="row"><input id="mi-title" class="flex" placeholder="点子标题"><input id="mi-note" class="flex" placeholder="说明（可选）"><button class="btn gold" onclick="addMoneyIdea()">记录</button></div>
      <div class="list" style="margin-top:6px">${ideas}</div>
    </div>
  </div>

  <div class="grid cols-2" style="margin-top:16px">
    <div class="card"><h3>🛠 AI漫剧工具链</h3>
      <div class="row"><input id="rt-title" class="flex" placeholder="工具名"><input id="rt-url" class="flex" placeholder="链接"><input id="rt-cat" class="flex" placeholder="分类(出图/视频…)"><button class="btn gold" onclick="addRes(S.moneyTools)">添加</button></div>
      <div class="list" style="margin-top:6px">${tools}</div>
    </div>
    ${dataCard('moneyData','📊 平台收益数据','平台','粉丝/收益',['抖音','小红书','其他'])}
  </div>`;
}
function addTrack(){ const n=document.getElementById('mt-name').value.trim(); if(!n){toast('请填赛道名');return;}
  S.moneyTracks.push({id:uid(),name:n,stage:0,note:document.getElementById('mt-note').value.trim()}); save();render();toast('赛道已添加'); }
function setStage(id,stage){ const t=S.moneyTracks.find(x=>x.id===id); if(t){t.stage=stage;save();render();} }
function addIncome(){ const a=document.getElementById('inc-amt').value; if(!a){toast('请填金额');return;}
  S.income.push({id:uid(),source:document.getElementById('inc-src').value.trim()||'未命名',amount:Number(a),date:document.getElementById('inc-date').value||today(),note:document.getElementById('inc-note').value.trim()});
  save();render();toast('已记账 💰'); }
function addMoneyIdea(){ const t=document.getElementById('mi-title').value.trim(); if(!t){toast('请填标题');return;}
  S.moneyIdeas.push({id:uid(),title:t,note:document.getElementById('mi-note').value.trim()}); save();render();toast('已记录'); }

/* ===================== 导出 / 导入 ===================== */
function exportData(){
  const blob=new Blob([JSON.stringify(S,null,2)],{type:'application/json'});
  const a=document.createElement('a'); a.href=URL.createObjectURL(blob);
  a.download='陈怡的工作台-备份-'+today()+'.json'; a.click(); toast('已导出备份');
}
function importData(){
  const inp=document.createElement('input'); inp.type='file'; inp.accept='.json';
  inp.onchange=()=>{ const f=inp.files[0]; if(!f)return; const r=new FileReader();
    r.onload=()=>{ try{ const d=JSON.parse(r.result); Object.assign(S,d); save(); render(); toast('导入成功'); }catch(e){ toast('文件格式错误'); } };
    r.readAsText(f); };
  inp.click();
}

/* ===================== 路由表 ===================== */
const VIEWS={ overview:viewOverview, english:viewEnglish, fitness:viewFitness, projects:viewProjects, create:viewCreate, money:viewMoney };

/* ===================== 启动 ===================== */
function init(){
  buildNav();
  tickClock(); setInterval(tickClock,1000);
  go('overview');
}
document.addEventListener('DOMContentLoaded',init);
