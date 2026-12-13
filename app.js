/* Pulse: independent app starter. Add Supabase URL and anon key below to enable real accounts. */
const SUPABASE_URL = "https://peqlovvaldsdusyfqgyn.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_XEGUEyJ-hKUbh7NYfbq9yw_Xv08hLkG"; // Public publishable key only; NEVER place a secret/service_role key here.
const supabaseReady = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY && window.supabase);
const sb = supabaseReady ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;

const $ = (s, root=document) => root.querySelector(s);
const $$ = (s, root=document) => [...root.querySelectorAll(s)];
const STORE = {
  habits: "pulse_habits_v1", notes: "pulse_notes_v1", activities: "pulse_activities_v1",
  notifications: "pulse_notifications_v1", settings: "pulse_settings_v1", demoUser: "pulse_demo_user_v1"
};
const todayKey = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`; };
// Works even in browsers/file previews where crypto.randomUUID is unavailable.
const makeId = () => (globalThis.crypto && typeof globalThis.crypto.randomUUID === "function")
  ? globalThis.crypto.randomUUID()
  : `pulse-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 11)}`;
const read = (key, fallback) => { try { const v=JSON.parse(localStorage.getItem(key)); return v ?? fallback; } catch { return fallback; } };
const write = (key, value) => localStorage.setItem(key, JSON.stringify(value));
let habits = read(STORE.habits, [
  {id:makeId(),name:"قراءة 10 صفحات",frequency:"يوميًا",doneDate:""},
  {id:makeId(),name:"شرب الماء بانتظام",frequency:"يوميًا",doneDate:""},
  {id:makeId(),name:"تعلم شيء جديد",frequency:"أيام الأسبوع",doneDate:""}
]);
let notes = read(STORE.notes, []);
let activities = read(STORE.activities, []);
let notifications = read(STORE.notifications, []);
let settings = read(STORE.settings, {name:"",country:"",theme:"dark",inApp:true,language:"ar",dailyStepGoal:6000,strideLength:70,distanceUnit:"km",reminderTime:"18:00"});
settings = {...{dailyStepGoal:6000,strideLength:70,distanceUnit:"km",reminderTime:"18:00",inApp:true,theme:"dark",language:"ar"}, ...settings};
let currentUser = null;
let serverPlan = "standard";
let authMode = "login";
let fitnessDone = read("pulse_fitness_done_v1", []);
let stepRecord = read("pulse_steps_v1", {date:todayKey(), steps:0});
if (!stepRecord || stepRecord.date !== todayKey()) stepRecord = {date:todayKey(), steps:0};
let stepTracking = false, lastStepMotion = 0, lastStepTime = 0;
const APP_VERSION = "1.4.0";
const PLAN_RANK = {guest:0,standard:1,gold:2,premium:3,elite:4};
function currentPlan(){ return currentUser ? (serverPlan || "standard") : "guest"; }
async function refreshSubscription(){
  serverPlan = currentUser ? "standard" : "guest";
  if (sb && currentUser?.id) {
    const {data,error} = await sb.from("pulse_subscriptions").select("plan_key,status,current_period_end").eq("user_id",currentUser.id).maybeSingle();
    if (!error && data && data.status === "active" && (!data.current_period_end || new Date(data.current_period_end) > new Date())) serverPlan = data.plan_key || "standard";
    else serverPlan = "standard";
  }
  updatePlanUI();
}
function requireAccount(action="استخدام هذه الميزة") { if(!currentUser){toast(`سجّل الدخول أولًا لكي تتمكن من ${action}.` ,"error");openAuth("login");return false;} return true; }
function planLimit(kind){const p=currentPlan();const limits={habits:{guest:0,standard:5,gold:20,premium:Infinity,elite:Infinity},notes:{guest:0,standard:10,gold:100,premium:Infinity,elite:Infinity}};return (limits[kind]||{})[p] ?? Infinity;}
function updatePlanUI(){const p=currentPlan();const names={guest:"Visitor — زائر",standard:"Standard",gold:"Gold",premium:"Premium",elite:"Elite"};const desc={guest:"بعض المزايا محدودة حتى تسجل الدخول.",standard:"الخطة المجانية للمستخدم المسجل.",gold:"خطة موسعة؛ تحتاج تفعيلًا موثقًا من الخادم.",premium:"مزايا متقدمة؛ تحتاج تفعيلًا موثقًا من الخادم.",elite:"الخطة الأعلى؛ تحتاج تفعيلًا موثقًا من الخادم."};const n=$("#currentPlanName");if(n)n.textContent=names[p]||names.standard;const d=$("#currentPlanDesc");if(d)d.textContent=desc[p]||desc.standard;const st=$("#currentPlanStatus");if(st)st.textContent=p==="guest"?"زائر":(p==="standard"?"مجاني":"من قاعدة البيانات");$$("[data-plan-select]").forEach(b=>{b.textContent=b.dataset.planSelect===p?`خطتك الحالية: ${names[p]}`:`اختيار ${names[b.dataset.planSelect]}`;});}
const challenges = [
  {id:"walk",icon:"🚶",title:"مشي خفيف",desc:"اختر وقتًا مناسبًا للمشي بوتيرة مريحة.",goal:"10–20 دقيقة",xp:20},
  {id:"stretch",icon:"🧘",title:"استراحة تمدد",desc:"جرّب حركات تمدد لطيفة وتوقف إذا شعرت بألم.",goal:"5–10 دقائق",xp:15},
  {id:"move",icon:"🌿",title:"استراحة حركة",desc:"ابتعد عن الجلوس وتحرك قليلًا خلال يومك.",goal:"5 دقائق",xp:10},
  {id:"bike",icon:"🚲",title:"وقت للدراجة",desc:"نشاط اختياري يناسب قدرتك والبيئة الآمنة حولك.",goal:"حسب قدرتك",xp:25},
  {id:"water",icon:"💧",title:"استراحة ماء",desc:"خذ استراحة واشرب الماء بما يناسب احتياجك.",goal:"استراحة قصيرة",xp:10},
  {id:"rest",icon:"🌙",title:"استعادة النشاط",desc:"خصّص وقتًا للراحة والنوم الكافي.",goal:"وقت هادئ",xp:15}
];
const countryCodes = ["AW", "AF", "AO", "AI", "AX", "AL", "AD", "AE", "AR", "AM", "AS", "AQ", "TF", "AG", "AU", "AT", "AZ", "BI", "BE", "BJ", "BQ", "BF", "BD", "BG", "BH", "BS", "BA", "BL", "BY", "BZ", "BM", "BO", "BR", "BB", "BN", "BT", "BV", "BW", "CF", "CA", "CC", "CH", "CL", "CN", "CI", "CM", "CD", "CG", "CK", "CO", "KM", "CV", "CR", "CU", "CW", "CX", "KY", "CY", "CZ", "DE", "DJ", "DM", "DK", "DO", "DZ", "EC", "EG", "ER", "EH", "ES", "EE", "ET", "FI", "FJ", "FK", "FR", "FO", "FM", "GA", "GB", "GE", "GG", "GH", "GI", "GN", "GP", "GM", "GW", "GQ", "GR", "GD", "GL", "GT", "GF", "GU", "GY", "HK", "HM", "HN", "HR", "HT", "HU", "ID", "IM", "IN", "IO", "IE", "IR", "IQ", "IS", "IL", "IT", "JM", "JE", "JO", "JP", "KZ", "KE", "KG", "KH", "KI", "KN", "KR", "KW", "LA", "LB", "LR", "LY", "LC", "LI", "LK", "LS", "LT", "LU", "LV", "MO", "MF", "MA", "MC", "MD", "MG", "MV", "MX", "MH", "MK", "ML", "MT", "MM", "ME", "MN", "MP", "MZ", "MR", "MS", "MQ", "MU", "MW", "MY", "YT", "NA", "NC", "NE", "NF", "NG", "NI", "NU", "NL", "NO", "NP", "NR", "NZ", "OM", "PK", "PA", "PN", "PE", "PH", "PW", "PG", "PL", "PR", "KP", "PT", "PY", "PS", "PF", "QA", "RE", "RO", "RU", "RW", "SA", "SD", "SN", "SG", "GS", "SH", "SJ", "SB", "SL", "SV", "SM", "SO", "PM", "RS", "SS", "ST", "SR", "SK", "SI", "SE", "SZ", "SX", "SC", "SY", "TC", "TD", "TG", "TH", "TJ", "TK", "TM", "TL", "TO", "TT", "TN", "TR", "TV", "TW", "TZ", "UG", "UA", "UM", "UY", "US", "UZ", "VA", "VC", "VE", "VG", "VI", "VN", "VU", "WF", "WS", "YE", "ZA", "ZM", "ZW"];
const escapeHTML = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmtDate = value => { try { return new Date(value).toLocaleDateString(settings.language==="ar"?"ar-EG":"en-US",{month:"short",day:"numeric"}); } catch { return ""; } };

function toast(message, type="success") {
  const el=document.createElement("div"); el.className=`toast ${type}`; el.textContent=message; $("#toastRegion").append(el);
  setTimeout(()=>el.remove(),3500);
}
function addNotification(title, message, symbol="✦") {
  if (!settings.inApp) return;
  notifications.unshift({id:makeId(),title,message,symbol,date:new Date().toISOString(),read:false});
  notifications=notifications.slice(0,60); write(STORE.notifications,notifications); renderNotifications();
  if ("Notification" in window && Notification.permission==="granted" && document.hidden) {
    try { new Notification(title,{body:message,tag:"pulse-"+Date.now()}); } catch {}
  }
}
function navigate(page) {
  const target=$("#page-"+page); if(!target) return;
  $$(".page").forEach(p=>p.classList.remove("active-page")); target.classList.add("active-page");
  $$(".nav-link").forEach(b=>b.classList.toggle("active",b.dataset.page===page));
  const active=$(`.nav-link[data-page="${page}"]`);
  $("#pageCrumb").textContent=active ? active.textContent.trim().replace(/^\S+\s/,"") : "نظرة عامة";
  $("#sidebar").classList.remove("open");
  window.scrollTo({top:0,behavior:"smooth"});
  if(page==="notifications") renderNotifications();
  if(page==="settings") populateSettings();
  if(page==="subscriptions") updatePlanUI();
}
function applyTheme(theme) {
  settings.theme=theme; document.body.classList.toggle("light",theme==="light"); write(STORE.settings,settings);
  $("#themeToggle").textContent=theme==="dark"?"☼":"◐";
  $$("[data-theme-choice]").forEach(b=>b.classList.toggle("selected",b.dataset.themeChoice===theme));
}
function renderOverview() {
  const done=habits.filter(h=>h.doneDate===todayKey()).length;
  const score=done*10+fitnessDone.length*15+notes.length*2;
  $("#overviewHabits").innerHTML=`${done} <small>/ ${habits.length} اليوم</small>`;
  $("#habitProgressBar").style.width=(habits.length?done/habits.length*100:0)+"%";
  $("#overviewNotes").textContent=notes.length;
  $("#overviewFitness").textContent=fitnessDone.length;
  $("#overviewScore").innerHTML=`${score} <small>نقطة</small>`;
  renderOverviewNotifications();
}
function renderHabits() {
  const done=habits.filter(h=>h.doneDate===todayKey()).length;
  const pct=habits.length?Math.round(done/habits.length*100):0;
  $("#habitSummaryCount").textContent=`${done} / ${habits.length}`;
  $("#habitRing").style.background=`conic-gradient(var(--purple) ${pct*3.6}deg,var(--surface3) 0deg)`;
  $("#habitRingText").textContent=pct+"%";
  $("#habitsList").innerHTML=habits.length?habits.map(h=>`<div class="habit-row ${h.doneDate===todayKey()?"done":""}">
    <input class="habit-check" type="checkbox" data-habit-check="${h.id}" ${h.doneDate===todayKey()?"checked":""} aria-label="إكمال ${escapeHTML(h.name)}">
    <div class="habit-symbol">✓</div><div class="habit-details"><b>${escapeHTML(h.name)}</b><small>${escapeHTML(h.frequency)} · ${h.doneDate===todayKey()?"تم إنجازها اليوم":"لم تُسجّل اليوم"}</small></div>
    <button class="habit-delete" data-habit-delete="${h.id}" aria-label="حذف العادة">×</button></div>`).join(""):`<div class="empty-state panel">لسه مفيش عادات — أضف أول عادة وابدأ بخطوة صغيرة.</div>`;
  renderOverview();
}
function renderNotes() {
  const q=$("#noteSearch").value.trim().toLowerCase();
  const filtered=notes.filter(n=>(n.title+" "+n.body+" "+n.category).toLowerCase().includes(q));
  $("#noteCount").textContent=`${notes.length} ملاحظة`;
  $("#notesGrid").innerHTML=filtered.length?filtered.map(n=>`<article class="note-card"><div class="note-card-top"><span class="category-chip">${escapeHTML(n.category)}</span><time>${fmtDate(n.updatedAt)}</time></div><h3>${escapeHTML(n.title)}</h3><p>${escapeHTML(n.body)}</p><div class="note-actions"><button data-note-edit="${n.id}">تعديل</button><button data-note-delete="${n.id}">حذف</button></div></article>`).join(""):`<div class="empty-state panel" style="grid-column:1/-1">${q?"لا توجد نتائج مطابقة.":"لا توجد ملاحظات بعد. اكتب أول فكرة تحب الاحتفاظ بها."}</div>`;
  renderOverview();
}
function renderFitness() {
  $("#fitnessChallenges").innerHTML=challenges.map(c=>{const done=fitnessDone.includes(c.id);return `<article class="challenge-card ${done?"completed":""}"><div class="challenge-symbol">${c.icon}</div><h3>${c.title}</h3><p>${c.desc}</p><div class="challenge-meta"><span>الهدف: ${c.goal}</span><span>+${c.xp} XP</span></div><button class="primary-button green-button" data-challenge="${c.id}">${done?"✓ اكتمل اليوم":"تسجيل الإنجاز"}</button></article>`}).join("");
  $("#activityHistory").innerHTML=activities.length?activities.slice(0,6).map(a=>`<div class="history-item"><span>↗</span><b>${escapeHTML(a.type)}</b><span>${a.minutes} دقيقة</span><small>${fmtDate(a.date)}</small></div>`).join(""):`<div class="empty-state">سجّل أول نشاط ليظهر هنا.</div>`;
  renderOverview();
}
function renderNotifications() {
  const unread=notifications.filter(n=>!n.read).length;
  $("#unreadCount").textContent=unread; $("#bellPip").classList.toggle("hidden",unread===0);
  $("#allNotifications").innerHTML=notifications.map(n=>`<article class="notification-item ${n.read?"":"unread"}"><div class="notification-symbol">${escapeHTML(n.symbol||"✦")}</div><div><b>${escapeHTML(n.title)}</b><p>${escapeHTML(n.message)}</p><time>${fmtDate(n.date)}</time></div></article>`).join("");
  $("#noNotifications").classList.toggle("hidden",notifications.length>0);
  renderOverviewNotifications();
}
function renderOverviewNotifications() {
  const host=$("#overviewNotifications"); if(!host)return;
  host.innerHTML=notifications.slice(0,3).map(n=>`<article class="notification-item ${n.read?"":"unread"}"><div class="notification-symbol">${escapeHTML(n.symbol||"✦")}</div><div><b>${escapeHTML(n.title)}</b><p>${escapeHTML(n.message)}</p><time>${fmtDate(n.date)}</time></div></article>`).join("")||`<div class="empty-state">لا توجد إشعارات جديدة حتى الآن.</div>`;
}
function populateSettings() {
  $("#displayName").value=settings.name||"";
  $("#countrySelect").value=settings.country||"";
  $("#languageSelect").value=settings.language||"ar";
  $("#inAppNotifications").checked=settings.inApp!==false;
  $("#accountStatus").textContent=currentUser?`مسجل الدخول: ${currentUser.email||""}`:"أنت تستخدم النسخة التجريبية المحلية.";
  $("#settingsAuthButton").classList.toggle("hidden",!!currentUser);
  $("#logoutButton").classList.toggle("hidden",!currentUser);
  $$("[data-theme-choice]").forEach(b=>b.classList.toggle("selected",b.dataset.themeChoice===settings.theme));
  $("#dailyStepGoal").value=settings.dailyStepGoal||6000;
  $("#strideLength").value=settings.strideLength||70;
  $("#distanceUnit").value=settings.distanceUnit||"km";
  $("#reminderTime").value=settings.reminderTime||"18:00";
  renderStepCounter();
  updatePlanUI();
}
function updateProfile() {
  updatePlanUI();
  const name=settings.name||currentUser?.email?.split("@")[0]||"زائر Pulse";
  $("#sideName").textContent=name; $("#sideEmail").textContent=currentUser?.email||settings.country||"وضع تجريبي";
  $("#sideAvatar").textContent=(name.trim()[0]||"P").toUpperCase(); $("#topAvatar").textContent=(name.trim()[0]||"P").toUpperCase();
}
function openAuth(mode="login") {
  authMode=mode; $("#authModal").classList.remove("hidden");
  $$(".auth-tab").forEach(b=>b.classList.toggle("active",b.dataset.authMode===mode));
  $("#authTitle").textContent=mode==="login"?"أهلًا بعودتك":"أنشئ حسابك";
  $("#authDescription").textContent=mode==="login"?"سجّل الدخول لحسابك لمتابعة رحلتك.":"أنشئ حسابًا لتبدأ رحلتك على Pulse.";
  $("#authSubmit").textContent=mode==="login"?"تسجيل الدخول":"إنشاء حساب";
  $("#authPassword").autocomplete=mode==="login"?"current-password":"new-password";
}
async function refreshAuth() {
  if(!sb){ currentUser=read(STORE.demoUser,null); serverPlan=currentUser?"standard":"guest"; updateProfile(); populateSettings(); updatePlanUI(); return; }
  const {data:{session}}=await sb.auth.getSession(); currentUser=session?.user||null; updateProfile(); populateSettings(); await refreshSubscription();
  sb.auth.onAuthStateChange((_event,session)=>{currentUser=session?.user||null;serverPlan=currentUser?"standard":"guest";updateProfile();populateSettings();refreshSubscription();});
}
function renderStepCounter(){
  if(!stepRecord || stepRecord.date!==todayKey()) stepRecord={date:todayKey(),steps:0};
  const steps=Math.max(0,Number(stepRecord.steps)||0), goal=Math.max(500,Number(settings.dailyStepGoal)||6000);
  const km=steps*(Number(settings.strideLength)||70)/100000;
  const dist=settings.distanceUnit==="mi"?km*0.621371:km;
  const unit=settings.distanceUnit==="mi"?"mi":"كم";
  $("#stepCount").textContent=steps.toLocaleString(settings.language==="en"?"en-US":"ar-EG");
  $("#stepDistance").innerHTML=`${dist.toFixed(2)} <small>${unit}</small>`;
  $("#stepGoalDisplay").textContent=goal.toLocaleString(settings.language==="en"?"en-US":"ar-EG");
  const pct=Math.min(100,Math.round(steps/goal*100)); $("#stepProgressBar").style.width=pct+"%";
  $("#stepGoalLabel").textContent=`${pct}% من هدفك اليومي`;
  $("#startStepTracking").disabled=stepTracking; $("#stopStepTracking").disabled=!stepTracking;
  write("pulse_steps_v1",stepRecord);
}
function setStepStatus(message){ $("#stepSensorStatus").textContent=message; }
async function startStepTracking(){
  if(!window.isSecureContext && location.hostname!=="localhost" && location.hostname!=="127.0.0.1") { setStepStatus("يحتاج تتبع الحركة إلى HTTPS أو localhost."); toast("افتح الموقع عبر HTTPS أو Live Server.","error"); return; }
  if(!("DeviceMotionEvent" in window)){ setStepStatus("هذا الجهاز أو المتصفح لا يوفّر مستشعر حركة مدعومًا. استخدم الإضافة اليدوية."); toast("مستشعر الحركة غير متاح على هذا الجهاز.","error"); return; }
  try {
    if(typeof DeviceMotionEvent.requestPermission==="function"){
      const permission=await DeviceMotionEvent.requestPermission(); if(permission!=="granted"){setStepStatus("لم يتم منح إذن مستشعر الحركة.");return;}
    }
    stepTracking=true; lastStepTime=0; lastStepMotion=0;
    window.addEventListener("devicemotion",handleMotion);
    setStepStatus("التتبع يعمل. احمل الهاتف أثناء المشي واترك الصفحة مفتوحة."); renderStepCounter(); toast("بدأ تتبع الحركة؛ عدد الخطوات تقديري.");
  } catch(err){ stepTracking=false; setStepStatus("تعذر تشغيل مستشعر الحركة. جرّب الإضافة اليدوية."); toast("تعذر الوصول إلى مستشعر الحركة.","error"); }
}
function handleMotion(event){
  if(!stepTracking)return;
  const a=event.accelerationIncludingGravity||event.acceleration;
  if(!a)return;
  const magnitude=Math.sqrt((a.x||0)**2+(a.y||0)**2+(a.z||0)**2);
  const now=Date.now(), delta=Math.abs(magnitude-lastStepMotion);
  // Conservative peak-change heuristic; browser motion data is not a certified pedometer.
  if(lastStepMotion && delta>1.25 && now-lastStepTime>320){
    stepRecord.steps=(Number(stepRecord.steps)||0)+1; stepRecord.date=todayKey(); lastStepTime=now; renderStepCounter();
    const goal=Number(settings.dailyStepGoal)||6000;
    if(stepRecord.steps>=goal && stepRecord.steps-1<goal){addNotification("وصلت لهدف خطواتك!",`أكملت هدف ${goal.toLocaleString()} خطوة اليوم.`,"👟");}
  }
  lastStepMotion=magnitude;
}
function stopStepTracking(){stepTracking=false;window.removeEventListener("devicemotion",handleMotion);setStepStatus("تم إيقاف التتبع. يمكنك استئنافه في أي وقت.");renderStepCounter();}
function checkScheduledReminders(){
  const now=new Date(), date=todayKey();
  const lastReminder=read("pulse_last_daily_reminder_v1","");
  const hm=`${String(now.getHours()).padStart(2,"0")}:${String(now.getMinutes()).padStart(2,"0")}`;
  const target=settings.reminderTime||"18:00";
  if(hm>=target && lastReminder!==date){addNotification("تذكير Pulse اليومي","حان وقت مراجعة عاداتك وأهداف الحركة.","⏰");write("pulse_last_daily_reminder_v1",date);}
  if(now.getDay()===5){const week=`${now.getFullYear()}-${Math.floor((now-new Date(now.getFullYear(),0,1))/(7*86400000))}`;if(read("pulse_friday_release_v1","")!==week){addNotification("تحديث Pulse الأسبوعي","تحقق من سجل الإصدارات لمعرفة الجديد. يتم نشر التحديثات عند تحديث ملفات الموقع.","✨");write("pulse_friday_release_v1",week);}}
}
function closeNoteEditor(){ $("#noteEditor").classList.add("hidden"); $("#noteForm").reset(); $("#noteId").value=""; $("#noteEditorTitle").textContent="ملاحظة جديدة"; }
function initCountries(){
  const locale=settings.language==="en"?"en":"ar";
  let displayNames; try { displayNames=new Intl.DisplayNames([locale],{type:"region"}); } catch {}
  const options=countryCodes.map(code=>({code,name:displayNames?.of(code)||code})).sort((a,b)=>a.name.localeCompare(b.name,locale));
  $("#countrySelect").innerHTML='<option value="">'+(locale==="en"?"Choose a country":"اختر الدولة")+'</option>'+options.map(c=>`<option value="${c.code}">${escapeHTML(c.name)}</option>`).join("");
  if(settings.country && !countryCodes.includes(settings.country)){
    const oldName=String(settings.country).trim();
    const match=options.find(c=>c.name===oldName);
    if(match) settings.country=match.code;
    else if(["مصر","Egypt"].includes(oldName)) settings.country="EG";
    else if(["السعودية","Saudi Arabia"].includes(oldName)) settings.country="SA";
    else if(["الإمارات","الإمارات العربية المتحدة","United Arab Emirates"].includes(oldName)) settings.country="AE";
  }
}

document.addEventListener("click", async e=>{
  const planBtn=e.target.closest("[data-plan-select]"); if(planBtn){const requested=planBtn.dataset.planSelect;if(!requireAccount("اختيار خطة اشتراك"))return;if(requested==="standard"){toast("Standard هي الخطة المجانية للحساب المسجل.");return;}if(!["gold","premium","elite"].includes(requested)){toast("الخطة غير صالحة.","error");return;}if(!sb){toast("تعذر الاتصال بـ Supabase.","error");return;}planBtn.disabled=true;planBtn.textContent="جارٍ تجهيز الدفع…";try{const {data,error}=await sb.functions.invoke("create-paymob-payment",{body:{plan:requested}});if(error||!data?.checkout_url){throw new Error(data?.error||error?.message||"تعذر بدء الدفع");}location.assign(data.checkout_url);}catch(err){toast(err.message||"تعذر بدء الدفع. تحقق من إعدادات الخادم.","error");planBtn.disabled=false;planBtn.textContent=`اختيار ${requested[0].toUpperCase()+requested.slice(1)}`;}return;}
  const nav=e.target.closest("[data-page]"); if(nav){navigate(nav.dataset.page);return;}
  const go=e.target.closest("[data-goto]"); if(go){navigate(go.dataset.goto);return;}
  const check=e.target.closest("[data-habit-check]"); if(check){if(!requireAccount("تسجيل إنجاز عادة")){check.checked=!check.checked;return;}const h=habits.find(x=>x.id===check.dataset.habitCheck);if(h){h.doneDate=check.checked?todayKey():"";write(STORE.habits,habits);renderHabits();if(check.checked){toast("عاش! تم تسجيل إنجاز العادة.");addNotification("عادة مكتملة",`أكملت عادة: ${h.name}`,"✓");}}return;}
  const delHabit=e.target.closest("[data-habit-delete]");if(delHabit){if(!requireAccount("حذف عادة"))return;habits=habits.filter(h=>h.id!==delHabit.dataset.habitDelete);write(STORE.habits,habits);renderHabits();toast("تم حذف العادة.");return;}
  const challenge=e.target.closest("[data-challenge]");if(challenge){if(!requireAccount("تسجيل إنجاز تحدٍّ"))return;const id=challenge.dataset.challenge;if(!fitnessDone.includes(id)){fitnessDone.push(id);write("pulse_fitness_done_v1",fitnessDone);renderFitness();toast("تم تسجيل الإنجاز!");addNotification("إنجاز جديد","سجلت تحديًا جديدًا في FitQuest.","↗");}return;}
  const edit=e.target.closest("[data-note-edit]");if(edit){const n=notes.find(x=>x.id===edit.dataset.noteEdit);if(n){$("#noteId").value=n.id;$("#noteTitle").value=n.title;$("#noteCategory").value=n.category;$("#noteBody").value=n.body;$("#noteEditorTitle").textContent="تعديل الملاحظة";$("#noteEditor").classList.remove("hidden");$("#noteEditor").scrollIntoView({behavior:"smooth",block:"center"});}return;}
  const delNote=e.target.closest("[data-note-delete]");if(delNote&&confirm("هل تريد حذف هذه الملاحظة؟")){notes=notes.filter(n=>n.id!==delNote.dataset.noteDelete);write(STORE.notes,notes);renderNotes();toast("تم حذف الملاحظة.");return;}
  const auth=e.target.closest("[data-auth-mode]");if(auth){openAuth(auth.dataset.authMode);return;}
  const theme=e.target.closest("[data-theme-choice]");if(theme){applyTheme(theme.dataset.themeChoice);return;}
});
$("#themeToggle").addEventListener("click",()=>applyTheme(settings.theme==="dark"?"light":"dark"));
$("#menuToggle").addEventListener("click",()=>$("#sidebar").classList.toggle("open"));
$("#bellButton").addEventListener("click",()=>navigate("notifications"));
$("#profileQuick").addEventListener("click",()=>navigate("settings"));
$("#authButton").addEventListener("click",()=>currentUser?navigate("settings"):openAuth());
$("#settingsAuthButton").addEventListener("click",()=>openAuth());
$("#closeAuthModal").addEventListener("click",()=>$("#authModal").classList.add("hidden"));
$("#authModal").addEventListener("click",e=>{if(e.target.id==="authModal")$("#authModal").classList.add("hidden");});
$("#newHabitButton").addEventListener("click",()=>{if(!requireAccount("إضافة عادة"))return;if(habits.length>=planLimit("habits")){toast(`وصلت إلى الحد المسموح في خطة ${currentPlan()}.`,"error");navigate("subscriptions");return;}$("#habitEditor").classList.toggle("hidden");$("#habitName").focus();});
$("#cancelHabit").addEventListener("click",()=>{$("#habitEditor").classList.add("hidden");$("#habitForm").reset();});
$("#habitForm").addEventListener("submit",e=>{e.preventDefault();if(!requireAccount("إضافة عادة"))return;if(habits.length>=planLimit("habits")){toast(`وصلت إلى الحد المسموح في خطة ${currentPlan()}. راجع الاشتراكات للترقية.`,"error");navigate("subscriptions");return;}const name=$("#habitName").value.trim();if(!name)return;habits.push({id:makeId(),name,frequency:$("#habitFrequency").value,doneDate:""});write(STORE.habits,habits);renderHabits();$("#habitForm").reset();$("#habitEditor").classList.add("hidden");toast("تمت إضافة العادة.");addNotification("عادة جديدة",`أضفت عادة: ${name}`,"◉");});
$("#newNoteButton").addEventListener("click",()=>{if(!requireAccount("إنشاء ملاحظة"))return;if(notes.length>=planLimit("notes")){toast(`وصلت إلى الحد المسموح في خطة ${currentPlan()}.`,"error");navigate("subscriptions");return;}$("#noteEditor").classList.remove("hidden");$("#noteTitle").focus();});
$("#closeNoteEditor").addEventListener("click",closeNoteEditor);$("#cancelNote").addEventListener("click",closeNoteEditor);
$("#noteForm").addEventListener("submit",e=>{e.preventDefault();if(!requireAccount("حفظ ملاحظة"))return;const id=$("#noteId").value;const item={id:id||makeId(),title:$("#noteTitle").value.trim(),category:$("#noteCategory").value,body:$("#noteBody").value.trim(),updatedAt:new Date().toISOString()};if(!item.title||!item.body)return;if(id)notes=notes.map(n=>n.id===id?item:n);else notes.unshift(item);write(STORE.notes,notes);renderNotes();closeNoteEditor();toast("تم حفظ الملاحظة.");addNotification("تم حفظ الملاحظة",`تم حفظ: ${item.title}`,"▤");});
$("#noteSearch").addEventListener("input",renderNotes);
$("#activityForm").addEventListener("submit",e=>{e.preventDefault();if(!requireAccount("تسجيل نشاط"))return;const minutes=Number($("#activityMinutes").value);if(!Number.isFinite(minutes)||minutes<1||minutes>600){toast("أدخل مدة من 1 إلى 600 دقيقة.", "error");return;}activities.unshift({id:makeId(),type:$("#activityType").value,minutes,date:new Date().toISOString()});write(STORE.activities,activities);renderFitness();toast("تم تسجيل نشاطك.");addNotification("تم تسجيل نشاط",`سجلت ${minutes} دقيقة من ${$("#activityType").value}.`,"↗");$("#activityMinutes").value=15;});
$("#startStepTracking").addEventListener("click",()=>{if(requireAccount("تتبع الخطوات"))startStepTracking();});
$("#stopStepTracking").addEventListener("click",stopStepTracking);
$("#addStepsButton").addEventListener("click",()=>{if(!requireAccount("إضافة خطوات"))return;const raw=prompt("كم خطوة تريد إضافتها؟");if(raw===null)return;const n=Number(raw);if(!Number.isInteger(n)||n<1||n>100000){toast("أدخل عددًا صحيحًا من 1 إلى 100000.","error");return;}stepRecord.steps=(Number(stepRecord.steps)||0)+n;stepRecord.date=todayKey();renderStepCounter();toast(`تمت إضافة ${n} خطوة.`);});
$("#resetStepsButton").addEventListener("click",()=>{if(!requireAccount("إعادة ضبط الخطوات"))return;if(confirm("هل تريد إعادة ضبط عداد خطوات اليوم؟")){stepRecord={date:todayKey(),steps:0};renderStepCounter();toast("تمت إعادة ضبط عداد اليوم.");}});
$("#fitnessSettingsForm").addEventListener("submit",e=>{e.preventDefault();settings.dailyStepGoal=Number($("#dailyStepGoal").value);settings.strideLength=Number($("#strideLength").value);settings.distanceUnit=$("#distanceUnit").value;settings.reminderTime=$("#reminderTime").value||"18:00";write(STORE.settings,settings);renderStepCounter();toast("تم حفظ إعدادات اللياقة والتذكيرات.");addNotification("تم تحديث إعدادات اللياقة","تم حفظ هدف الخطوات وطول الخطوة ووحدة المسافة.","⚙");});
$("#checkUpdatesButton").addEventListener("click",()=>{toast(`أنت تستخدم Pulse ${APP_VERSION}. لا يوجد خادم تحديثات متصل حاليًا.`);addNotification("Pulse محدث","إصدارك الحالي "+APP_VERSION+". راجع صفحة الإصدارات لمعرفة الميزات.","✨");});
$("#profileForm").addEventListener("submit",e=>{e.preventDefault();settings.name=$("#displayName").value.trim();settings.country=$("#countrySelect").value;settings.language=$("#languageSelect").value;write(STORE.settings,settings);initCountries();$("#countrySelect").value=settings.country||"";updateProfile();toast("تم حفظ إعداداتك.");addNotification("تم تحديث الملف الشخصي","تم حفظ إعدادات حسابك.","⚙");});
$("#inAppNotifications").addEventListener("change",e=>{settings.inApp=e.target.checked;write(STORE.settings,settings);toast(settings.inApp?"تم تفعيل الإشعارات داخل التطبيق.":"تم إيقاف الإشعارات داخل التطبيق.");});
$("#enableBrowserNotifications").addEventListener("click",async()=>{if(!("Notification" in window)){toast("المتصفح لا يدعم إشعارات النظام.","error");return;}try{const permission=await Notification.requestPermission();toast(permission==="granted"?"تم تفعيل إشعارات المتصفح.": "لم يتم السماح بالإشعارات.","");if(permission==="granted")new Notification("Pulse",{body:"الإشعارات جاهزة!"});}catch{toast("تعذّر تفعيل الإشعارات في هذا المتصفح.","error");}});
$("#markAllRead").addEventListener("click",()=>{notifications=notifications.map(n=>({...n,read:true}));write(STORE.notifications,notifications);renderNotifications();toast("تم تحديد الإشعارات كمقروءة.");});
$("#logoutButton").addEventListener("click",async()=>{if(sb)await sb.auth.signOut();else localStorage.removeItem(STORE.demoUser);currentUser=null;serverPlan="guest";updateProfile();populateSettings();updatePlanUI();toast("تم تسجيل الخروج.");});
$("#authForm").addEventListener("submit",async e=>{
  e.preventDefault();const email=$("#authEmail").value.trim(),password=$("#authPassword").value;
  if(sb){
    const result=authMode==="login"?await sb.auth.signInWithPassword({email,password}):await sb.auth.signUp({email,password});
    if(result.error){toast(result.error.message,"error");return;}
    currentUser=result.data.user||null;serverPlan=currentUser?"standard":"guest";updateProfile();populateSettings();await refreshSubscription();$("#authModal").classList.add("hidden");
    toast(authMode==="login"?"تم تسجيل الدخول.":"تم إنشاء الحساب. تحقق من بريدك إذا طلب Supabase ذلك.");
  } else {
    const demo={email,name:settings.name||email.split("@")[0],demo:true};write(STORE.demoUser,demo);currentUser=demo;serverPlan="standard";settings.name=settings.name||demo.name;write(STORE.settings,settings);updateProfile();populateSettings();$("#authModal").classList.add("hidden");
    toast("تم الدخول للوضع التجريبي على هذا الجهاز فقط.");
  }
});
$("#year").textContent=new Date().getFullYear();
initCountries();
applyTheme(settings.theme||"dark");
$("#appVersion").textContent=APP_VERSION;
populateSettings();renderStepCounter();
renderHabits();renderNotes();renderFitness();renderNotifications();updateProfile();
refreshAuth();
$("#todayLabel").textContent=new Date().toLocaleDateString("ar-EG",{weekday:"long",month:"long",day:"numeric"});
if(!read("pulse_welcome_notified_v1",false)){addNotification("مرحبًا بك في Pulse","ابدأ بإضافة عادة أو كتابة ملاحظة أو تسجيل نشاط.","✦");write("pulse_welcome_notified_v1",true);}
checkScheduledReminders();setInterval(checkScheduledReminders,30000);
if(!supabaseReady){$("#authHelp").textContent="وضع تجريبي: الحساب محلي على هذا الجهاز فقط. لتسجيل دخول حقيقي من أجهزة مختلفة، أضف إعدادات Supabase كما هو موضح في README.";}
