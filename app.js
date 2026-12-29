
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

// 高德地图配置：申请 Web端（JS API）Key 和安全密钥后填写。
// 高德控制台中将网站域名加入 JS API 的白名单（例如 gumpgatsby.github.io）。
const AMAP_KEY = 'f5f72cbdc45a68051645b7071f14e566';
const AMAP_SECURITY_CODE = 'b65842e3019990c2d785b62addfad832';
let amapLoaderPromise = null;

const $ = (s, root=document) => root.querySelector(s);
const $$ = (s, root=document) => [...root.querySelectorAll(s)];
const configured = SUPABASE_URL.startsWith('https://') && !SUPABASE_URL.includes('填写') && SUPABASE_ANON_KEY.length > 20 && !SUPABASE_ANON_KEY.includes('填写');
const supabase = configured ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;
let studyTab='overview', selectedSubjectId=null, taskTab='tasks', researchTab='projects', loveTab='moments', lifeTab='memories', accountTab='account';
let storageInfo={files:[],usedBytes:0,loading:false,error:null,lastScanned:null}, storageQuotaGB=Number(localStorage.getItem('dayone_storage_quota_gb')||1);
let user = null, currentPage = 'home', focusStart = null, focusTimer = null, focusElapsed = 0, focusAccumulated = 0, focusTargetMinutes = 25, focusMode = 'target', focusSessionStartedAt = null, focusSaving = false, selectedEventId = null, eventTicker = null;
const state = { events: [], tasks: [], habits: [], habit_logs: [], focus_sessions: [], study_subjects: [], knowledge_items: [], mistakes: [], review_logs: [], study_sessions: [], research_projects: [], research_logs: [], research_references: [], love_moments: [], love_places: [], love_anniversaries: [], date_ideas: [], date_plans: [], love_wishlist: [], memory_entries: [], daily_moods: [], happiness_entries: [], time_capsules: [], growth_events: [] };
const pageMeta = {
  home:['YOUR PERSONAL SPACE','今日总览'], events:['TIME & MILESTONES','时间管理'], tasks:['DAILY EXECUTION','任务与习惯'], focus:['DEEP WORK','专注时钟'], study:['MEDICAL LEARNING','医学学习'], research:['RESEARCH DESK','科研管理'], love:['LITTLE MOMENTS','恋爱纪念册'], life:['LIFE & MEMORIES','生活与记忆'], account:['ACCOUNT & DATA','账户与数据']
};
const configs = {
 events:{table:'events',title:'时间管理',desc:'倒计时记录未来的期待，纪念日和正计时记录已经走过的时间。',fields:[['title','事件名称','text',true],['event_type','类型','select',true,['countdown','anniversary','countup']],['start_date','开始 / 发生日期','date',false],['event_date','目标日期与时间','datetime-local',false],['repeat_type','重复','select',false,['none','yearly','monthly']],['description','备注','textarea']]},
 tasks:{table:'tasks',title:'任务清单',desc:'把想做的事变成今天可以完成的一步。',fields:[['title','任务名称','text',true],['due_at','截止时间','datetime-local'],['priority','优先级','select',false,['low','medium','high']],['category','分类','text'],['description','备注','textarea']]},
 habits:{table:'habits',title:'习惯追踪',desc:'稳定的小行动，会慢慢累积成变化。',fields:[['title','习惯名称','text',true],['description','说明','textarea'],['target_count','每日目标次数','number'],['color','标记颜色','text']]},
 study:{table:'knowledge_items',title:'医学知识库',desc:'记录知识点，整理薄弱处，安排复习。',fields:[['title','知识点名称','text',true],['knowledge_type','类型','select',false,['note','概念','机制','疾病','解剖']],['content','知识内容','textarea'],['importance','重要程度（1–5）','number'],['tags','标签（逗号分隔）','text']]},
 research:{table:'research_projects',title:'科研项目',desc:'集中管理项目进度与研究记录。',fields:[['title','项目名称','text',true],['status','状态','select',false,['active','paused','completed']],['start_date','开始日期','date'],['end_date','计划结束日期','date'],['progress','进度（0–100）','number'],['description','项目简介','textarea']]},
 love:{table:'love_moments',title:'恋爱纪念册',desc:'把一起走过的地方和日子，慢慢收集起来。',fields:[['title','这段回忆的标题','text',true],['happened_at','发生时间','datetime-local'],['location_name','地点','text'],['story','故事与感受','textarea'],['mood','当时的心情','text']]}
};
function toast(msg){const el=$('#toast');el.textContent=msg;el.classList.add('show');setTimeout(()=>el.classList.remove('show'),2600)}
function esc(v=''){return String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function fmtDate(v){if(!v)return '未设置';const d=new Date(v);return Number.isNaN(+d)?v:d.toLocaleString('zh-CN',{dateStyle:'medium',timeStyle:'short'})}
function dateDiff(v){const ms=new Date(v)-new Date();const days=Math.ceil(ms/86400000);return days>0?`还有 ${days} 天`:days===0?'就是今天':`已过去 ${Math.abs(days)} 天`}
function eventKind(e){const v=String(e?.event_type||'countdown').toLowerCase();if(v==='anniversary'||v==='纪念日')return 'anniversary';if(v==='countup'||v==='正计时'||v==='count-up')return 'countup';return 'countdown'}
function eventKindLabel(e){const k=eventKind(e);return k==='anniversary'?'纪念日':k==='countup'?'正计时':'倒计时'}
function elapsedText(from,now=new Date()){if(!from)return '请设置开始日期';const start=new Date(String(from).length===10?from+'T00:00:00':from);if(!Number.isFinite(+start))return '日期无效';let sec=Math.max(0,Math.floor((now-start)/1000));const days=Math.floor(sec/86400);sec%=86400;const h=String(Math.floor(sec/3600)).padStart(2,'0');sec%=3600;const m=String(Math.floor(sec/60)).padStart(2,'0');const s=String(sec%60).padStart(2,'0');return `${days} 天 ${h} 时 ${m} 分 ${s} 秒`}
function eventDateFormHtml(){return `<label>事件名称<input name="title" type="text" required placeholder="例如：在一起的日子" /></label><label>类型<select name="event_type" id="eventTypeSelect"><option value="countdown">倒计时 Countdown</option><option value="纪念日">纪念日 Anniversary</option><option value="正计时">正计时 Count-up</option></select></label><label id="eventStartField">${'开始 / 发生日期'}<input
  name="start_date"
  id="eventStartDate"
  type="date"
  required
  value="${new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10)}"
/></label><label id="eventTargetField">目标日期与时间<input name="event_date" id="eventTargetDate" type="datetime-local" /></label><label>重复<select name="repeat_type"><option value="none">不重复</option><option value="yearly">每年</option><option value="monthly">每月</option></select></label><label>备注<textarea name="description" rows="3" placeholder="补充说明……"></textarea></label>`}
function syncEventFormFields() {
  const type = $('#eventTypeSelect')?.value || 'countdown';
  const start = $('#eventStartField');
  const target = $('#eventTargetField');
  const startInput = $('#eventStartDate');
  const targetInput = $('#eventTargetDate');

  if (!start || !target) return;

  // 所有类型都需要起始日期
  start.hidden = false;
  startInput.required = true;

  // 只有倒计时需要目标日期
  const isCountdown = type === 'countdown';
  target.hidden = !isCountdown;
  targetInput.required = isCountdown;
}

async function loadAll(){if(!user)return;$('#syncState').textContent='● 正在同步';const names=Object.keys(state).filter(t=>t!=='growth_events');const results=await Promise.all(names.map(t=>supabase.from(t).select('*').order('created_at',{ascending:false}).limit(['memory_entries','daily_moods','happiness_entries','time_capsules'].includes(t)?2000:200)));results.forEach((r,i)=>{if(!r.error)state[names[i]]=r.data||[];else console.warn(names[i],r.error.message)});const growthRows=[];for(let offset=0;;offset+=1000){const page=await supabase.from('growth_events').select('*').order('created_at',{ascending:true}).range(offset,offset+999);if(page.error){console.warn('growth_events',page.error.message);break;}growthRows.push(...(page.data||[]));if(!page.data||page.data.length<1000)break;}state.growth_events=growthRows;await loadMemoryPhotoUrls();$('#syncState').textContent='● 云端已同步';renderPage()}
async function saveRow(table,payload){const {error}=await supabase.from(table).insert({...payload,user_id:user.id});if(error)throw error;await loadAll();toast('🌷 已经好好收藏，并同步到云端')}
async function deleteRow(table,id){if(!confirm('确定删除这条记录吗？'))return;const {error}=await supabase.from(table).delete().eq('id',id);if(error)return toast(error.message);await loadAll();toast('已删除')}
function stat(label,value,sub,icon){return `<article class="stat-card"><div class="stat-icon">${icon}</div><p>${label}</p><strong>${value}</strong><small>${sub}</small></article>`}
function renderHome(){
 const today=new Date().toISOString().slice(0,10),pending=state.tasks.filter(x=>x.status!=='completed'),done=state.tasks.filter(x=>x.status==='completed');
 const upcoming=state.events.filter(x=>eventKind(x)==='countdown'&&x.event_date&&new Date(x.event_date)>=new Date()).sort((a,b)=>new Date(a.event_date)-new Date(b.event_date)).slice(0,3);
 const wins=(state.happiness_entries||[]).filter(x=>x.entry_date===today&&x.kind==='win');
 const growth=state.growth_events||[];
 const xp=growth.reduce((sum,event)=>sum+Math.max(0,Number(event.points)||0),0);
 // 等级没有上限：升级所需能量缓慢递增，任何阶段都不会封顶。
 let level=1,remaining=xp,need=100;while(remaining>=need){remaining-=need;level++;need=100+Math.floor((level-1)*15)}
 const progress=Math.min(100,Math.floor(remaining/need*100));
 const nextNeed=need-remaining;
 const countGrowth=type=>growth.filter(event=>event.event_type===type).length;
 const endlessTier=(count)=>{const milestones=[1,5,10,25,50,100,250,500,1000];let tier=0,next=milestones[0];while(count>=next){tier++;next=tier<milestones.length?milestones[tier]:Math.ceil(milestones[milestones.length-1]*Math.pow(2,tier-milestones.length+1));}const previous=tier===0?0:(tier<=milestones.length?milestones[tier-1]:Math.ceil(milestones[milestones.length-1]*Math.pow(2,tier-milestones.length)));return {tier,last:previous,next,percent:Math.max(0,Math.min(100,Math.floor((count-previous)/Math.max(1,next-previous)*100)))}}
 const achievementSeries=[
  {icon:'🍅',name:'专注旅程',count:countGrowth('focus'),unit:'次专注'},
  {icon:'🌷',name:'求知花径',count:countGrowth('study'),unit:'次学习记录'},
  {icon:'📖',name:'时光收藏',count:countGrowth('memory'),unit:'段记忆'},
  {icon:'🧸',name:'行动小勇士',count:countGrowth('task'),unit:'次任务完成'},
  {icon:'🌼',name:'习惯花园',count:countGrowth('habit'),unit:'次习惯打卡'},
  {icon:'💗',name:'心动收藏',count:countGrowth('love'),unit:'段恋爱回忆'},
  {icon:'🔬',name:'探索星球',count:countGrowth('research'),unit:'次科研记录'},
  {icon:'☁️',name:'情绪天气',count:countGrowth('mood'),unit:'次心情记录'},
  {icon:'✨',name:'生活微光',count:countGrowth('joy')+countGrowth('capsule'),unit:'份生活收藏'},
  {icon:'🌟',name:'重要节点',count:countGrowth('milestone'),unit:'个重要时刻'}
 ].map(a=>({...a,...endlessTier(a.count)}));
 return `<div class="welcome-panel"><div><p class="eyebrow">${new Date().toLocaleDateString('zh-CN',{weekday:'long',year:'numeric',month:'long',day:'numeric'})}</p><h3>每一天，都在成为更好的自己。</h3><p>今天也给重要的事情留一点时间。</p></div><div class="welcome-orb">✦</div></div>
 <section class="happiness-panel"><div class="happiness-heading"><div><p class="eyebrow">A LITTLE HAPPINESS</p><h3>给生活一点小惊喜</h3><p>认真生活，也别忘了感受生活。</p></div><span class="happiness-spark">✦</span></div>
 <div class="happiness-tools"><button class="happiness-tool" data-happy="inspiration"><i>✧</i><b>今日灵感</b><small>给自己一句话</small></button><button class="happiness-tool" data-happy="star"><i>☆</i><b>幸运星</b><small>领取今日好运</small></button><button class="happiness-tool" data-happy="heart"><i>♡</i><b>心动一下</b><small>重温一段回忆</small></button><button class="happiness-tool" data-happy="win"><i>☀</i><b>今日值得</b><small>收藏一件小事</small></button><button class="happiness-tool" data-happy="capsule"><i>✉</i><b>时光胶囊</b><small>写给未来的自己</small></button></div>
 <div class="happiness-message" id="happinessMessage"><span>✦ TODAY'S NOTE</span><strong>慢慢来，也是在向前走。</strong><small>今天也值得被温柔对待。</small></div>${wins.length?`<div class="today-wins">${wins.slice(0,3).map(w=>`<span>✦ ${esc(w.content)}</span>`).join('')}</div>`:''}</section>
 <section class="garden-panel"><div class="garden-top"><div><p class="eyebrow">LIFE GARDEN · ALWAYS GROWING</p><h3>你的小小成长花园 <span class="garden-flower">✿</span></h3><p>没有毕业的一天，每一点努力都会留下痕迹。</p></div><span class="garden-level">LV. ${level}</span></div><div class="garden-growth"><div class="garden-plant garden-stage-${Math.min(5,Math.floor((level-1)/5)+1)}">${['🌱','🌿','🪴','🌳','🌸'][(level-1)%5]}</div><div class="garden-progress"><div class="garden-progress-label"><b>${['一颗小芽','长出新叶','慢慢长大','枝繁叶茂','花开满园'][(level-1)%5]}</b><span>${progress}% · 下一等级</span></div><div class="garden-track"><i style="width:${progress}%"></i></div><small>累计成长能量 ${xp.toLocaleString('zh-CN')} ✦ · 已留下 ${growth.length.toLocaleString('zh-CN')} 个成长脚印 · 再积累 ${nextNeed} 点，迎接下一次生长</small></div></div><div class="garden-footnote">🌷 不设最高等级，也没有最终形态。每一次真实行动都会留下成长记录；休息不会扣分，人生也不需要通关。</div></section>
 <section class="panel achievement-strip"><div class="section-head"><div><p class="eyebrow">LITTLE STEPS, BIG JOURNEY</p><h3>一路收集的小成就</h3><small class="achievement-subtitle">九条成长路线，阶段自动延伸；没有最后一枚徽章，也没有毕业那一天。</small></div><span class="muted">${achievementSeries.reduce((n,a)=>n+a.tier,0)} 枚阶段徽章</span></div><div class="achievement-grid">${achievementSeries.map(a=>`<button type="button" class="achievement-item unlocked achievement-open" data-achievement="${a.name}" aria-label="查看${a.name}收集内容"><span>${a.icon}</span><b>${a.name}</b><strong>${a.tier===0?'等待第一颗星':`第 ${a.tier} 阶`}</strong><small>累计 ${a.count} ${a.unit}</small><div class="achievement-mini-track"><i style="width:${a.percent}%"></i></div><small>${a.count===0?`从第 1 次开始，慢慢收集`: `下一阶：${a.next} ${a.unit} · 永远有下一站`}</small><em class="achievement-view-hint">点开看看收集了什么　›</em></button>`).join('')}</div></section><dialog id="achievementDialog" class="achievement-dialog"><div class="achievement-dialog-inner"><div class="dialog-head"><div><p class="eyebrow">YOUR LITTLE COLLECTION</p><h3 id="achievementDialogTitle">我的收藏</h3><p id="achievementDialogSummary" class="muted"></p></div><button type="button" class="icon-btn" id="achievementDialogClose" aria-label="关闭">×</button></div><div id="achievementDialogList" class="achievement-detail-list"></div></div></dialog>
 <div class="stats-grid">${stat('待完成任务',pending.length,'继续推进今天的计划','✓')}${stat('已完成任务',done.length,'每一步都算数','↗')}${stat('重要日期',state.events.length,'值得记住的时刻','◷')}${stat('知识点记录',state.knowledge_items.length,'持续积累医学知识','✳')}</div>
 <div class="two-col"><section class="panel"><div class="section-head"><div><p class="eyebrow">NEXT UP</p><h3>即将到来的日子</h3></div><button class="text-btn" data-go="events">查看全部 →</button></div>${upcoming.length?upcoming.map(e=>`<div class="list-row"><div class="row-symbol">◷</div><div class="row-main"><b>${esc(e.title)}</b><small>${fmtDate(e.event_date)}</small></div><span class="pill">${dateDiff(e.event_date)}</span></div>`).join(''):'<div class="empty">还没有添加重要日期。给下一件期待的事设个日期吧。</div>'}</section><section class="panel"><div class="section-head"><div><p class="eyebrow">TODAY</p><h3>今天的任务</h3></div><button class="text-btn" data-go="tasks">去管理 →</button></div>${pending.slice(0,5).length?pending.slice(0,5).map(t=>`<div class="list-row"><div class="row-symbol">○</div><div class="row-main"><b>${esc(t.title)}</b><small>${t.due_at?fmtDate(t.due_at):'暂无截止时间'}</small></div><span class="priority ${esc(t.priority||'medium')} ">${t.priority==='high'?'高':t.priority==='low'?'低':'中'}</span></div>`).join(''):'<div class="empty">任务清空了。可以安心休息一会儿。</div>'}</section></div>
 <section class="panel quick-panel"><div class="section-head"><div><p class="eyebrow">QUICK ACCESS</p><h3>快速进入</h3></div></div><div class="quick-grid"><button data-go="focus">◉ <span>开始专注</span></button><button data-go="study">✳ <span>记录知识点</span></button><button data-go="research">⌬ <span>科研项目</span></button><button data-go="love">♡ <span>收藏一段回忆</span></button></div></section>`
}
const achievementDefinitions={
 '专注旅程':{types:['focus'],icon:'🍅',unit:'次专注'},'求知花径':{types:['study'],icon:'🌷',unit:'次学习记录'},'时光收藏':{types:['memory'],icon:'📖',unit:'段记忆'},'行动小勇士':{types:['task'],icon:'🧸',unit:'次任务完成'},'习惯花园':{types:['habit'],icon:'🌼',unit:'次习惯打卡'},'心动收藏':{types:['love'],icon:'💗',unit:'段恋爱回忆'},'探索星球':{types:['research'],icon:'🔬',unit:'次科研记录'},'情绪天气':{types:['mood'],icon:'☁️',unit:'次心情记录'},'生活微光':{types:['joy','capsule'],icon:'✨',unit:'份生活收藏'},'重要节点':{types:['milestone'],icon:'🌟',unit:'个重要时刻'}
};
function growthSourceRecord(event){const rows=state[event.source_table]||[];return rows.find(row=>String(row.id)===String(event.source_id))||null}
function growthEventDescription(event){
 const row=growthSourceRecord(event),table=event.source_table,details=event.details||{};
 const title=row?.title||row?.name||row?.content||details.title||'一段珍贵记录';
 const bits=[];
 const date=row?.memory_date||row?.happened_at||row?.mood_date||row?.entry_date||row?.created_at||event.created_at;
 if(date)bits.push(new Date(date).toLocaleDateString('zh-CN'));
 if(row?.location_name)bits.push(row.location_name);
 if(table==='focus_sessions'&&row?.duration_seconds)bits.push(focusDurationLabel(row.duration_seconds));
 if(table==='tasks')bits.push('任务已完成');
 if(table==='daily_moods'&&row?.weather)bits.push(`情绪天气：${row.weather}${row.mood_score?` · ${row.mood_score}/5`:''}`);
 if(table==='happiness_entries'&&row?.kind==='win')bits.push('今日值得');
 if(table==='time_capsules'&&row?.unlock_date)bits.push(`开启日期：${row.unlock_date}`);
 let body=row?.story||row?.content||row?.note||row?.description||row?.details||'';
 if(typeof body!=='string')body='';
 if(table==='memory_entries'&&Array.isArray(row?.photos)&&row.photos.length)bits.push(`${row.photos.length} 张照片`);
 if(table==='love_moments'&&row?.mood)bits.push(`当时心情：${row.mood}`);
 return {title:String(title),body:String(body),meta:bits.join(' · '),table,row};
}
function openAchievementDetail(name){
 const def=achievementDefinitions[name];if(!def)return;
 const events=(state.growth_events||[]).filter(e=>def.types.includes(e.event_type)).sort((a,b)=>new Date(b.created_at)-new Date(a.created_at));
 const title=$('#achievementDialogTitle'),summary=$('#achievementDialogSummary'),list=$('#achievementDialogList'),dialog=$('#achievementDialog');
 if(!dialog||!title||!summary||!list)return;
 title.textContent=`${def.icon} ${name}`;summary.textContent=`已经收集 ${events.length} ${def.unit} · 每一份都是你走过的真实片段`;
 list.innerHTML=events.length?events.map((event,index)=>{const item=growthEventDescription(event);return `<article class="achievement-detail-card"><span class="achievement-detail-number">${events.length-index}</span><div class="achievement-detail-main"><b>${esc(item.title)}</b>${item.body?`<p>${esc(item.body)}</p>`:''}<small>${esc(item.meta||new Date(event.created_at).toLocaleDateString('zh-CN'))}</small><div class="achievement-detail-foot">+${Math.max(0,Number(event.points)||0)} 成长能量</div></div></article>`}).join(''):`<div class="achievement-detail-empty"><span>${def.icon}</span><b>这里还留着好多空白页</b><p>等你慢慢记录第一份${def.unit.replace(/^次|^段|^份|^个/,'')}，它就会出现在这里。</p></div>`;
 dialog.showModal();
}
function showHappinessMessage(title,body,sub='') { const box=$('#happinessMessage');if(!box)return;box.innerHTML=`<span>✦ ${esc(title)}</span><strong>${esc(body)}</strong><small>${esc(sub)}</small>`;box.classList.remove('happiness-pop');void box.offsetWidth;box.classList.add('happiness-pop'); }
const inspirationLines=['不必每天都闪闪发光，好好生活已经很了不起。','慢慢来，也是在向前走。','允许自己偶尔停下来，休息也是生活的一部分。','你正在经历的普通日子，也会成为未来珍贵的回忆。','不需要和别人比较，按照自己的节奏生长就好。','今天做一点点，也比什么都不做更接近想去的地方。'];
async function handleHappinessAction(kind){
 const today=new Date().toISOString().slice(0,10);
 if(kind==='inspiration'){const line=inspirationLines[Math.floor(Math.random()*inspirationLines.length)];showHappinessMessage('TODAY’S INSPIRATION',line,'送给今天认真生活的你。');return}
 if(kind==='star'){const stars=['今天适合给自己一个小小奖励。','留意身边的小事，惊喜可能就在日常里。','今天也有重新开始的机会。','愿你今天遇见一点温柔和好运。','把想做的事向前推进一小步吧。'];const seed=[...today].reduce((n,c)=>n+c.charCodeAt(0),0);showHappinessMessage('YOUR LUCKY STAR','✦ '+stars[seed%stars.length],'今日幸运星已领取，明天再来看看。');return}
 if(kind==='heart'){const rows=state.love_moments||[];if(!rows.length){showHappinessMessage('A LITTLE LOVE','还没有收藏恋爱回忆。','去恋爱纪念册记录一段值得珍藏的时光吧。');return}const item=rows[Math.floor(Math.random()*rows.length)];showHappinessMessage('A MEMORY TO KEEP',item.title||'那段美好的时光',item.story||item.location_name||'有些瞬间，值得反复回味。');return}
 if(kind==='win'){const text=prompt('今天有什么小事值得为自己开心？');if(!text?.trim())return;const {error}=await supabase.from('happiness_entries').insert({user_id:user.id,entry_date:today,kind:'win',content:text.trim()});if(error)return toast('保存失败：请确认已执行幸福感功能 SQL 升级');await loadAll();toast('这件小事已收藏，今天值得被记住。');return}
 if(kind==='capsule'){const capsules=state.time_capsules||[];const unlocked=capsules.filter(c=>c.unlock_date<=today);if(unlocked.length){const latest=unlocked[0];alert('时光胶囊已解锁：\n\n'+latest.content); }const sealed=capsules.filter(c=>c.unlock_date>today).length;if(sealed)toast(`还有 ${sealed} 封时光信尚未到开启日期。`);const content=prompt('写一句话给未来的自己：');if(!content?.trim())return;const date=prompt('希望哪一天开启？请填写 YYYY-MM-DD',`${new Date().getFullYear()+1}-01-01`);if(!date||!/^\d{4}-\d{2}-\d{2}$/.test(date))return toast('日期格式应为 YYYY-MM-DD');const {error}=await supabase.from('time_capsules').insert({user_id:user.id,title:'写给未来的自己',content:content.trim(),unlock_date:date});if(error)return toast('保存失败：请确认已执行幸福感功能 SQL 升级');toast('时光胶囊已封存，到期后再来开启。');return}
}

function renderListPage(key){const cfg=configs[key],rows=key==='study'?state.knowledge_items:key==='research'?state.research_projects:key==='love'?state.love_moments:state[cfg.table];let extra='';if(key==='tasks'){extra=`<div class="inline-filter"><span>${rows.filter(x=>x.status!=='completed').length} 项待完成</span><span>${rows.filter(x=>x.status==='completed').length} 项已完成</span></div>`}return `<div class="page-intro"><p>${cfg.desc}</p><button class="primary" id="addRecordBtn">＋ 新建记录</button></div>${extra}<div class="record-list">${rows.length?rows.map(r=>recordCard(key,r)).join(''):`<div class="empty large"><div class="empty-icon">${key==='love'?'♡':key==='study'?'✳':key==='research'?'⌬':'＋'}</div><b>这里还空着</b><p>从第一条记录开始，慢慢建立自己的资料库。</p><button class="secondary" id="emptyAddBtn">创建第一条记录</button></div>`}</div><dialog id="recordDialog" class="record-dialog"><form id="recordForm" method="dialog"><div class="dialog-head"><div><p class="eyebrow">NEW ENTRY</p><h3>添加记录</h3></div><button type="button" class="icon-btn" id="closeDialog">×</button></div><div class="form-grid">${key==='events'?eventDateFormHtml():cfg.fields.map(f=>fieldHtml(f)).join('')}</div><div class="dialog-actions"><button type="button" class="secondary" id="cancelDialog">取消</button><button class="primary" type="submit">保存记录</button></div></form></dialog>`}
function fieldHtml(f){const [name,label,type,required,opts]=f;let input='';if(type==='textarea')input=`<textarea name="${name}" rows="4"></textarea>`;else if(type==='select')input=`<select name="${name}">${opts.map(o=>`<option value="${esc(o)}">${esc(o)}</option>`).join('')}</select>`;else input=`<input name="${name}" type="${type}" ${type==='number'?'min="0"':''} ${required?'required':''}/>`;return `<label>${label}${input}</label>`}
function recordCard(key,r){let title=r.title||'未命名';let desc=key==='events'?(eventKind(r)==='countdown'?`倒计时 · ${fmtDate(r.event_date)} · ${r.event_date?dateDiff(r.event_date):'未设置目标日期'}`:`${eventKindLabel(r)} · ${r.start_date||'未设置开始日期'} · 已持续 ${elapsedText(r.start_date)}`):key==='tasks'?`${r.due_at?fmtDate(r.due_at):'无截止时间'} · ${r.status==='completed'?'已完成':'待完成'}`:key==='study'?(r.content||'尚未填写内容'):key==='research'?`${r.status||'active'} · 进度 ${r.progress||0}%`:key==='love'?`${fmtDate(r.happened_at)} · ${r.location_name||'未填写地点'}`:(r.description||'');let table=configs[key].table;return `<article class="record-card ${key==='events'?'event-record':''}" ${key==='events'?`role="button" tabindex="0" data-event="${esc(r.id)}"`:''}><div class="record-dot">${key==='love'?'♡':key==='study'?'✳':key==='research'?'⌬':key==='tasks'?'✓':'◷'}</div><div class="record-body"><b>${esc(title)}</b><p>${esc(desc)}</p>${r.tags?.length?`<div class="tags">${r.tags.map(t=>`<span>${esc(t)}</span>`).join('')}</div>`:''}</div>${key==='events'?'<span class="event-open">查看详情 →</span>':''}<button class="icon-btn danger" data-delete="${esc(table)}" data-id="${esc(r.id)}" aria-label="删除">×</button></article>`}
function openEventDetail(id){selectedEventId=id;navigate('eventDetail')}
function renderEventDetail(){const e=state.events.find(x=>x.id===selectedEventId);if(!e)return '<section class="panel"><p>找不到这条事件记录。</p><button class="secondary" id="eventBackBtn">← 返回时间管理</button></section>';const kind=eventKind(e),start=e.start_date||e.created_at?.slice(0,10)||'',isCountdown=kind==='countdown';if(!isCountdown)return `<button class="secondary event-back" id="eventBackBtn">← 返回时间管理</button><section class="panel event-hero"><p class="eyebrow">${kind==='anniversary'?'A DAY TO REMEMBER · 纪念日':'COUNTING UP · 正在持续'}</p><h2>${esc(e.title||'重要的日子')}</h2><p class="muted">${kind==='anniversary'?'从这一天开始，这份纪念一直延续到现在。':'从开始的那天起，时间一直在向前。'}</p><div class="event-count-label">${kind==='anniversary'?'已经过去':'已经持续'}</div><div class="event-countdown" id="eventCountdown">正在计算…</div><div class="date-note">开始日期：${esc(start||'未设置')}</div></section>${e.description?`<section class="panel"><h3>关于这一天</h3><p class="event-description">${esc(e.description)}</p></section>`:''}<p class="event-footnote">时长实时更新，不需要设置目标日期。</p>`;return `<button class="secondary event-back" id="eventBackBtn">← 返回时间管理</button><section class="panel event-hero"><p class="eyebrow">A LITTLE COUNTDOWN · 一点点靠近</p><h2>${esc(e.title||'重要的日子')}</h2><p class="muted">重要的事情，值得被认真期待。</p><div class="event-count-label">距离这个日子还有</div><div class="event-countdown" id="eventCountdown">正在计算…</div><div class="date-note">${e.start_date||'起点未设置'}　→　${fmtDate(e.event_date)}</div></section><section class="panel"><div class="section-title"><h3>我们已经走了这么远</h3><span id="eventPercent">0%</span></div><div class="event-progress"><i id="eventProgressFill"></i></div><p class="muted" id="eventProgressText">从你设置的起始日期开始计时。</p></section><section class="panel event-clock-panel"><div class="section-title"><h3>把漫长旅程缩成 24 小时</h3><span>一圈，就是全部</span></div><div class="event-clock" id="eventClock"><div><b id="eventClockPct">0%</b><small>旅程进度</small></div></div><p class="muted" id="eventClockCopy">时针慢慢走，日子也慢慢靠近。</p></section>${e.description?`<section class="panel"><h3>关于这一天</h3><p class="event-description">${esc(e.description)}</p></section>`:''}<p class="event-footnote">进度从起始日期实时计算至目标日期。</p>`}

function updateEventDetail(){if(currentPage!=='eventDetail')return;const e=state.events.find(x=>x.id===selectedEventId);if(!e)return;const kind=eventKind(e),now=new Date();if(kind!=='countdown'){const from=e.start_date||e.created_at?.slice(0,10);$('#eventCountdown').textContent=elapsedText(from,now);return}if(!e.event_date){$('#eventCountdown').textContent='请设置目标日期';return}const start=e.start_date?new Date(e.start_date+'T00:00:00'):new Date(e.created_at||Date.now()),end=new Date(e.event_date),total=end-start,elapsed=now-start,remaining=end-now,valid=Number.isFinite(total)&&total>0;if(!valid){$('#eventCountdown').textContent='请检查目标日期';return}if(remaining>0){let sec=Math.floor(remaining/1000),days=Math.floor(sec/86400);sec%=86400;const h=String(Math.floor(sec/3600)).padStart(2,'0');sec%=3600;const m=String(Math.floor(sec/60)).padStart(2,'0');sec%=60;const ss=String(sec).padStart(2,'0');$('#eventCountdown').textContent=`${days} 天 ${h} 时 ${m} 分 ${ss} 秒`}else $('#eventCountdown').textContent='已经抵达啦！';const ratio=Math.max(0,Math.min(1,elapsed/total));$('#eventPercent').textContent=(ratio*100).toFixed(6)+'%';$('#eventProgressFill').style.width=(ratio*100)+'%';$('#eventProgressText').textContent=remaining>0?`已经走过约 ${Math.max(0,Math.floor(elapsed/86400000))} 天，剩下的日子继续稳稳向前。`:'这一天已经到来，愿这段旅程值得纪念。';$('#eventClock').style.setProperty('--event-angle',(ratio*360)+'deg');$('#eventClockPct').textContent=(ratio*100).toFixed(1)+'%';$('#eventClockCopy').textContent=remaining>0?`如果这段旅程只有 24 小时，你已经走过 ${(ratio*24).toFixed(1)} 小时。慢慢来，时间正陪你靠近。`:'钟面走完一圈，愿望也落了地。'}
function focusDurationLabel(seconds){const n=Math.max(0,Math.floor(Number(seconds)||0));if(n<60)return `${n} 秒`;const mins=Math.floor(n/60),hours=Math.floor(mins/60),remain=mins%60;return hours?`${hours} 小时 ${remain} 分钟`:`${mins} 分钟`}
function renderFocus(){
 const total=state.focus_sessions.reduce((n,x)=>n+Math.max(0,Number(x.duration_seconds)||0),0);
 const totalHours=Math.floor(total/3600),totalMinutes=Math.floor(total%3600/60),totalSeconds=total%60;
 const recent=state.focus_sessions.slice(0,8);
 return `<div class="focus-layout"><section class="panel focus-panel"><p class="eyebrow">FOCUS MODE</p><h3>把注意力，交还给当下。</h3><div class="focus-mode-switch"><button class="study-tab ${focusMode==='free'?'active':''}" data-focus-mode="free" ${focusTimer||focusAccumulated?'disabled':''}>自由计时</button><button class="study-tab ${focusMode==='target'?'active':''}" data-focus-mode="target" ${focusTimer||focusAccumulated?'disabled':''}>目标计时</button></div>${focusMode==='target'?`<div class="focus-presets">${[15,25,45,60,90].map(m=>`<button class="study-tab ${focusTargetMinutes===m?'active':''}" data-focus-minutes="${m}" ${focusTimer||focusAccumulated?'disabled':''}>${m} 分钟</button>`).join('')}</div>`:`<p class="focus-mode-hint">自由计时不会设定结束时间，准备结束时点击「结束并保存」即可。</p>`}<div class="timer-ring"><div><strong id="timerDisplay">00:00:00</strong><small id="timerStatus">${focusMode==='target'?`目标 ${focusTargetMinutes} 分钟 · 准备开始`:'自由计时 · 准备开始'}</small></div></div><label class="focus-label">本次专注内容<input id="focusTitle" placeholder="例如：复习局部解剖学" /></label><div class="timer-actions"><button class="primary" id="focusStart">开始专注</button><button class="secondary" id="focusPause" disabled>暂停</button><button class="secondary" id="focusFinish" disabled>结束并保存</button></div></section><section class="panel focus-insights-panel"><p class="eyebrow">FOCUS INSIGHTS</p><h3>专注统计</h3><div class="focus-insights-grid"><article class="focus-insight-card"><span>累计时长</span><strong>${totalHours}<small>小时</small></strong><em>${totalMinutes} 分钟${totalSeconds?` ${totalSeconds} 秒`:''}</em></article><article class="focus-insight-card"><span>专注次数</span><strong>${state.focus_sessions.length}<small>次</small></strong><em>持续投入</em></article></div><div class="focus-recent-head"><h3>最近专注</h3><span>${recent.length} 条记录</span></div>${recent.map(x=>`<div class="focus-recent-row"><div class="focus-recent-icon">◉</div><div class="focus-recent-main"><b>${esc(x.title||'专注时段')}</b><small>${fmtDate(x.started_at)}</small></div><span class="focus-duration-pill">${focusDurationLabel(x.duration_seconds)}</span></div>`).join('')||'<div class="empty">完成第一次专注后，记录会出现在这里。</div>'}</section></div>`
}

function renderStudyPage(){
 const subjects=state.study_subjects||[],items=state.knowledge_items||[],mistakes=state.mistakes||[],reviews=state.review_logs||[];
 const due=items.filter(x=>!x.next_review_at||new Date(x.next_review_at)<=new Date());
 const tabs=[['overview','学习总览'],['knowledge','知识库'],['mistakes','错题本'],['courses','课程管理']];
 let body='';
 if(studyTab==='overview') body=`<div class="stats-grid">${stat('课程数量',subjects.length,'建立自己的课程体系','▤')}${stat('知识点',items.length,'持续积累与关联','✳')}${stat('待复习',due.length,'到期知识点','↻')}${stat('错题记录',mistakes.length,'把错误变成线索','!')}</div><div class="two-col"><section class="panel"><div class="section-head"><div><p class="eyebrow">REVIEW QUEUE</p><h3>今日待复习</h3></div><button class="text-btn" data-study-tab="knowledge">进入知识库 →</button></div>${due.slice(0,6).map(x=>`<div class="list-row"><div class="row-symbol">↻</div><div class="row-main"><b>${esc(x.title)}</b><small>${esc(x.knowledge_type||'知识点')} · ${esc(x.mastery_level||'待评估')}</small></div><button class="secondary" data-review="${esc(x.id)}">复习</button></div>`).join('')||'<div class="empty">目前没有到期复习内容。添加知识点后即可安排复习。</div>'}</section><section class="panel"><p class="eyebrow">COURSE SPACE</p><h3>我的课程</h3>${subjects.slice(0,7).map(x=>`<div class="list-row"><div class="row-symbol">▤</div><div class="row-main"><b>${esc(x.name||x.title)}</b><small>${items.filter(k=>k.subject_id===x.id).length} 个知识点</small></div></div>`).join('')||'<div class="empty">先添加课程，例如系统解剖学、生物化学、遗传学。</div>'}</section></div>`;
 if(studyTab==='knowledge') body=`<div class="page-intro"><p>按课程整理概念、机制、疾病与解剖知识点。</p><button class="primary" id="addKnowledge">＋ 添加知识点</button></div><div class="record-list">${items.map(x=>`<article class="record-card"><div class="record-dot">✳</div><div class="record-body"><b>${esc(x.title)}</b><p>${esc(x.content||'暂无内容')}</p><div class="tags"><span>${esc(x.knowledge_type||'知识点')}</span><span>掌握度 ${Number(x.mastery_level||0)}/5</span>${x.next_review_at?`<span>复习：${esc(x.next_review_at.slice(0,10))}</span>`:''}</div></div><button class="secondary" data-review="${esc(x.id)}">复习</button><button class="icon-btn danger" data-delete="knowledge_items" data-id="${esc(x.id)}">×</button></article>`).join('')||'<div class="empty large">还没有知识点，先记录今天学到的第一个内容吧。</div>'}</div>`;
 if(studyTab==='mistakes') body=`<div class="page-intro"><p>记录题目、正确思路和出错原因，避免重复踩坑。</p><button class="primary" id="addMistake">＋ 记录错题</button></div><div class="record-list">${mistakes.map(x=>`<article class="record-card"><div class="record-dot">!</div><div class="record-body"><b>${esc(x.question||x.title||'未命名错题')}</b><p>正确答案：${esc(x.correct_answer||'未填写')}<br>错误原因：${esc(x.error_reason||'未填写')}</p></div><button class="icon-btn danger" data-delete="mistakes" data-id="${esc(x.id)}">×</button></article>`).join('')||'<div class="empty large">错题本还是空的。做错的题目值得留下来。</div>'}</div>`;
 if(studyTab==='courses') body=`<div class="page-intro"><p>按课程组织知识点，后续可逐步建立章节与知识关联。</p><button class="primary" id="addSubject">＋ 添加课程</button></div><div class="record-list">${subjects.map(x=>`<article class="record-card"><div class="record-dot">▤</div><div class="record-body"><b>${esc(x.name||x.title)}</b><p>${esc(x.description||'尚未添加课程说明')} · ${items.filter(k=>k.subject_id===x.id).length} 个知识点</p></div><button class="icon-btn danger" data-delete="study_subjects" data-id="${esc(x.id)}">×</button></article>`).join('')||'<div class="empty large">添加你的第一门课程，例如局部解剖学。</div>'}</div>`;
 return `<div class="study-tabs">${tabs.map(([k,t])=>`<button class="study-tab ${studyTab===k?'active':''}" data-study-tab="${k}">${t}</button>`).join('')}</div>${body}<dialog id="studyDialog" class="record-dialog"><form id="studyForm" method="dialog"><div class="dialog-head"><div><p class="eyebrow">MEDICAL LEARNING</p><h3 id="studyDialogTitle">新增记录</h3></div><button type="button" class="icon-btn" id="studyClose">×</button></div><div id="studyFields" class="form-grid"></div><div class="dialog-actions"><button type="button" class="secondary" id="studyCancel">取消</button><button class="primary" type="submit">保存</button></div></form></dialog>`;
}
function bindStudy(){
 $$('[data-study-tab]').forEach(b=>b.onclick=()=>{studyTab=b.dataset.studyTab;renderPage()});
 $$('[data-delete]').forEach(b=>b.onclick=()=>deleteRow(b.dataset.delete,b.dataset.id));
 $$('[data-review]').forEach(b=>b.onclick=()=>reviewKnowledge(b.dataset.review));
 $('#addSubject')?.addEventListener('click',()=>openStudyForm('课程', [['name','课程名称','text',1],['description','课程说明','textarea']]));
 $('#addKnowledge')?.addEventListener('click',()=>openStudyForm('知识点',[['subject_id','所属课程','subject',0],['title','知识点名称','text',1],['knowledge_type','类型','select',0,['概念','机制','疾病','解剖','药理','其他']],['content','知识内容','textarea'],['importance','重要程度（1–5）','number'],['tags','标签（逗号分隔）','text']]));
 $('#addMistake')?.addEventListener('click',()=>openStudyForm('错题',[['subject_id','所属课程','subject',0],['question','题目','textarea',1],['correct_answer','正确答案','textarea'],['my_answer','我的答案','textarea'],['error_reason','错误原因','textarea']]));
 $('#studyClose')?.addEventListener('click',closeStudyForm);$('#studyCancel')?.addEventListener('click',closeStudyForm);$('#studyForm')?.addEventListener('submit',submitStudyForm);
}
function openStudyForm(title,fields){$('#studyDialogTitle').textContent='新增'+title;$('#studyForm').dataset.table=title==='课程'?'study_subjects':title==='知识点'?'knowledge_items':'mistakes';$('#studyFields').innerHTML=fields.map(([n,l,t,req,opts])=>{let v=t==='textarea'?`<textarea name="${n}" rows="3"></textarea>`:t==='select'?`<select name="${n}">${opts.map(o=>`<option>${o}</option>`).join('')}</select>`:t==='subject'?`<select name="${n}"><option value="">暂不指定</option>${(state.study_subjects||[]).map(x=>`<option value="${x.id}">${esc(x.name||x.title)}</option>`).join('')}</select>`:`<input name="${n}" type="${t}" ${req?'required':''} ${t==='number'?'min="1" max="5"':''}>`;return `<label>${l}${v}</label>`}).join('');$('#studyDialog').showModal()}
function closeStudyForm(){$('#studyDialog')?.close()}
async function submitStudyForm(e){e.preventDefault();const table=e.currentTarget.dataset.table,fd=new FormData(e.currentTarget),payload={};for(const [k,v] of fd.entries()){if(v==='')continue;payload[k]=['importance'].includes(k)?Number(v):k==='tags'?v.split(',').map(x=>x.trim()).filter(Boolean):v}try{if(table==='knowledge_items'){payload.mastery_level=0;payload.next_review_at=new Date().toISOString().slice(0,10)}await saveRow(table,payload);closeStudyForm()}catch(err){toast(err.message)}}
async function reviewKnowledge(id){const item=state.knowledge_items.find(x=>x.id===id);if(!item)return;const rating=Number(prompt(`复习：${item.title}\n请输入本次掌握程度（1=完全不会，5=熟练掌握）`,String(item.mastery_level||3)));if(!rating||rating<1||rating>5||!Number.isInteger(rating))return toast('请输入 1–5 的整数');const gap=[1,2,4,7,15,30][rating-1];const next=new Date();next.setDate(next.getDate()+gap);try{const {error}=await supabase.from('knowledge_items').update({mastery_level:rating,last_reviewed_at:new Date().toISOString(),next_review_at:next.toISOString().slice(0,10)}).eq('id',id);if(error)throw error;await saveRow('review_logs',{knowledge_id:id,rating,reviewed_at:new Date().toISOString()})}catch(e){toast(e.message)}}


const moduleForms={
 tasks:{title:'任务',table:'tasks',fields:[['title','任务名称','text',1],['due_at','截止时间','datetime-local'],['priority','优先级','select',0,['low','medium','high']],['category','分类','text'],['description','备注','textarea']]},
 habits:{title:'习惯',table:'habits',fields:[['title','习惯名称','text',1],['description','说明','textarea'],['target_count','每日目标次数','number'],['color','标记颜色','text']]},
 research_projects:{title:'科研项目',table:'research_projects',fields:[['title','项目名称','text',1],['status','状态','select',0,['active','paused','completed']],['start_date','开始日期','date'],['end_date','计划结束日期','date'],['progress','进度（0–100）','number'],['description','项目简介','textarea']]},
 research_logs:{title:'科研日志',table:'research_logs',fields:[['project_id','所属项目','project'],['title','日志标题','text',1],['log_date','记录日期','date'],['stage','研究阶段','select',0,['文献调研','实验设计','实验进行','数据分析','论文写作','其他']],['content','进展与问题','textarea']]},
 research_references:{title:'文献',table:'research_references',fields:[['project_id','所属项目','project'],['title','文献标题','text',1],['authors','作者','text'],['journal','期刊/来源','text'],['year','年份','number'],['doi','DOI','text'],['url','链接','url'],['notes','阅读笔记','textarea']]},
 love_moments:{title:'回忆',table:'love_moments',fields:[['title','回忆标题','text',1],['happened_at','发生时间','datetime-local'],['location_name','地点','text'],['mood','当时心情','text'],['story','故事与感受','textarea']]},
 love_places:{title:'地点',table:'love_places',fields:[['name','地点名称','text',1],['address','地址','text'],['visited_at','到访日期','date'],['rating','喜欢程度（1–5）','number'],['notes','备注','textarea']]},
 love_anniversaries:{title:'纪念日',table:'love_anniversaries',fields:[['title','纪念日名称','text',1],['anniversary_date','日期','date',1],['repeat_yearly','每年重复','select',0,['true','false']],['notes','备注','textarea']]},
 date_ideas:{title:'约会灵感',table:'date_ideas',fields:[['title','灵感名称','text',1],['category','类型','text'],['estimated_cost','预算','text'],['notes','想法/备注','textarea']]},
 date_plans:{title:'约会计划',table:'date_plans',fields:[['title','计划名称','text',1],['plan_date','计划日期','date'],['location','地点','text'],['status','状态','select',0,['想去','已计划','已完成']],['details','计划内容','textarea']]},
 love_wishlist:{title:'共同愿望',table:'love_wishlist',fields:[['title','愿望','text',1],['target_date','希望实现日期','date'],['status','状态','select',0,['想做','进行中','已完成']],['notes','备注','textarea']]}
};
function moduleFormHtml(){return `<dialog id="moduleDialog" class="record-dialog"><form id="moduleForm" method="dialog"><div class="dialog-head"><div><p class="eyebrow">DAYONE WORKSPACE</p><h3 id="moduleDialogTitle">新增记录</h3></div><button type="button" class="icon-btn" id="moduleClose">×</button></div><div id="moduleFields" class="form-grid"></div><div class="dialog-actions"><button type="button" class="secondary" id="moduleCancel">取消</button><button class="primary" type="submit">保存并同步</button></div></form></dialog>`}
function moduleFieldHtml([n,l,t,req,opts]){let el='';if(t==='textarea')el=`<textarea name="${n}" rows="4"></textarea>`;else if(t==='select')el=`<select name="${n}">${opts.map(o=>`<option value="${esc(o)}">${esc(o==='active'?'进行中':o==='paused'?'暂停':o==='completed'?'已完成':o==='low'?'低':o==='medium'?'中':o==='high'?'高':o==='true'?'是':o==='false'?'否':o)}</option>`).join('')}</select>`;else if(t==='project')el=`<select name="${n}"><option value="">暂不关联</option>${state.research_projects.map(x=>`<option value="${x.id}">${esc(x.title)}</option>`).join('')}</select>`;else el=`<input name="${n}" type="${t}" ${req?'required':''} ${t==='number'?'min="0"':''}>`;return `<label>${l}${el}</label>`}
function openModuleForm(key){const c=moduleForms[key];if(!c)return;$('#moduleForm').dataset.table=c.table;$('#moduleDialogTitle').textContent='新增'+c.title;
 if(key==='love_places'){
  $('#moduleFields').innerHTML=`<label>地点名称<input name="name" id="lovePlaceName" required placeholder="例如：广州塔、某家餐厅" /></label>
  <div class="place-search-field"><label for="lovePlaceSearch">搜索地点或地址</label><div class="place-search-row"><input id="lovePlaceSearch" type="search" placeholder="输入景点、商场、餐厅或详细地址" autocomplete="off" /><button type="button" class="secondary" id="lovePlaceSearchBtn">搜索</button></div><small class="muted">选择搜索结果后会自动定位并填入地址，不需要填写经纬度。</small><div id="lovePlaceSearchStatus" class="place-search-status" aria-live="polite"></div><div id="lovePlaceSearchResults" class="place-search-results"></div></div>
  <label>地点地址<input name="address" id="lovePlaceAddress" placeholder="选择搜索结果后自动填写，也可以手动修改" /></label>
  <input type="hidden" name="latitude" id="lovePlaceLatitude" /><input type="hidden" name="longitude" id="lovePlaceLongitude" />
  <div class="place-preview-wrap"><div class="place-preview-head"><b>位置预览</b><span id="lovePlaceCoordsHint" class="muted">搜索并选择地点后显示</span></div><div id="lovePlacePickerMap" class="love-place-picker-map"></div><small class="muted">也可以直接点击地图微调位置。</small></div>
  <label>到访日期<input name="visited_at" type="date" /></label><label>喜欢程度（1–5）<input name="rating" type="number" min="1" max="5" /></label><label>那天的故事<textarea name="notes" rows="3" placeholder="记录一起经历的事情、当时的感受……"></textarea></label>`;
 }else $('#moduleFields').innerHTML=c.fields.map(moduleFieldHtml).join('');
 $('#moduleDialog').showModal();if(key==='love_places')initLovePlacePicker();
}
function bindModuleForm(){const close=()=>$('#moduleDialog')?.close();$('#moduleClose')?.addEventListener('click',close);$('#moduleCancel')?.addEventListener('click',close);$('#moduleForm')?.addEventListener('submit',async e=>{e.preventDefault();const table=e.currentTarget.dataset.table,fd=new FormData(e.currentTarget),payload={};for(const [k,v] of fd.entries()){if(v==='')continue;payload[k]=['latitude','longitude','progress','target_count','year','rating'].includes(k)?Number(v):k==='repeat_yearly'?v==='true':v}if(table==='love_places'&&(!Number.isFinite(payload.latitude)||!Number.isFinite(payload.longitude))){delete payload.latitude;delete payload.longitude;toast('请先搜索并选择地点，或在地图上点选位置');return}try{await saveRow(table,payload);close()}catch(err){toast(err.message)}});
 $('#lovePlaceSearchBtn')?.addEventListener('click',searchLovePlace);$('#lovePlaceSearch')?.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();searchLovePlace()}});
 $('#lovePlaceSearchResults')?.addEventListener('click',e=>{const b=e.target.closest('[data-place-result]');if(!b)return;const place=JSON.parse(decodeURIComponent(b.dataset.placeResult));selectLovePlace(place)});
}
function tabsHtml(items,active,attr){return `<div class="study-tabs">${items.map(([k,t])=>`<button class="study-tab ${active===k?'active':''}" data-${attr}="${k}">${t}</button>`).join('')}</div>`}
function itemCard(icon,title,desc,actions=''){return `<article class="record-card"><div class="record-dot">${icon}</div><div class="record-body"><b>${esc(title||'未命名')}</b><p>${esc(desc||'')}</p></div>${actions}</article>`}
function renderTasksPage(){
 const tasks=state.tasks||[],habits=state.habits||[],logs=state.habit_logs||[];let body='';
 if(taskTab==='tasks'){
  const pending=tasks.filter(x=>x.status!=='completed'),completed=tasks.length-pending.length,pct=tasks.length?Math.round(completed/tasks.length*100):0;
  body=`<section class="warm-progress-card"><div class="warm-progress-copy"><span>🌼 今天的小步伐</span><b>${completed?`已经完成 ${completed} 件小事`:'从一件小事开始就好'}</b><small>${pending.length?`还有 ${pending.length} 件待处理；不着急，按自己的节奏来。`:'今天的清单已经收好啦，记得也给自己留一点休息。'}</small></div><div class="warm-progress-ring" style="--progress:${pct*3.6}deg"><b>${pct}%</b></div></section><div class="page-intro"><p>${pending.length} 项待完成 · ${completed} 项已完成</p><button class="primary" data-add-module="tasks">＋ 新建任务</button></div><div class="record-list">${tasks.map(t=>itemCard(t.status==='completed'?'🌷':'🌱',t.title,`${t.status==='completed'?'已完成':'待完成'} · ${t.due_at?fmtDate(t.due_at):'无截止时间'} · ${t.priority==='high'?'高优先级':t.priority==='low'?'低优先级':'普通优先级'}${t.description?' · '+t.description:''}`,`${t.status==='completed'?`<button class="secondary" data-task-toggle="${t.id}" data-status="pending">恢复</button>`:`<button class="secondary warm-action" data-task-toggle="${t.id}" data-status="completed">完成 ✿</button>`}<button class="icon-btn danger" data-delete="tasks" data-id="${t.id}">×</button>`)).join('')||'<div class="empty large">🌱 任务列表还是空的。写下一件你想为自己做的小事吧。</div>'}</div>`;
 }else{
  const today=new Date().toISOString().slice(0,10),week=Array.from({length:7},(_,i)=>{const d=new Date();d.setDate(d.getDate()-(6-i));return d.toISOString().slice(0,10)});
  body=`<section class="warm-progress-card habit-warm-intro"><div class="warm-progress-copy"><span>🪴 习惯的小花园</span><b>规律不是每天满分，而是愿意一次次回来。</b><small>漏掉一天也没关系，下一次打卡就是新的开始。</small></div><div class="habit-week-dots">${week.map(d=>`<span class="${logs.some(l=>(l.log_date||l.created_at?.slice(0,10))===d)?'has-log':''}" title="${d}">${new Date(d+'T00:00:00').toLocaleDateString('zh-CN',{weekday:'narrow'})}</span>`).join('')}</div></section><div class="page-intro"><p>给习惯一点空间，让它慢慢长成生活的一部分。</p><button class="primary" data-add-module="habits">＋ 新建习惯</button></div><div class="record-list">${habits.map(h=>{const done=logs.some(l=>l.habit_id===h.id&&(l.log_date||l.created_at?.slice(0,10))===today);const count=logs.filter(l=>l.habit_id===h.id).length;const days=week.map(d=>logs.some(l=>l.habit_id===h.id&&(l.log_date||l.created_at?.slice(0,10))===d));return `<article class="record-card habit-record-card"><div class="record-dot">🌷</div><div class="record-body"><b>${esc(h.title)}</b><p>${esc(h.description||'慢慢坚持，不必着急')} · 累计 ${count} 次</p><div class="habit-mini-week">${days.map((v,i)=>`<i class="${v?'done':''}" title="${week[i]}"></i>`).join('')}</div></div>${done?'<span class="pill warm-pill">今天已经照顾过这颗小芽 ✿</span>':`<button class="secondary warm-action" data-habit-check="${h.id}">今日打卡 🌱</button>`}<button class="icon-btn danger" data-delete="habits" data-id="${h.id}">×</button></article>`}).join('')||'<div class="empty large">🪴 添加一个小习惯，例如每日复习、散步或阅读。每一株小芽都有自己的节奏。</div>'}</div>`;
 }
 return `${tabsHtml([['tasks','任务清单'],['habits','习惯花园']],taskTab,'task-tab')}${body}${moduleFormHtml()}`;
}
function renderResearchPage(){
 const projects=state.research_projects||[];let body='';
 if(researchTab==='projects')body=`<section class="warm-progress-card"><div class="warm-progress-copy"><span>🔬 探索与发现</span><b>研究的每一步都值得被记录。</b><small>${projects.length?`你正在收藏 ${projects.length} 个研究项目的探索过程。`:'先建立一个项目，把好奇心安放下来。'}</small></div><div class="research-orbit">✧</div></section><div class="page-intro"><p>不只看最终结果，也记录每一次尝试和进展。</p><button class="primary" data-add-module="research_projects">＋ 新建项目</button></div><div class="record-list">${projects.map(x=>`<article class="record-card research-record-card"><div class="record-dot">🔬</div><div class="record-body"><b>${esc(x.title)}</b><p>${x.status==='completed'?'已完成':x.status==='paused'?'暂时休整':'正在探索'} · ${esc(x.description||'每一步都算数')}</p><div class="research-progress"><i style="width:${Math.max(0,Math.min(100,Number(x.progress)||0))}%"></i></div><small class="research-progress-label">${Number(x.progress)||0}% · ${x.status==='paused'?'等你准备好再继续':'稳稳向前'}</small></div><button class="icon-btn danger" data-delete="research_projects" data-id="${x.id}">×</button></article>`).join('')||'<div class="empty large">🌱 还没有科研项目。先建立一个小小的研究档案吧。</div>'}</div>`;
 if(researchTab==='logs')body=`<div class="page-intro"><p>实验、分析、讨论和写作，都是研究旅程的一部分。</p><button class="primary" data-add-module="research_logs">＋ 写科研日志</button></div><div class="record-list">${state.research_logs.map(x=>itemCard('📝',x.title,`${x.log_date||''} · ${x.stage||'研究记录'} · ${x.content||''}`,`<button class="icon-btn danger" data-delete="research_logs" data-id="${x.id}">×</button>`)).join('')||'<div class="empty large">📝 写下今天的一点发现，即使还没有结论也没关系。</div>'}</div>`;
 if(researchTab==='references')body=`<div class="page-intro"><p>把读过的论文、灵感和以后想看的内容收进自己的小书架。</p><button class="primary" data-add-module="research_references">＋ 添加文献</button></div><div class="record-list">${state.research_references.map(x=>itemCard('📚',x.title,`${x.authors||'作者未录'} · ${x.journal||'来源未录'} · ${x.year||''} ${x.doi?'· DOI '+x.doi:''} ${x.notes?'· '+x.notes:''}`,`${x.url?`<a class="text-btn" href="${esc(x.url)}" target="_blank" rel="noopener">打开原文 ↗</a>`:''}<button class="icon-btn danger" data-delete="research_references" data-id="${x.id}">×</button>`)).join('')||'<div class="empty large">📖 把读过或准备阅读的论文放进这里，慢慢搭建自己的研究书架。</div>'}</div>`;
 return `${tabsHtml([['projects','项目花园'],['logs','研究手记'],['references','文献书架']],researchTab,'research-tab')}${body}${moduleFormHtml()}`;
}
function renderLovePage(){const sets={moments:['回忆','love_moments','love_moments','title',x=>`${fmtDate(x.happened_at)} · ${x.location_name||'地点未记录'} · ${x.story||''}`,'♡'],places:['地点','love_places','love_places','name',x=>`${x.address||''} · ${x.visited_at||''} · ${x.notes||''}`,'⌖'],anniversaries:['纪念日','love_anniversaries','love_anniversaries','title',x=>`${x.anniversary_date||''} · ${x.notes||''}`,'◷'],ideas:['约会灵感','date_ideas','date_ideas','title',x=>`${x.category||''} · ${x.estimated_cost||''} · ${x.notes||''}`,'✧'],plans:['约会计划','date_plans','date_plans','title',x=>`${x.plan_date||''} · ${x.location||''} · ${x.status||''} · ${x.details||''}`,'♡'],wishlist:['共同愿望','love_wishlist','love_wishlist','title',x=>`${x.target_date||''} · ${x.status||'想做'} · ${x.notes||''}`,'☆']};const [label,table,,field,desc,icon]=sets[loveTab];const rows=state[table]||[];const mapPanel=loveTab==='places'?`<section class="panel love-map-panel"><div class="section-head"><div><p class="eyebrow">OUR LITTLE WORLD</p><h3>一起走过的地图</h3><p class="muted">把去过的地方搜出来，让每一段回忆在地图上留下一个标记。</p></div><span class="pill">${rows.filter(x=>x.latitude!=null&&x.longitude!=null).length} 个地图标记</span></div><div id="lovePlacesMap" class="love-places-map" role="application" aria-label="一起去过的地方地图"></div><p class="map-hint">地图服务由高德地图提供。旧地点记录会保留，原有坐标会自动转换后显示。</p></section>`:'';return `${tabsHtml([['moments','回忆'],['places','一起去过的地方'],['anniversaries','纪念日'],['ideas','约会灵感'],['plans','约会计划'],['wishlist','共同愿望']],loveTab,'love-tab')}<div class="page-intro"><p>把值得记住的人、日子、地点和期待慢慢收集起来。</p><button class="primary" data-add-module="${table}">＋ 新增${label}</button></div>${mapPanel}<div class="record-list">${rows.map(x=>itemCard(icon,x[field],desc(x),`${x.latitude!=null&&x.longitude!=null?'<span class="pill">已定位</span>':''}${x.url?`<a class="text-btn" href="${esc(x.url)}" target="_blank" rel="noopener">查看 ↗</a>`:''}<button class="icon-btn danger" data-delete="${table}" data-id="${x.id}">×</button>`)).join('')||`<div class="empty large">${label}还没有记录。可以从第一条开始，慢慢丰富这本纪念册。</div>`}</div>${moduleFormHtml()}`}

let lovePlacesMapInstance=null,lovePlacePickerMap=null,lovePlacePickerMarker=null,lovePlaceSearchInstance=null,lovePlaceGeocoder=null;
function loadAMap(){
 if(window.AMap)return Promise.resolve(window.AMap);
 if(amapLoaderPromise)return amapLoaderPromise;
 if(!AMAP_KEY||AMAP_KEY.includes('请填写')||!AMAP_SECURITY_CODE||AMAP_SECURITY_CODE.includes('请填写')){
  return Promise.reject(new Error('请先在 app.js 顶部填写高德地图 Key 和安全密钥。'));
 }
 amapLoaderPromise=new Promise((resolve,reject)=>{
  window._AMapSecurityConfig={securityJsCode:AMAP_SECURITY_CODE};
  const script=document.createElement('script');
  script.src=`https://webapi.amap.com/maps?v=2.0&key=${encodeURIComponent(AMAP_KEY)}&plugin=AMap.PlaceSearch,AMap.Geocoder`;
  script.async=true;
  script.onload=()=>window.AMap?resolve(window.AMap):reject(new Error('高德地图 SDK 加载失败'));
  script.onerror=()=>reject(new Error('无法连接高德地图服务，请检查网络或域名白名单'));
  document.head.appendChild(script);
 });
 return amapLoaderPromise;
}
// 旧版 Nominatim 保存的是 WGS-84；高德地图使用 GCJ-02。仅在显示旧坐标时转换，不改写数据库。
function wgs84ToGcj02(lat,lon){
 const a=6378245.0,ee=0.00669342162296594323;
 if(lon<72.004||lon>137.8347||lat<0.8293||lat>55.8271)return [lat,lon];
 const transformLat=(x,y)=>{let r=-100+2*x+3*y+0.2*y*y+0.1*x*y+0.2*Math.sqrt(Math.abs(x));r+=(20*Math.sin(6*x*Math.PI)+20*Math.sin(2*x*Math.PI))*2/3;r+=(20*Math.sin(y*Math.PI)+40*Math.sin(y/3*Math.PI))*2/3;r+=(160*Math.sin(y/12*Math.PI)+320*Math.sin(y*Math.PI/30))*2/3;return r};
 const transformLon=(x,y)=>{let r=300+x+2*y+0.1*x*x+0.1*x*y+0.1*Math.sqrt(Math.abs(x));r+=(20*Math.sin(6*x*Math.PI)+20*Math.sin(2*x*Math.PI))*2/3;r+=(20*Math.sin(x*Math.PI)+40*Math.sin(x/3*Math.PI))*2/3;r+=(150*Math.sin(x/12*Math.PI)+300*Math.sin(x/30*Math.PI))*2/3;return r};
 let dLat=transformLat(lon-105,lat-35),dLon=transformLon(lon-105,lat-35),rad=lat/180*Math.PI,magic=Math.sin(rad);magic=1-ee*magic*magic;const sqrt=Math.sqrt(magic);dLat=dLat*180/((a*(1-ee))/(magic*sqrt)*Math.PI);dLon=dLon*180/(a/sqrt*Math.cos(rad)*Math.PI);return [lat+dLat,lon+dLon];
}
function gcj02ToWgs84(lat,lon){
 let wgsLat=Number(lat),wgsLon=Number(lon);
 for(let i=0;i<6;i++){const [convertedLat,convertedLon]=wgs84ToGcj02(wgsLat,wgsLon);wgsLat+=Number(lat)-convertedLat;wgsLon+=Number(lon)-convertedLon;}
 return [wgsLat,wgsLon];
}
function showMapError(el,error){if(el)el.innerHTML=`<div class="map-unavailable">${esc(error?.message||'高德地图暂时无法加载')}<br><small>请检查 Key、安全密钥及高德控制台中的域名白名单。</small></div>`}
async function initLovePlacesMap(){
 const el=$('#lovePlacesMap');if(!el||loveTab!=='places')return;
 try{
  const AMap=await loadAMap();if(!el.isConnected)return;
  if(lovePlacesMapInstance){lovePlacesMapInstance.destroy();lovePlacesMapInstance=null}
  const located=(state.love_places||[]).filter(x=>x.latitude!=null&&x.longitude!=null&&Number.isFinite(Number(x.latitude))&&Number.isFinite(Number(x.longitude)));
  lovePlacesMapInstance=new AMap.Map(el,{zoom:5,center:[113.26,23.13],viewMode:'2D',mapStyle:'amap://styles/normal'});
  const markers=[];
  located.forEach(x=>{
   const [lat,lon]=wgs84ToGcj02(Number(x.latitude),Number(x.longitude));
   const marker=new AMap.Marker({position:[lon,lat],title:x.name||'未命名地点'});
   marker.setMap(lovePlacesMapInstance);
   const info=new AMap.InfoWindow({content:`<div style="min-width:160px"><b>${esc(x.name||'未命名地点')}</b><p>${esc(x.address||'')}</p><small>${esc(x.visited_at||'')}${x.notes?' · '+esc(x.notes):''}</small></div>`,offset:new AMap.Pixel(0,-30)});
   marker.on('click',()=>info.open(lovePlacesMapInstance,marker.getPosition()));markers.push(marker);
  });
  if(markers.length)lovePlacesMapInstance.setFitView(markers,false,[50,50,50,50],13);
  setTimeout(()=>lovePlacesMapInstance&&lovePlacesMapInstance.resize(),180);
 }catch(error){showMapError(el,error)}
}
async function initLovePlacePicker(){
 const el=$('#lovePlacePickerMap');if(!el)return;
 try{
  const AMap=await loadAMap();if(!el.isConnected)return;
  if(lovePlacePickerMap){lovePlacePickerMap.destroy();lovePlacePickerMap=null;lovePlacePickerMarker=null}
  lovePlacePickerMap=new AMap.Map(el,{zoom:11,center:[113.26,23.13],viewMode:'2D',mapStyle:'amap://styles/normal'});
  lovePlaceGeocoder=new AMap.Geocoder({city:'全国'});
  lovePlaceSearchInstance=new AMap.PlaceSearch({pageSize:6,pageIndex:1,city:'全国',citylimit:false,extensions:'all'});
  lovePlacePickerMap.on('click',e=>{const lng=e.lnglat.getLng(),lat=e.lnglat.getLat();setLovePlaceCoordinates(lat,lng);reverseLovePlace(lat,lng)});
  setTimeout(()=>lovePlacePickerMap&&lovePlacePickerMap.resize(),220);
 }catch(error){showMapError(el,error);const status=$('#lovePlaceSearchStatus');if(status)status.textContent=error.message}
}
function setLovePlaceCoordinates(lat,lon){
 // 地图交互坐标为 GCJ-02；统一转换回 WGS-84 存库，确保旧地点和新地点都能按同一规则显示。
 const [storeLat,storeLon]=gcj02ToWgs84(Number(lat),Number(lon));
 const latInput=$('#lovePlaceLatitude'),lonInput=$('#lovePlaceLongitude'),hint=$('#lovePlaceCoordsHint');
 if(latInput)latInput.value=String(storeLat);if(lonInput)lonInput.value=String(storeLon);if(hint)hint.textContent=`已定位 · ${Number(lat).toFixed(5)}, ${Number(lon).toFixed(5)}`;
 if(lovePlacePickerMap&&window.AMap){const pos=[Number(lon),Number(lat)];if(lovePlacePickerMarker)lovePlacePickerMarker.setPosition(pos);else{lovePlacePickerMarker=new AMap.Marker({position:pos});lovePlacePickerMap.add(lovePlacePickerMarker)}lovePlacePickerMap.setZoomAndCenter(16,pos)}
}
async function searchLovePlace(){
 const q=$('#lovePlaceSearch')?.value.trim();if(!q)return toast('先输入地点名称或地址');
 const status=$('#lovePlaceSearchStatus'),results=$('#lovePlaceSearchResults'),btn=$('#lovePlaceSearchBtn');status.textContent='正在通过高德搜索地点…';results.innerHTML='';btn.disabled=true;
 try{
  const AMap=await loadAMap();if(!lovePlaceSearchInstance)lovePlaceSearchInstance=new AMap.PlaceSearch({pageSize:6,pageIndex:1,city:'全国',citylimit:false,extensions:'all'});
  lovePlaceSearchInstance.search(q,(stateName,result)=>{
   btn.disabled=false;
   if(stateName!=='complete'||!result?.poiList?.pois?.length){status.textContent='没有找到结果。试试更完整的地点名称，或直接在下方地图上点选。';return}
   const pois=result.poiList.pois;status.textContent='请选择正确的地点：';
   results.innerHTML=pois.map((p)=>{const loc=p.location;if(!loc)return '';const place={name:p.name||q,address:[p.pname,p.cityname,p.adname,p.address].filter(Boolean).join(''),lat:Number(loc.lat),lon:Number(loc.lng)};return `<button type="button" class="place-search-result" data-place-result="${encodeURIComponent(JSON.stringify(place))}"><b>${esc(place.name)}</b><small>${esc(place.address||'地址暂无')}</small></button>`}).join('')||'<small>没有可用的定位结果，请尝试其他关键词。</small>';
  });
 }catch(error){btn.disabled=false;status.textContent=error.message}
}
function selectLovePlace(place){
 const name=$('#lovePlaceName'),address=$('#lovePlaceAddress'),status=$('#lovePlaceSearchStatus'),results=$('#lovePlaceSearchResults');
 if(name)name.value=name.value.trim()||place.name;if(address)address.value=place.address||'';setLovePlaceCoordinates(place.lat,place.lon);if(status)status.textContent='地点已选中，可以保存这段回忆。';if(results)results.innerHTML='';
}
async function reverseLovePlace(lat,lon){
 const status=$('#lovePlaceSearchStatus');if(status)status.textContent='正在获取附近地址…';
 try{const AMap=await loadAMap();if(!lovePlaceGeocoder)lovePlaceGeocoder=new AMap.Geocoder({city:'全国'});lovePlaceGeocoder.getAddress([Number(lon),Number(lat)],(stateName,result)=>{if(stateName==='complete'&&result?.regeocode?.formattedAddress){const address=$('#lovePlaceAddress');if(address)address.value=result.regeocode.formattedAddress;if(status)status.textContent='地图位置已选中，可以保存。'}else if(status)status.textContent='位置已选中；地址可手动补充。'});}catch{if(status)status.textContent='位置已选中；地址可手动补充。'}
}
async function updateTaskStatus(id,status){const {error}=await supabase.from('tasks').update({status}).eq('id',id);if(error)return toast(error.message);await loadAll();toast(status==='completed'?'🌷 做得好，这一步已经被好好收藏。':'已把任务放回清单，按自己的节奏来。')}
async function checkHabit(id){const today=new Date().toISOString().slice(0,10);try{await saveRow('habit_logs',{habit_id:id,log_date:today,count:1});}catch(e){if(String(e.message).includes('duplicate'))toast('今天已经打卡');else toast(e.message)}}


// Life & Memories: personal-only records with private Supabase Storage photos.
function localDate(d=new Date()){const x=new Date(d.getTime()-d.getTimezoneOffset()*60000);return x.toISOString().slice(0,10)}
let memoryPhotoUrls={};
function lifePhotoUrl(path){return memoryPhotoUrls[path]||''}
function renderLifePage(){
 const memories=state.memory_entries||[], moods=state.daily_moods||[];
 const today=localDate(), mood=moods.find(x=>x.mood_date===today);
 const year=new Date().getFullYear();
 const days=new Set([...memories.map(x=>(x.memory_date||x.created_at||'').slice(0,10)),...moods.map(x=>x.mood_date),...(state.love_moments||[]).map(x=>(x.happened_at||'').slice(0,10))].filter(Boolean));
 const monthLabels=['1月','2月','3月','4月','5月','6月','7月','8月','9月','10月','11月','12月'];
 const heat=Array.from({length:365},(_,i)=>{const d=new Date(year,0,1+i);const key=localDate(d);const count=[...memories.filter(x=>(x.memory_date||'').slice(0,10)===key),...moods.filter(x=>x.mood_date===key),...(state.love_moments||[]).filter(x=>(x.happened_at||'').slice(0,10)===key)].length;return `<button class="life-heat-cell lv${Math.min(4,count)}" title="${key} · ${count} 条记录" data-heat-date="${key}" aria-label="${key} ${count}条记录"></button>`}).join('');
 const recent=memories.slice(0,6);
 const photos=memories.flatMap(m=>(m.photos||[]).map(p=>({memory:m,path:p})));
 const body=lifeTab==='memories'?`
  <section class="life-welcome"><div class="life-welcome-copy"><span class="life-sticker">♡ 今日份的小小收藏</span><h2>把平凡的日子，收进温柔的时光里。</h2><p>一张照片、一句话、一个地点，都值得被好好记住。</p><div class="life-welcome-actions"><button class="life-chip" data-life-tab="mood">☁ 记录心情</button><button class="life-chip" data-life-tab="heatmap">✿ 看看生活轨迹</button></div></div><div class="life-welcome-art" aria-hidden="true"><span>🌷</span><i>✦</i><b>♡</b></div></section>
  <section class="panel life-compose"><div class="section-head"><div><p class="eyebrow">A MOMENT TO KEEP</p><h3>留住今天 <span class="life-heading-flower">✿</span></h3><p class="muted">文字、照片和日期，组成一段只属于你的记忆。</p></div><span class="life-soft-count">已收藏 ${memories.length} 段时光</span></div>
  <form id="memoryForm" class="life-form"><label>记忆标题<input name="title" maxlength="100" required placeholder="例如：一个很舒服的周末"/></label>
  <label>发生日期<input name="memory_date" type="date" value="${today}" required/></label>
  <label>地点（选填）<input name="location_name" placeholder="在哪里发生的？"/></label>
  <label>记忆内容<textarea name="story" rows="4" placeholder="写下当时的细节、感受，或以后想重新记起的事情……"></textarea></label>
  <label>照片（可多选）<input id="memoryPhotos" name="photos" type="file" accept="image/*" multiple /></label>
  <p class="muted tiny">照片会保存到你的私人云端空间，只有当前账号可以查看。建议每条记忆最多选择 10 张。</p>
  <div id="memoryPhotoPreview" class="memory-preview"></div>
  <button class="primary" type="submit" id="saveMemoryBtn">保存记忆与照片</button></form></section>
  <div class="section-head life-list-head"><div><p class="eyebrow">YOUR ARCHIVE</p><h3>记忆时间轴</h3><p class="muted">慢慢翻阅，重新遇见那些闪闪发光的瞬间。</p></div><span class="life-soft-count">${memories.length} 条记忆</span></div>
  <div class="memory-filter-bar"><label class="memory-search">⌕ <input id="memorySearch" type="search" placeholder="找一找某段回忆…"/></label><div class="memory-filter-buttons"><button class="memory-filter active" data-memory-filter="all">全部</button><button class="memory-filter" data-memory-filter="photos">有照片</button><button class="memory-filter" data-memory-filter="words">文字</button></div></div>
  <div class="memory-timeline" id="memoryTimeline">${memories.map(m=>`<article class="memory-card" data-memory-card data-memory-title="${esc([m.title,m.location_name,m.story].filter(Boolean).join(' ').toLowerCase())}" data-memory-photos="${(m.photos||[]).length? 'yes':'no'}"><div class="memory-card-head"><div><small>${esc(m.memory_date||'日期未记录')}</small><h3>${esc(m.title)}</h3></div><button class="icon-btn danger" data-memory-delete="${m.id}" aria-label="删除记忆">×</button></div>${m.location_name?`<p class="muted">⌖ ${esc(m.location_name)}</p>`:''}${m.story?`<p class="memory-story">${esc(m.story)}</p>`:''}${(m.photos||[]).length?`<div class="memory-photo-grid">${(m.photos||[]).map(path=>lifePhotoUrl(path)?`<img src="${lifePhotoUrl(path)}" alt="记忆照片" loading="lazy"/>`:`<div class="photo-pending">照片加载中</div>`).join('')}</div>`:''}</article>`).join('')||'<div class="empty large">还没有记忆。上传第一张照片，开始建立自己的生活档案。</div>'}</div>`
 :lifeTab==='heatmap'?`<section class="panel"><div class="section-head"><div><p class="eyebrow">YOUR YEAR IN PIXELS</p><h3>${year} 年人生热力图</h3><p class="muted">记录不是为了给生活打分，而是让值得记住的日子留下痕迹。</p></div><span class="pill">${days.size} 个有记录的日期</span></div><div class="life-heat-wrap"><div class="life-months">${monthLabels.map(x=>`<span>${x}</span>`).join('')}</div><div class="life-heat-grid">${heat}</div><div class="life-legend"><span>少</span>${[0,1,2,3,4].map(i=>`<i class="lv${i}"></i>`).join('')}<span>多</span></div></div><div id="heatDayDetail" class="heat-detail muted">点击任意日期，查看那一天留下的记录。</div></section>`
 :lifeTab==='mood'?`<section class="life-mood-intro"><span>☁️</span><div><b>天气会变化，心情也一样。</b><small>不用强迫自己一直晴朗，真实的感受都值得被温柔接住。</small></div></section><section class="panel life-mood-panel"><p class="eyebrow">DAILY WEATHER</p><h3>今天的情绪天气</h3><p class="muted">不需要解释得很完整，给今天一个天气就好。</p><form id="moodForm" class="life-form"><label>日期<input type="date" name="mood_date" value="${today}" required/></label><label>今天的天气<select name="weather"><option value="sunny">☀ 晴朗</option><option value="cloudy">☁ 多云</option><option value="overcast">🌥 阴天</option><option value="rain">☂ 小雨</option><option value="storm">⚡ 雷雨</option></select></label><label>心情程度（1–5）<span class="mood-range-value" id="moodRangeValue">${mood?.mood_score||3} / 5</span><input id="moodScoreRange" type="range" name="mood_score" min="1" max="5" value="${mood?.mood_score||3}" /></label><label>今天的关键词<input name="tags" placeholder="例如：满足、疲惫、期待"/></label><label>想对今天说的话<textarea name="note" rows="3" placeholder="今天发生了什么？"></textarea></label><button class="primary" type="submit">保存今日天气</button></form></section><section class="panel"><h3>最近的情绪天气</h3><div class="mood-history">${moods.slice(0,14).map(x=>`<div class="mood-row"><span>${({sunny:'☀',cloudy:'☁',overcast:'🌥',rain:'☂',storm:'⚡'})[x.weather]||'☁'}</span><b>${esc(x.mood_date)}</b><span>${esc(x.tags||'')}</span><small>${x.mood_score||3}/5</small></div>`).join('')||'<div class="empty">记录几天后，这里会出现你的情绪天气。</div>'}</div></section>`
 :lifeTab==='report'?`<section class="panel annual-report"><p class="eyebrow">YOUR YEAR, YOUR STORY</p><h2>${year} · 年度人生报告</h2><p class="muted">这一年不只有完成了什么，也有认真生活过的每一天。</p><div class="stats-grid">${stat('记忆数量',memories.filter(x=>(x.memory_date||'').startsWith(String(year))).length,'保存下来的瞬间','♡')}${stat('照片数量',memories.filter(x=>(x.memory_date||'').startsWith(String(year))).reduce((n,x)=>n+(x.photos||[]).length,0),'留住的画面','▧')}${stat('情绪记录',moods.filter(x=>(x.mood_date||'').startsWith(String(year))).length,'记录过的天气','☁')}${stat('恋爱回忆',(state.love_moments||[]).filter(x=>(x.happened_at||'').startsWith(String(year))).length,'一起经历的日子','♡')}</div><h3>这一年的照片</h3><div class="memory-photo-grid report-photos">${photos.filter(x=>(x.memory.memory_date||'').startsWith(String(year))).map(x=>lifePhotoUrl(x.path)?`<img src="${lifePhotoUrl(x.path)}" alt="年度记忆照片" loading="lazy"/>`:'').join('')||'<p class="muted">今年的照片会出现在这里。</p>'}</div><button class="secondary" id="printAnnualReport">打印 / 保存年度报告</button></section>`
  :`<section class="universe-hero"><p class="eyebrow">YOUR PERSONAL UNIVERSE</p><h2>每一段经历，都是一颗星。</h2><p>生活、回忆、情绪与成长，慢慢组成属于你的宇宙。</p><div class="universe-orbit"><div class="universe-core">D<span>·</span></div><button class="planet planet-memory" data-life-tab="memories">记忆</button><button class="planet planet-mood" data-life-tab="mood">情绪</button><button class="planet planet-heat" data-life-tab="heatmap">轨迹</button><button class="planet planet-report" data-life-tab="report">年度</button></div></section><div class="stats-grid">${stat('记忆',memories.length,'属于你的瞬间','♡')}${stat('照片',memories.reduce((n,x)=>n+(x.photos||[]).length,0),'云端珍藏','▧')}${stat('心情天气',moods.length,'认真感受每一天','☁')}${stat('有记录的日期',days.size,'生活留下的痕迹','✦')}</div><section class="panel"><div class="section-head"><div><p class="eyebrow">RECENT MEMORIES</p><h3>最近的记忆</h3></div><button class="text-btn" data-life-tab="memories">全部记忆 →</button></div>${recent.map(m=>`<div class="list-row"><div class="row-symbol">♡</div><div class="row-main"><b>${esc(m.title)}</b><small>${esc(m.memory_date||'')}</small></div></div>`).join('')||'<div class="empty">从一条记忆开始，慢慢点亮你的生活宇宙。</div>'}</section>`;
 return `${tabsHtml([['universe','人生宇宙'],['memories','记忆相册'],['heatmap','人生热力图'],['mood','情绪天气'],['report','年度报告']],lifeTab,'life-tab')}<div class="life-space">${body}</div>`;
}
function formatBytes(bytes){if(!bytes)return '0 B';const units=['B','KB','MB','GB','TB'];let n=bytes,i=0;while(n>=1024&&i<units.length-1){n/=1024;i++}return `${n.toFixed(i===0?0:2)} ${units[i]}`}
function renderStoragePage(){
 const quota=Math.max(.1,Math.min(10000,Number(storageQuotaGB)||1))*1024**3, used=storageInfo.usedBytes||0, pct=Math.min(100,used/quota*100), files=storageInfo.files||[];
 const rows=files.slice().sort((a,b)=>(b.size||0)-(a.size||0)).map(f=>`<div class="storage-file-row"><div class="storage-file-icon">▧</div><div class="storage-file-main"><b>${esc(f.name)}</b><small>${esc(f.memoryTitle||'未关联的文件')} · ${f.createdAt?fmtDate(f.createdAt):'时间未知'}</small></div><strong>${formatBytes(f.size||0)}</strong><button class="icon-btn danger" data-storage-delete="${esc(f.path)}" aria-label="删除照片">×</button></div>`).join('');
 return `<section class="panel storage-overview"><div class="section-head"><div><p class="eyebrow">CLOUD STORAGE</p><h3>照片云端空间</h3><p class="muted">统计你的私有 dayone-memories Bucket，数据来自 Supabase Storage。</p></div><button class="secondary" id="refreshStorageBtn" ${storageInfo.loading?'disabled':''}>${storageInfo.loading?'正在扫描…':'↻ 刷新统计'}</button></div>
 <div class="storage-usage-numbers"><div><strong>${formatBytes(used)}</strong><small>已使用</small></div><div><strong>${formatBytes(Math.max(0,quota-used))}</strong><small>估算剩余</small></div><div><strong>${files.length}</strong><small>照片文件</small></div></div>
 <div class="storage-progress-track"><div class="storage-progress-fill ${pct>=95?'critical':pct>=80?'warning':''}" style="width:${pct.toFixed(2)}%"></div></div><div class="storage-progress-caption"><span>${pct.toFixed(1)}% 已使用</span><span>当前额度参考：${formatBytes(quota)}</span></div>
 <label class="storage-quota-setting">空间额度参考（GB）<input id="storageQuotaInput" type="number" min="0.1" max="10000" step="0.1" value="${Number(storageQuotaGB)||1}"/><small>默认按 Supabase Free 的 1 GB 显示。若你升级了套餐，可在这里调整显示额度；这不会修改 Supabase 实际套餐或限制。</small></label>
 ${storageInfo.lastScanned?`<p class="muted tiny">最近扫描：${fmtDate(storageInfo.lastScanned)}</p>`:''}${storageInfo.error?`<p class="storage-error">扫描失败：${esc(storageInfo.error)}</p>`:''}</section>
 <section class="panel"><div class="section-head"><div><p class="eyebrow">YOUR FILES</p><h3>照片文件管理</h3><p class="muted">按文件大小排列，删除单张照片会同步更新对应记忆记录。</p></div><span class="pill">${files.length} 个文件</span></div><div class="storage-file-list">${rows||'<div class="empty">暂时没有扫描到照片文件。点击刷新统计重新扫描。</div>'}</div></section>
 <section class="panel storage-notes"><h3>空间管理说明</h3><ul><li>这里统计的是 DayOne 生活记忆照片 Bucket，不代表 Supabase 项目内所有数据库或其他 Bucket 的总占用。</li><li>删除照片会同时从云端 Storage 和对应记忆记录中移除，操作不可撤销。</li><li>已使用空间可能不会在 Supabase 后台瞬间刷新，最终以 Supabase Dashboard 为准。</li></ul></section>`;
}
async function scanMemoryStorage(){
 if(!user||storageInfo.loading)return;storageInfo.loading=true;storageInfo.error=null;if(currentPage==='account'&&accountTab==='storage')renderPage();
 try{
  const bucket=supabase.storage.from('dayone-memories');const all=[];const walk=async(path,depth=0)=>{if(depth>5)return;let offset=0;while(true){const {data,error}=await bucket.list(path,{limit:1000,offset,sortBy:{column:'name',order:'asc'}});if(error)throw error;const entries=data||[];for(const item of entries){const full=path?`${path}/${item.name}`:item.name;if(item.id&&item.metadata){all.push({path:full,name:item.name,size:Number(item.metadata.size||0),createdAt:item.created_at||item.updated_at||null,mime:item.metadata.mimetype||''})}else{await walk(full,depth+1)}}if(entries.length<1000)break;offset+=entries.length;}};
  await walk(user.id);const refs=new Map();for(const m of state.memory_entries||[])for(const path of m.photos||[])refs.set(path,m.title||'未命名记忆');storageInfo.files=all.map(f=>({...f,memoryTitle:refs.get(f.path)||'未关联的文件'}));storageInfo.usedBytes=all.reduce((n,f)=>n+f.size,0);storageInfo.lastScanned=new Date().toISOString();
 }catch(err){storageInfo.error=err.message||String(err)}finally{storageInfo.loading=false;if(currentPage==='account'&&accountTab==='storage')renderPage()}
}
async function deleteStoragePhoto(path){
 const file=storageInfo.files.find(x=>x.path===path);if(!file)return;if(!confirm(`确定永久删除这张照片吗？\n${file.name}\n${formatBytes(file.size)}`))return;
 const {error}=await supabase.storage.from('dayone-memories').remove([path]);if(error)return toast(`删除失败：${error.message}`);
 const memory=(state.memory_entries||[]).find(m=>(m.photos||[]).includes(path));if(memory){const next=(memory.photos||[]).filter(x=>x!==path);const upd=await supabase.from('memory_entries').update({photos:next}).eq('id',memory.id).eq('user_id',user.id);if(upd.error){toast(`照片已从云端删除，但记忆记录更新失败：${upd.error.message}`);return}}
 await loadAll();await scanMemoryStorage();toast('照片已删除，云端空间已释放');
}
function bindLifePage(){
 $$('[data-life-tab]').forEach(b=>b.onclick=()=>{lifeTab=b.dataset.lifeTab;renderPage()});
 const applyMemoryFilters=()=>{const q=($('#memorySearch')?.value||'').trim().toLowerCase();const mode=$('.memory-filter.active')?.dataset.memoryFilter||'all';$$('[data-memory-card]').forEach(card=>{const matchesText=(card.dataset.memoryTitle||'').includes(q);const matchesMode=mode==='all'||(mode==='photos'?card.dataset.memoryPhotos==='yes':card.dataset.memoryPhotos==='no');card.hidden=!(matchesText&&matchesMode)});};
 $('#memorySearch')?.addEventListener('input',applyMemoryFilters);
 $$('.memory-filter').forEach(b=>b.onclick=()=>{$$('.memory-filter').forEach(x=>x.classList.toggle('active',x===b));applyMemoryFilters()});
 $('#moodScoreRange')?.addEventListener('input',e=>{const out=$('#moodRangeValue');if(out)out.textContent=`${e.target.value} / 5`});
 $('#memoryPhotos')?.addEventListener('change',e=>{const files=[...e.target.files||[]].slice(0,10);const box=$('#memoryPhotoPreview');if(box)box.innerHTML=files.map(f=>`<div class="preview-thumb"><img src="${URL.createObjectURL(f)}" alt="待上传照片"/><small>${esc(f.name)}</small></div>`).join('');if(e.target.files.length>10)toast('每条记忆最多选择 10 张照片')});
 $('#memoryForm')?.addEventListener('submit',saveMemoryEntry);
 $('#moodForm')?.addEventListener('submit',saveDailyMood);
 $$('[data-memory-delete]').forEach(b=>b.onclick=()=>deleteMemoryEntry(b.dataset.memoryDelete));
 $$('[data-heat-date]').forEach(b=>b.onclick=()=>{const d=b.dataset.heatDate;const m=state.memory_entries.filter(x=>(x.memory_date||'').slice(0,10)===d);const mood=state.daily_moods.find(x=>x.mood_date===d);const love=state.love_moments.filter(x=>(x.happened_at||'').slice(0,10)===d);$('#heatDayDetail').innerHTML=`<b>${d}</b><p>${[...m.map(x=>esc(x.title)),...love.map(x=>esc(x.title)),...(mood?[`情绪：${esc(mood.weather||'已记录')}`]:[])].join(' · ')||'这一天暂时没有记录。'}</p>`});
 $('#printAnnualReport')?.addEventListener('click',()=>window.print());
}
async function saveMemoryEntry(e){
 e.preventDefault();const form=e.currentTarget,btn=$('#saveMemoryBtn');btn.disabled=true;btn.textContent='正在保存…';
 try{
  const fd=new FormData(form),files=[...(fd.getAll('photos')||[])].filter(x=>x instanceof File&&x.size>0).slice(0,10);
  for(const f of files){if(!f.type.startsWith('image/'))throw new Error(`${f.name} 不是图片文件`);if(f.size>15*1024*1024)throw new Error(`${f.name} 超过 15MB，请先压缩照片`)}
  const payload={title:String(fd.get('title')||'').trim(),memory_date:fd.get('memory_date'),location_name:String(fd.get('location_name')||'').trim(),story:String(fd.get('story')||'').trim(),photos:[]};
  const {data,error}=await supabase.from('memory_entries').insert({...payload,user_id:user.id}).select().single();if(error)throw error;
  const paths=[];
  for(let i=0;i<files.length;i++){const f=files[i];if(!f.type.startsWith('image/'))continue;const ext=(f.name.split('.').pop()||'jpg').toLowerCase().replace(/[^a-z0-9]/g,'')||'jpg';const path=`${user.id}/${data.id}/${Date.now()}-${i}.${ext}`;const up=await supabase.storage.from('dayone-memories').upload(path,f,{contentType:f.type,upsert:false});if(up.error)throw up.error;paths.push(path)}
  const upd=await supabase.from('memory_entries').update({photos:paths}).eq('id',data.id).eq('user_id',user.id);if(upd.error)throw upd.error;
  form.reset();await loadAll();toast('记忆已保存，照片已同步到云端');
 }catch(err){toast(`保存失败：${err.message}`)}finally{btn.disabled=false;btn.textContent='保存记忆与照片'}
}
async function saveDailyMood(e){
 e.preventDefault();const fd=new FormData(e.currentTarget);const payload={mood_date:fd.get('mood_date'),weather:fd.get('weather'),mood_score:Number(fd.get('mood_score')),tags:String(fd.get('tags')||'').trim(),note:String(fd.get('note')||'').trim(),user_id:user.id};
 const {error}=await supabase.from('daily_moods').upsert(payload,{onConflict:'user_id,mood_date'});if(error)return toast(error.message);await loadAll();toast('今日情绪天气已保存');
}
async function deleteMemoryEntry(id){
 if(!confirm('确定删除这条记忆及其照片吗？'))return;const m=state.memory_entries.find(x=>x.id===id);if(m?.photos?.length){const {error}=await supabase.storage.from('dayone-memories').remove(m.photos);if(error)return toast(`照片删除失败：${error.message}`)}
 const {error}=await supabase.from('memory_entries').delete().eq('id',id).eq('user_id',user.id);if(error)return toast(error.message);await loadAll();toast('记忆及照片已删除');
}
async function loadMemoryPhotoUrls(){
 memoryPhotoUrls={};const paths=(state.memory_entries||[]).flatMap(x=>x.photos||[]);
 for(let i=0;i<paths.length;i+=30){const batch=paths.slice(i,i+30);const results=await Promise.all(batch.map(path=>supabase.storage.from('dayone-memories').createSignedUrl(path,3600)));results.forEach((r,j)=>{if(!r.error&&r.data?.signedUrl)memoryPhotoUrls[batch[j]]=r.data.signedUrl})}
}

// Account & Data Center. All data operations are scoped by the authenticated Supabase session/RLS.
function renderAccountPage(){
 const u=user||{}, created=u.created_at?fmtDate(u.created_at):'—', email=u.email||'未获取', lastSignIn=u.last_sign_in_at?fmtDate(u.last_sign_in_at):'—';
 const memories=(state.memory_entries||[]).length, photoCount=(state.memory_entries||[]).reduce((n,m)=>n+(m.photos||[]).length,0);
 const dataTables=[...new Set([...Object.keys(state),'user_settings','knowledge_relations','media_assets'])];
 const accountPanel=`<section class="panel account-profile"><div class="account-avatar">${esc((email[0]||'D').toUpperCase())}</div><div class="account-profile-main"><p class="eyebrow">PERSONAL ACCOUNT</p><h3>${esc(email)}</h3><p class="muted">你的 DayOne 私人账户 · 数据按当前登录用户隔离</p><div class="account-meta"><span>创建时间：${esc(created)}</span><span>最近登录：${esc(lastSignIn)}</span></div></div></section>
 <section class="panel"><div class="section-head"><div><p class="eyebrow">ACCOUNT SECURITY</p><h3>修改登录密码</h3><p class="muted">为确认是本人操作，需要先验证当前密码。</p></div></div><form id="changePasswordForm" class="life-form account-form"><label>当前密码<input type="password" name="current_password" autocomplete="current-password" required minlength="6"/></label><label>新密码<input type="password" name="new_password" autocomplete="new-password" required minlength="8" placeholder="至少 8 位，建议混合字母和数字"/></label><label>确认新密码<input type="password" name="confirm_password" autocomplete="new-password" required minlength="8"/></label><button class="primary" type="submit" id="changePasswordBtn">验证并修改密码</button></form></section>
 <section class="panel"><div class="section-head"><div><p class="eyebrow">EMAIL SETTINGS</p><h3>修改绑定邮箱</h3><p class="muted">提交后 Supabase 会向新邮箱发送确认邮件；确认前仍以当前邮箱为准。</p></div></div><form id="changeEmailForm" class="life-form account-form"><label>新邮箱<input type="email" name="new_email" required placeholder="new@example.com"/></label><label>当前密码<input type="password" name="email_password" autocomplete="current-password" required minlength="6"/></label><button class="secondary" type="submit" id="changeEmailBtn">验证并更改邮箱</button></form></section>
 <section class="panel"><div class="section-head"><div><p class="eyebrow">SESSION CONTROL</p><h3>登录会话</h3><p class="muted">可以退出当前设备，或让该账户在其他设备上的登录会话失效。</p></div></div><div class="account-actions"><button class="secondary" id="refreshAccountBtn">刷新账户信息</button><button class="secondary" id="signOutAllBtn">退出所有设备</button></div><p class="tiny muted">Supabase 客户端不提供完整设备清单，因此这里提供全局退出，而不显示未经验证的设备列表。</p></section>`;
 const dataPanel=`<section class="panel"><div class="section-head"><div><p class="eyebrow">CLOUD SYNC</p><h3>云端数据概览</h3><p class="muted">以下是当前已加载的数据数量；导出时会重新分页读取云端全部记录。</p></div><span class="pill">${esc($('#syncState')?.textContent||'')}</span></div><div class="stats-grid">${stat('数据模块',dataTables.length,'当前纳入备份的表','▦')}${stat('记忆记录',memories,'生活档案','♡')}${stat('记忆照片',photoCount,'照片文件引用','▧')}${stat('其他记录',dataTables.reduce((n,t)=>n+(state[t]||[]).length,0)-memories,'当前已加载记录','↗')}</div><div class="account-actions"><button class="secondary" id="reloadDataBtn">重新同步数据</button><button class="secondary" data-account-tab="storage">查看照片存储空间</button></div></section>
 <section class="panel"><div class="section-head"><div><p class="eyebrow">PERSONAL BACKUP</p><h3>导出完整个人数据</h3><p class="muted">生成 ZIP 备份，包含数据库记录 JSON 和记忆照片文件。文件仅在你的浏览器本地生成。</p></div></div><ul class="account-bullets"><li>导出 ${dataTables.length} 个数据模块，包括时间、任务、医学学习、科研、恋爱和生活记忆。</li><li>尝试下载私有 Bucket 中的记忆照片，并按原路径放入 ZIP。</li><li>不会导出密码、Supabase 密钥或认证令牌。</li><li>照片较多时会花费一些时间，建议在网络稳定时操作。</li></ul><button class="primary" id="exportDataBtn">下载完整备份 ZIP</button><p class="tiny muted" id="exportStatus" aria-live="polite">建议定期备份到电脑或其他独立存储设备。</p></section>
 <section class="panel account-danger"><p class="eyebrow">ACCOUNT LIFECYCLE</p><h3>注销账户与清理全部数据</h3><p>这是不可逆操作。启用下方功能前，必须先部署升级包内的 Supabase Edge Function，并在服务端配置 service role 密钥；密钥绝不能放进前端文件。</p><form id="deleteAccountForm" class="life-form account-form"><label>当前密码<input type="password" name="delete_password" autocomplete="current-password" required minlength="6"/></label><label>输入 DELETE 确认<input type="text" name="delete_confirmation" autocomplete="off" placeholder="DELETE" required/></label><button class="danger-button" type="submit" id="deleteAccountBtn">永久注销账户并删除云端数据</button></form><p class="muted tiny">注销前请先下载完整 ZIP 备份。服务端会先清理 DayOne 私有照片，再删除 Auth 账户；数据库记录依赖现有外键级联规则删除。</p></section>`;
 const storagePanel=`<section class="panel storage-overview"><div class="section-head"><div><p class="eyebrow">YOUR CLOUD ALBUM</p><h3>照片云端空间</h3><p class="muted">看看你的回忆占用了多少空间，也可以在这里整理照片。</p></div><button class="secondary" id="refreshStorageBtn" ${storageInfo.loading?'disabled':''}>${storageInfo.loading?'正在扫描…':'↻ 刷新统计'}</button></div><div class="storage-usage-numbers"><div><strong>${formatBytes(storageInfo.usedBytes||0)}</strong><small>已使用</small></div><div><strong>${formatBytes(Math.max(0,Math.max(.1,Number(storageQuotaGB)||1)*1024**3-(storageInfo.usedBytes||0)))}</strong><small>估算剩余</small></div><div><strong>${(storageInfo.files||[]).length}</strong><small>照片文件</small></div></div><div class="storage-progress-track"><div class="storage-progress-fill ${((storageInfo.usedBytes||0)/(Math.max(.1,Number(storageQuotaGB)||1)*1024**3)*100)>=95?'critical':((storageInfo.usedBytes||0)/(Math.max(.1,Number(storageQuotaGB)||1)*1024**3)*100)>=80?'warning':''}" style="width:${Math.min(100,(storageInfo.usedBytes||0)/(Math.max(.1,Number(storageQuotaGB)||1)*1024**3)*100).toFixed(2)}%"></div></div><div class="storage-progress-caption"><span>${(Math.min(100,(storageInfo.usedBytes||0)/(Math.max(.1,Number(storageQuotaGB)||1)*1024**3)*100)).toFixed(1)}% 已使用</span><span>额度参考 ${formatBytes(Math.max(.1,Number(storageQuotaGB)||1)*1024**3)}</span></div><label class="storage-quota-setting">空间额度参考（GB）<input id="storageQuotaInput" type="number" min="0.1" max="10000" step="0.1" value="${Number(storageQuotaGB)||1}"/><small>仅调整这里的显示参考值，不会修改 Supabase 实际套餐。</small></label>${storageInfo.lastScanned?`<p class="muted tiny">最近扫描：${fmtDate(storageInfo.lastScanned)}</p>`:''}${storageInfo.error?`<p class="storage-error">扫描失败：${esc(storageInfo.error)}</p>`:''}</section><section class="panel"><div class="section-head"><div><p class="eyebrow">YOUR FILES</p><h3>照片整理</h3><p class="muted">按文件大小排列，删除照片会同步更新对应记忆。</p></div><span class="pill">${(storageInfo.files||[]).length} 个文件</span></div><div class="storage-file-list">${(storageInfo.files||[]).slice().sort((a,b)=>(b.size||0)-(a.size||0)).map(f=>`<div class="storage-file-row"><div class="storage-file-icon">▧</div><div class="storage-file-main"><b>${esc(f.name)}</b><small>${esc(f.memoryTitle||'未关联的文件')} · ${f.createdAt?fmtDate(f.createdAt):'时间未知'}</small></div><strong>${formatBytes(f.size||0)}</strong><button class="icon-btn danger" data-storage-delete="${esc(f.path)}" aria-label="删除照片">×</button></div>`).join('')||'<div class="empty">还没有扫描到照片。点击刷新统计试试看。</div>'}</div></section><section class="panel storage-notes"><h3>温馨提示</h3><p class="muted">这里管理的是 DayOne 私有记忆照片空间。删除操作不可撤销，重要照片建议先完成个人数据备份。</p></section>`;
 return `${tabsHtml([['account','账户安全'],['data','数据中心'],['storage','存储空间']],accountTab,'account-tab')}${accountTab==='account'?accountPanel:accountTab==='data'?dataPanel:storagePanel}`;
}
function bindAccountPage(){
 $$('[data-account-tab]').forEach(b=>b.onclick=()=>{accountTab=b.dataset.accountTab;renderPage()});
 $('#changePasswordForm')?.addEventListener('submit',changeAccountPassword);
 $('#changeEmailForm')?.addEventListener('submit',changeAccountEmail);
 $('#refreshAccountBtn')?.addEventListener('click',async()=>{const {data,error}=await supabase.auth.getUser();if(error)return toast(error.message);user=data.user;renderPage();toast('账户信息已刷新')});
 $('#signOutAllBtn')?.addEventListener('click',async()=>{if(!confirm('确定退出该账户在所有设备上的登录会话吗？其他设备需要重新登录。'))return;const {error}=await supabase.auth.signOut({scope:'global'});if(error)return toast(error.message);user=null;location.reload()});
 $('#refreshStorageBtn')?.addEventListener('click',scanMemoryStorage);
 $('#storageQuotaInput')?.addEventListener('change',e=>{const v=Math.max(.1,Math.min(10000,Number(e.target.value)||1));storageQuotaGB=v;localStorage.setItem('dayone_storage_quota_gb',String(v));renderPage()});
 $$('[data-storage-delete]').forEach(b=>b.onclick=()=>deleteStoragePhoto(b.dataset.storageDelete));
 if(accountTab==='storage'&&!storageInfo.lastScanned&&!storageInfo.loading)scanMemoryStorage();
 $('#reloadDataBtn')?.addEventListener('click',loadAll);
 $('#exportDataBtn')?.addEventListener('click',exportAllData);
 $('#deleteAccountForm')?.addEventListener('submit',deleteAccountPermanently);
}
async function changeAccountPassword(e){
 e.preventDefault();const form=e.currentTarget,fd=new FormData(form),current=String(fd.get('current_password')||''),next=String(fd.get('new_password')||''),confirmNext=String(fd.get('confirm_password')||''),btn=$('#changePasswordBtn');
 if(next.length<8)return toast('新密码至少需要 8 位');if(next!==confirmNext)return toast('两次输入的新密码不一致');if(next===current)return toast('新密码不能与当前密码相同');
 btn.disabled=true;btn.textContent='正在验证…';try{const {error:verifyError}=await supabase.auth.signInWithPassword({email:user.email,password:current});if(verifyError)throw new Error('当前密码验证失败，请检查后重试');const {error}=await supabase.auth.updateUser({password:next});if(error)throw error;form.reset();toast('密码已修改，请妥善保管新密码')}catch(err){toast(err.message||'密码修改失败')}finally{btn.disabled=false;btn.textContent='验证并修改密码'}
}
async function changeAccountEmail(e){
 e.preventDefault();const form=e.currentTarget,fd=new FormData(form),next=String(fd.get('new_email')||'').trim(),password=String(fd.get('email_password')||''),btn=$('#changeEmailBtn');if(next.toLowerCase()===String(user.email||'').toLowerCase())return toast('新邮箱与当前邮箱相同');
 btn.disabled=true;btn.textContent='正在验证…';try{const {error:verifyError}=await supabase.auth.signInWithPassword({email:user.email,password});if(verifyError)throw new Error('当前密码验证失败，请检查后重试');const {error}=await supabase.auth.updateUser({email:next});if(error)throw error;form.reset();toast('确认邮件已发送，请前往新邮箱完成验证')}catch(err){toast(err.message||'邮箱修改失败')}finally{btn.disabled=false;btn.textContent='验证并更改邮箱'}
}
async function deleteAccountPermanently(e){
 e.preventDefault();const fd=new FormData(e.currentTarget),password=String(fd.get('delete_password')||''),confirmation=String(fd.get('delete_confirmation')||''),btn=$('#deleteAccountBtn');
 if(confirmation!=='DELETE')return toast('请输入大写 DELETE 确认');if(!confirm('最后确认：此操作将永久删除账户、DayOne 云端数据库记录和记忆照片，无法恢复。你已经下载并检查备份了吗？'))return;
 btn.disabled=true;btn.textContent='正在验证并清理…';try{const {error:verifyError}=await supabase.auth.signInWithPassword({email:user.email,password});if(verifyError)throw new Error('当前密码验证失败');const {data,error}=await supabase.functions.invoke('delete-account',{body:{confirmation:'DELETE'}});if(error)throw error;if(data?.error)throw new Error(data.error);await supabase.auth.signOut({scope:'global'});user=null;toast('账户与云端数据已删除');setTimeout(()=>location.reload(),800)}catch(err){toast(`注销未完成：${err.message||err}`);btn.disabled=false;btn.textContent='永久注销账户并删除云端数据'}
}

async function exportAllData(){
 const btn=$('#exportDataBtn'),status=$('#exportStatus');if(!btn||btn.disabled)return;btn.disabled=true;btn.textContent='正在准备备份…';if(status)status.textContent='正在分页读取云端记录，请不要关闭页面。';
 try{
  const JSZip=(await import('https://cdn.jsdelivr.net/npm/jszip@3.10.1/+esm')).default;const zip=new JSZip(),backup={app:'DayOne 2.0',exported_at:new Date().toISOString(),account_email:user.email||null,tables:{},skipped_tables:[],storage:{bucket:'dayone-memories',files:[]}};
  const tableNames=[...new Set([...Object.keys(state),'user_settings','knowledge_relations','media_assets'])];for(let ti=0;ti<tableNames.length;ti++){const table=tableNames[ti],rows=[];let from=0,missing=false;while(true){const {data,error}=await supabase.from(table).select('*').range(from,from+499);if(error){if(['42P01','PGRST205'].includes(error.code)){missing=true;break}throw new Error(`读取 ${table} 失败：${error.message}`)}const page=data||[];rows.push(...page);if(page.length<500)break;from+=page.length;}backup.tables[table]=rows;if(missing)backup.skipped_tables.push(table);if(status)status.textContent=`正在备份数据：${table}（${ti+1}/${tableNames.length}）`}
  zip.file('dayone-backup.json',JSON.stringify(backup,null,2));
  if(status)status.textContent='正在扫描并下载记忆照片…';const bucket=supabase.storage.from('dayone-memories'),files=[];const walk=async(path,depth=0)=>{if(depth>5)return;let offset=0;while(true){const {data,error}=await bucket.list(path,{limit:500,offset});if(error)throw error;const entries=data||[];for(const item of entries){const full=path?`${path}/${item.name}`:item.name;if(item.id&&item.metadata)files.push({path:full,name:item.name,size:Number(item.metadata.size||0)});else await walk(full,depth+1)}if(entries.length<500)break;offset+=entries.length;}};
  await walk(user.id);for(let i=0;i<files.length;i++){const f=files[i];if(status)status.textContent=`正在下载照片：${i+1}/${files.length}`;const {data,error}=await bucket.createSignedUrl(f.path,300);if(error)throw error;const response=await fetch(data.signedUrl);if(!response.ok)throw new Error(`照片下载失败：${f.name}`);const blob=await response.blob();zip.file(`photos/${f.path}`,blob);backup.storage.files.push({...f,archive_path:`photos/${f.path}`});}
  zip.file('dayone-backup.json',JSON.stringify(backup,null,2));if(status)status.textContent='正在压缩备份文件…';const blob=await zip.generateAsync({type:'blob',compression:'DEFLATE',compressionOptions:{level:5}},meta=>{if(status)status.textContent=`正在生成 ZIP：${Math.round(meta.percent)}%`});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`DayOne_Backup_${localDate()}.zip`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);if(status)status.textContent=`备份完成：${tableNames.length} 个数据模块，${files.length} 张照片。请将 ZIP 保存到安全位置。`;toast('完整备份已生成');
 }catch(err){console.error(err);if(status)status.textContent=`备份未完成：${err.message||err}。请检查网络后重试。`;toast('备份失败，请查看提示')}finally{btn.disabled=false;btn.textContent='下载完整备份 ZIP'}
}

function renderPage(){
 const meta=pageMeta[currentPage]||['TIME & MILESTONES','倒计时详情'];
 $('#pageEyebrow').textContent=meta[0];$('#pageTitle').textContent=currentPage==='eventDetail'?'倒计时详情':meta[1];
 $('#pageContent').innerHTML=currentPage==='home'?renderHome():currentPage==='focus'?renderFocus():currentPage==='eventDetail'?renderEventDetail():currentPage==='study'?renderStudyPage():currentPage==='tasks'?renderTasksPage():currentPage==='research'?renderResearchPage():currentPage==='love'?renderLovePage():currentPage==='life'?renderLifePage():currentPage==='account'?renderAccountPage():renderListPage(currentPage);
 const gentleNotes={events:['🕰️','重要的日子，值得被认真期待。','把时间留给真正重要的人和事。'],tasks:['🌱','今天不用做完所有事，向前一点点就很好。','完成一件小事，也值得给自己一个微笑。'],focus:['🍵','给注意力一个安静、舒服的小角落。','可以暂停，可以重新开始；专注不是和自己比赛。'],study:['📚','知识像种子，今天记住的一点点会慢慢长大。','复习不是重复惩罚，而是让理解变得更牢固。'],research:['🔬','每一个小小进展，都是研究路上的真实脚印。','允许探索、试错和暂时没有答案。'],love:['💗','把心动的瞬间收好，平凡日子也会发光。','这里记录的是你认真珍藏的两个人的故事。'],account:['🧺','这是属于你的私人空间。','数据安全、同步和备份，都可以在这里慢慢打理。'],eventDetail:['✨','有些日子值得被单独记住。','时间一直向前，回忆也可以一直留在这里。']};
 if(gentleNotes[currentPage]){const [icon,title,sub]=gentleNotes[currentPage];$('#pageContent').insertAdjacentHTML('afterbegin',`<section class="gentle-page-note"><span class="gentle-note-icon">${icon}</span><div><b>${title}</b><small>${sub}</small></div><span class="gentle-note-spark">✦</span></section>`)}
 bindPage();
}
function bindPage(){ if(currentPage==='home'){ $$('[data-happy]').forEach(b=>b.onclick=()=>handleHappinessAction(b.dataset.happy)); $$('[data-achievement]').forEach(b=>b.onclick=()=>openAchievementDetail(b.dataset.achievement)); $('#achievementDialogClose')?.addEventListener('click',()=>$('#achievementDialog')?.close()); $('#achievementDialog')?.addEventListener('click',e=>{if(e.target===$('#achievementDialog'))$('#achievementDialog').close()}); } $$('[data-go]').forEach(b=>b.onclick=()=>navigate(b.dataset.go));$$('[data-event]').forEach(b=>b.onclick=e=>{if(e.target.closest('[data-delete]'))return;openEventDetail(b.dataset.event)});$('#eventBackBtn')?.addEventListener('click',()=>navigate('events'));$('#addRecordBtn')?.addEventListener('click',openDialog);$('#emptyAddBtn')?.addEventListener('click',openDialog);$('#closeDialog')?.addEventListener('click',closeDialog);$('#cancelDialog')?.addEventListener('click',closeDialog);$('#recordForm')?.addEventListener('submit',submitRecord);$('#eventTypeSelect')?.addEventListener('change',syncEventFormFields);if(currentPage==='events')syncEventFormFields();$$('[data-delete]').forEach(b=>b.onclick=()=>deleteRow(b.dataset.delete,b.dataset.id));if(currentPage==='focus')bindFocus();if(currentPage==='study')bindStudy();if(currentPage==='love'&&loveTab==='places')initLovePlacesMap();if(currentPage==='life')bindLifePage();if(currentPage==='account')bindAccountPage();if(['tasks','research','love'].includes(currentPage)){bindModuleForm();$$('[data-add-module]').forEach(b=>b.onclick=()=>openModuleForm(b.dataset.addModule));$$('[data-delete]').forEach(b=>b.onclick=()=>deleteRow(b.dataset.delete,b.dataset.id));$$('[data-task-tab]').forEach(b=>b.onclick=()=>{taskTab=b.dataset.taskTab;renderPage()});$$('[data-research-tab]').forEach(b=>b.onclick=()=>{researchTab=b.dataset.researchTab;renderPage()});$$('[data-love-tab]').forEach(b=>b.onclick=()=>{loveTab=b.dataset.loveTab;renderPage()});$$('[data-task-toggle]').forEach(b=>b.onclick=()=>updateTaskStatus(b.dataset.taskToggle,b.dataset.status));$$('[data-habit-check]').forEach(b=>b.onclick=()=>checkHabit(b.dataset.habitCheck))}}
function openDialog(){$('#recordDialog').showModal()}function closeDialog(){$('#recordDialog').close()}
async function submitRecord(e) {
  e.preventDefault();

  const cfg = configs[currentPage];
  const fd = new FormData(e.currentTarget);
  const payload = {};

  for (const [k, v] of fd.entries()) {
    if (v === '') continue;
    if (k === 'tags') {
      payload[k] = v.split(',').map(x => x.trim()).filter(Boolean);
    } else if (['progress', 'importance', 'target_count'].includes(k)) {
      payload[k] = Number(v);
    } else {
      payload[k] = v;
    }
  }

  if (currentPage === 'events') {
    const kind = eventKind(payload);

    // 所有事件都必须填写起始日期
    if (!payload.start_date) {
      return toast('请设置起始日期');
    }

    if (kind === 'countdown') {
      // 倒计时必须同时填写起始日期和目标日期
      if (!payload.event_date) {
        return toast('倒计时必须设置目标日期');
      }

      const start = new Date(payload.start_date + 'T00:00:00');
      const end = new Date(payload.event_date);

      if (!Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime())) {
        return toast('日期格式无效，请重新选择');
      }

      // 起始日期不能晚于目标日期
      if (start.getTime() > end.getTime()) {
        return toast('起始日期不能晚于目标日期');
      }

      payload.event_date = end.toISOString();
    } else {
      // 纪念日和正计时不需要目标日期
      payload.event_date = null;
      payload.repeat_type = payload.repeat_type || 'none';
    }
  }

  try {
    await saveRow(cfg.table, payload);
    closeDialog();
  } catch (err) {
    toast(err.message);
  }
}
function bindFocus(){const display=$('#timerDisplay'),status=$('#timerStatus'),startBtn=$('#focusStart'),pauseBtn=$('#focusPause'),finishBtn=$('#focusFinish');const fmt=s=>[Math.floor(s/3600),Math.floor(s%3600/60),s%60].map(n=>String(n).padStart(2,'0')).join(':');const paint=()=>{const targetSeconds=focusTargetMinutes*60;const shown=focusMode==='target'?Math.max(0,targetSeconds-focusElapsed):focusElapsed;display.textContent=fmt(shown);};const updateStatus=label=>{status.textContent=label};$$('[data-focus-mode]').forEach(b=>b.onclick=()=>{if(focusTimer||focusAccumulated>0)return;focusMode=b.dataset.focusMode;renderPage()});$$('[data-focus-minutes]').forEach(b=>b.onclick=()=>{if(focusTimer||focusAccumulated>0)return;focusTargetMinutes=Number(b.dataset.focusMinutes);renderPage()});const saveFocus=async auto=>{if(focusSaving)return;focusSaving=true;if(focusStart!==null){focusAccumulated+=Math.floor((Date.now()-focusStart)/1000);focusStart=null}clearInterval(focusTimer);focusTimer=null;focusElapsed=focusAccumulated;paint();const seconds=focusAccumulated;if(seconds<1){focusSaving=false;return toast('本次时长太短，暂不保存')}try{await saveRow('focus_sessions',{title:$('#focusTitle')?.value||'专注时段',started_at:(focusSessionStartedAt||new Date(Date.now()-seconds*1000)).toISOString(),ended_at:new Date().toISOString(),duration_seconds:seconds,status:'completed'});focusElapsed=0;focusAccumulated=0;focusStart=null;focusSessionStartedAt=null;focusSaving=false;if(auto)toast('目标时间已完成，专注记录已保存');renderPage()}catch(e){focusSaving=false;toast(e.message);startBtn.disabled=false;pauseBtn.disabled=true;finishBtn.disabled=false;updateStatus('保存失败 · 可再次结束并保存')}};startBtn.onclick=()=>{if(focusStart===null){if(!focusSessionStartedAt)focusSessionStartedAt=new Date(Date.now()-focusAccumulated*1000);focusStart=Date.now()}startBtn.disabled=true;pauseBtn.disabled=false;finishBtn.disabled=false;startBtn.textContent='继续专注';updateStatus(focusMode==='target'?`目标 ${focusTargetMinutes} 分钟 · 专注进行中`:'自由计时 · 专注进行中');const tick=()=>{focusElapsed=focusAccumulated+Math.floor((Date.now()-focusStart)/1000);if(focusMode==='target'&&focusElapsed>=focusTargetMinutes*60){focusElapsed=focusTargetMinutes*60;paint();saveFocus(true);return}paint()};tick();focusTimer=setInterval(tick,250)};pauseBtn.onclick=()=>{if(focusStart!==null)focusAccumulated+=Math.floor((Date.now()-focusStart)/1000);focusStart=null;clearInterval(focusTimer);focusTimer=null;focusElapsed=focusAccumulated;startBtn.disabled=false;startBtn.textContent='继续专注';pauseBtn.disabled=true;finishBtn.disabled=false;updateStatus('已暂停 · 可继续');paint()};finishBtn.onclick=()=>saveFocus(false);paint()}
function navigate(page){if(eventTicker){clearInterval(eventTicker);eventTicker=null}currentPage=page;$$('.nav-item[data-page]').forEach(b=>b.classList.toggle('active',b.dataset.page===page));renderPage();if(page==='eventDetail'){updateEventDetail();eventTicker=setInterval(updateEventDetail,1000)}window.scrollTo({top:0,behavior:'smooth'})}
$('#mainNav').addEventListener('click',e=>{const b=e.target.closest('[data-page]');if(b){if(b.dataset.lifeOpen==='storage')lifeTab='storage';navigate(b.dataset.page)}});$$('.side-bottom [data-page]').forEach(b=>b.addEventListener('click',()=>navigate(b.dataset.page)));
$('#themeBtn').onclick=()=>{const next=document.documentElement.dataset.theme==='light'?'dark':'light';document.documentElement.dataset.theme=next;localStorage.setItem('dayone-theme',next)};
$('#logoutBtn').onclick=async()=>{await supabase.auth.signOut();user=null;$('#appView').classList.add('hidden');$('#authView').classList.remove('hidden')};
async function auth(mode){if(!supabase){$('#authMessage').textContent='请先在 config.js 中填写 Supabase Project URL 和 Publishable/anon key。';return}const email=$('#authEmail').value.trim(),password=$('#authPassword').value;if(!email||!password)return;$('#authMessage').textContent='正在处理…';const result=mode==='signup'?await supabase.auth.signUp({email,password,options:{emailRedirectTo:location.href}}):await supabase.auth.signInWithPassword({email,password});if(result.error){$('#authMessage').textContent=result.error.message;return}if(mode==='signup'&&!result.data.session){$('#authMessage').textContent='注册成功！请检查邮箱并完成验证，再回来登录。';return}await startApp(result.data.user||result.data.session?.user)}
$('#authForm').onsubmit=e=>{e.preventDefault();auth('login')};$('#signupBtn').onclick=()=>auth('signup');$('#forgotPasswordBtn')?.addEventListener('click',async()=>{if(!supabase)return;const email=$('#authEmail').value.trim();if(!email)return $('#authMessage').textContent='请先填写注册邮箱。';const {error}=await supabase.auth.resetPasswordForEmail(email,{redirectTo:location.href.split('#')[0]});$('#authMessage').textContent=error?error.message:'密码重置邮件已发送，请检查邮箱。'});$('#recoveryForm')?.addEventListener('submit',async e=>{e.preventDefault();const fd=new FormData(e.currentTarget),password=String(fd.get('password')||''),again=String(fd.get('confirm')||'');if(password.length<8)return toast('新密码至少需要 8 位');if(password!==again)return toast('两次密码不一致');const {error}=await supabase.auth.updateUser({password});if(error)return toast(error.message);$('#recoveryDialog').close();toast('密码重置成功')});
async function startApp(u){if(!u)return;user=u;$('#authView').classList.add('hidden');$('#appView').classList.remove('hidden');$('#userAvatar').textContent=(u.email||'D')[0].toUpperCase();await loadAll()}
if(localStorage.getItem('dayone-theme'))document.documentElement.dataset.theme=localStorage.getItem('dayone-theme');
if(supabase){const {data:{session}}=await supabase.auth.getSession();if(session)await startApp(session.user);supabase.auth.onAuthStateChange((event,session)=>{if(event==='PASSWORD_RECOVERY')$('#recoveryDialog')?.showModal();if(session&&!user)startApp(session.user)});if(location.hash.includes('type=recovery'))setTimeout(()=>$('#recoveryDialog')?.showModal(),300)}else{$('#authMessage').textContent='首次使用前，请在项目文件 config.js 中填写 Supabase 连接信息。'}
if('serviceWorker' in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(console.warn));
