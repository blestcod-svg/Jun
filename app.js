(function(){
var C=window.CONFIG,D=window.ITEMS,ALIAS=window.ALIAS;
var FLAT=[];D.forEach(function(s){s[2].forEach(function(t){FLAT.push({g:s[1],t:t.replace(/^\*/,"")})})});

/* ---------- 今日事項比對（與先前 Apps Script 版相同） ---------- */
function norm_(s) { return String(s).replace(/[（(][^）)]*[）)]/g, '').replace(/^\*/, '').replace(/[\s*＊、，,。.：:；;「」『』]/g, ''); }
function bigrams_(s) { var o = {}; for (var i = 0; i < s.length - 1; i++) o[s.substr(i, 2)] = 1; return o; }
function sim_(a, b) {
  var x = bigrams_(a), y = bigrams_(b), n = 0, u = 0, k;
  for (k in x) { u++; if (y[k]) n++; }
  for (k in y) if (!x[k]) u++;
  return u ? n / u : 0;
}

// 傳入一則「🧹今日清潔」文字，回傳 {name, subs, ids}（ids＝對應的稽核項目 index，從 0 起算）
function matchTask_(text) {
  var nm = (text.match(/『([^』]+)』/) || [])[1] || '';
  var subs = text.split(/↪\uFE0F?/).slice(1).map(function (s) { return s.replace(/\s+/g, ' ').trim(); }).filter(String);
  var n = norm_(nm); n = ALIAS[n] || n;
  var ids = [];
  function add(i) { if (ids.indexOf(i) < 0) ids.push(i); }
  // 以事項名稱對應稽核大項：先找完全相同，找不到才用包含關係
  if (n.length >= 2) {
    FLAT.forEach(function (x, i) { if (norm_(x.g) === n) add(i); });
    if (!ids.length) FLAT.forEach(function (x, i) { var g = norm_(x.g); if (g.length >= 2 && (n.indexOf(g) >= 0 || g.indexOf(n) >= 0)) add(i); });
  }
  ids.sort(function (a, b) { return a - b; });
  return { name: nm || text.split('\n')[1] || '清潔事項', subs: subs, ids: ids };
}


/* ---------- CSV 解析（支援儲存格內換行） ---------- */
function parseCsv(t){var rows=[],r=[],f="",q=false,i=0;
for(;i<t.length;i++){var c=t[i];
if(q){if(c==='"'){if(t[i+1]==='"'){f+='"';i++}else q=false}else f+=c}
else if(c==='"')q=true;else if(c===","){r.push(f);f=""}
else if(c==="\n"||c==="\r"){if(c==="\r"&&t[i+1]==="\n")i++;r.push(f);rows.push(r);r=[];f=""}else f+=c}
if(f!==""||r.length){r.push(f);rows.push(r)}return rows}

/* ---------- 狀態 ---------- */
var L=[],G=[],cur="全部",kw="",mode="today",TD=null,TDERR=false,still=false;
var MAN=[],MSHA=null,LOCAL={},ADMIN=false,TOKEN="";
try{TOKEN=localStorage.getItem("ghtoken")||""}catch(e){}
// 自動從網址判斷 GitHub 帳號與 repo（https://帳號.github.io/repo/）；自訂網域才需要在 config.js 填寫
if(!C.owner){var _m=location.hostname.match(/^([^.]+)\.github\.io$/);if(_m){C.owner=_m[1];C.repo=location.pathname.split("/")[1]||(_m[1]+".github.io")}}
if(!C.branch)C.branch="main";
D.forEach(function(s){if(G.indexOf(s[1])<0)G.push(s[1]);s[2].forEach(function(t){L.push({id:L.length,sec:s[0],g:s[1],k:t[0]==="*",c:s[0].charAt(0)==="五",t:t.replace(/^\*/,"")})})});
function el(n,c,x){var e=document.createElement(n);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
function pad(n){return("00"+n).slice(-3)}
function $(id){return document.getElementById(id)}

/* ---------- 照片清單（photos.json） ---------- */
function photos(num){var o={ok:[],bad:[]};MAN.forEach(function(p){if(p.k===num&&o[p.t])o[p.t].push(p)});
o.ok.sort(function(a,b){return a.n<b.n?-1:1});o.bad.sort(function(a,b){return a.n<b.n?-1:1});return o}
function counts(){var c={};MAN.forEach(function(p){c[p.k]=(c[p.k]||0)+1});return c}
function thumbSrc(p){return LOCAL[p.n]?LOCAL[p.n].t:"photos/t/"+encodeURIComponent(p.n)}
function fullSrc(p){return LOCAL[p.n]?LOCAL[p.n].f:"photos/"+encodeURIComponent(p.n)}
function loadManifest(cb){
if(ADMIN){apiManifest().then(cb).catch(function(){cb()});return}
fetch("photos.json?t="+Date.now()).then(function(r){return r.ok?r.json():[]}).then(function(j){MAN=j||[];cb()}).catch(function(){MAN=[];cb()})}

/* ---------- GitHub API（管理模式：新增／刪除照片） ---------- */
function gh(method,path,body){
return fetch("https://api.github.com/repos/"+C.owner+"/"+C.repo+path,{method:method,headers:{Authorization:"Bearer "+TOKEN,Accept:"application/vnd.github+json"},body:body?JSON.stringify(body):undefined})
.then(function(r){return r.json().then(function(j){if(!r.ok){var e=new Error(j.message||("HTTP "+r.status));e.status=r.status;throw e}return j})})}
function encPath(p){return p.split("/").map(encodeURIComponent).join("/")}
function b64u(s){return btoa(unescape(encodeURIComponent(s)))}
function fromB64u(b){return decodeURIComponent(escape(atob(b.replace(/\n/g,""))))}
function putFile(path,b64,msg,sha){var b={message:msg,content:b64,branch:C.branch};if(sha)b.sha=sha;return gh("PUT","/contents/"+encPath(path),b)}
function apiManifest(){return gh("GET","/contents/photos.json?ref="+encodeURIComponent(C.branch)).then(function(j){MSHA=j.sha;try{MAN=JSON.parse(fromB64u(j.content))||[]}catch(e){MAN=[]}}).catch(function(e){if(e.status===404){MSHA=null;MAN=[]}else throw e})}
function saveManifest(msg){return putFile("photos.json",b64u(JSON.stringify(MAN)),msg,MSHA).then(function(r){MSHA=r.content.sha})}
function mutate(fn,msg){fn(MAN);return saveManifest(msg).catch(function(e){
if(e.status===409||e.status===422){return apiManifest().then(function(){fn(MAN);return saveManifest(msg)})}throw e})}
function getSha(path){return gh("GET","/contents/"+encPath(path)+"?ref="+encodeURIComponent(C.branch)).then(function(j){return j.sha})}
function stamp(){var d=new Date(),p=function(n,l){return("000"+n).slice(-(l||2))};return d.getFullYear()+p(d.getMonth()+1)+p(d.getDate())+"-"+p(d.getHours())+p(d.getMinutes())+p(d.getSeconds())+"-"+p(d.getMilliseconds(),3)}
function shrink(f,max,q,cb){var r=new FileReader();r.onload=function(){var im=new Image();im.onload=function(){var s=Math.min(1,max/Math.max(im.width,im.height)),c=document.createElement("canvas");c.width=Math.round(im.width*s);c.height=Math.round(im.height*s);c.getContext("2d").drawImage(im,0,0,c.width,c.height);cb(c.toDataURL("image/jpeg",q))};im.onerror=function(){alert("無法讀取這張圖片");cb(null)};im.src=r.result};r.readAsDataURL(f)}
function upload(num,type,files,lab,done){var i=0;
function next(){if(i>=files.length){done();return}
lab.firstChild.nodeValue="上傳中 "+(i+1)+"/"+files.length+"…";
shrink(files[i],1280,0.8,function(u){if(!u){i++;next();return}
shrink(files[i],360,0.7,function(t){
var name=num+type+"_"+stamp()+".jpg";
putFile("photos/"+name,u.split(",")[1],"新增照片 "+name)
.then(function(){return putFile("photos/t/"+name,t.split(",")[1],"新增縮圖 "+name)})
.then(function(){LOCAL[name]={t:t,f:u};return mutate(function(m){m.push({n:name,k:num,t:type})},"更新照片清單")})
.then(function(){i++;next()})
.catch(function(e){alert("上傳失敗："+e.message+"\n請確認權杖只選了這個 repo，且 Contents 權限是 Read and write。");done()})})})}
next()}
function removePhoto(p,again){if(!confirm("確定刪除這張照片？"))return;
getSha("photos/"+p.n).then(function(sha){return gh("DELETE","/contents/"+encPath("photos/"+p.n),{message:"刪除照片 "+p.n,sha:sha,branch:C.branch})})
.then(function(){return getSha("photos/t/"+p.n).then(function(s){return gh("DELETE","/contents/"+encPath("photos/t/"+p.n),{message:"刪除縮圖 "+p.n,sha:s,branch:C.branch})}).catch(function(){})})
.then(function(){return mutate(function(m){for(var i=m.length-1;i>=0;i--)if(m[i].n===p.n)m.splice(i,1)},"更新照片清單")})
.then(again).catch(function(e){alert("刪除失敗："+e.message)})}

/* ---------- 畫面 ---------- */
function strip(arr,msg,again){var w=el("div","ph");if(!arr.length)return el("div","empty",msg);
arr.forEach(function(p){var f=el("div","pf"),i=el("img");i.src=thumbSrc(p);i.loading="lazy";
i.onerror=function(){if(!this.dataset.f){this.dataset.f=1;this.src=fullSrc(p)}};
i.onclick=function(){var o=$("ov"),im=o.firstChild;o._n=p.n;im.src=thumbSrc(p);o.classList.add("show");
var big=new Image();big.onload=function(){if(o.classList.contains("show")&&o._n===p.n)im.src=big.src};big.src=fullSrc(p)};
f.appendChild(i);
if(ADMIN){var x=el("button","dx","✕");x.onclick=function(){removePhoto(p,again)};f.appendChild(x)}
w.appendChild(f)});return w}
function card(it){var num=pad(it.id+1),c=el("div","card"),h=el("div","hd"),t=el("div","t"),cnt=CNT[num],
b=el("div",it.k||it.g==="重點項目"?"b k":"b",it.c?"自訂項目":it.g==="重點項目"?"重點項目":it.k?"重點 10分":"4分");
t.appendChild(el("div","g","#"+num+"　"+it.g+(cnt?"　📷"+cnt:"")));t.appendChild(el("div","",it.t));h.appendChild(t);h.appendChild(b);h.appendChild(el("span","cv","›"));
var d=el("div","bd"),ni=el("div","in"),pd=el("div","pad"),A=el("div"),B=el("div"),filled=false;ni.appendChild(pd);d.appendChild(ni);
pd.appendChild(el("div","lab ok","✅ 合格示範（拿滿分的樣子）"));pd.appendChild(A);
pd.appendChild(el("div","lab bad","⚠️ 常見扣分示範"));pd.appendChild(B);
function addBtn(type){var l=el("label","add","＋ 新增照片（可一次選多張）"),f=el("input");f.type="file";f.accept="image/*";f.multiple=true;f.style.display="none";f.onchange=function(){upload(num,type,[].slice.call(f.files),l,fill)};l.appendChild(f);return l}
function fill(){A.innerHTML="";B.innerHTML="";var ph=photos(num);A.appendChild(strip(ph.ok,"照片待補",fill));B.appendChild(strip(ph.bad,"照片待補",fill));if(ADMIN){A.appendChild(addBtn("ok"));B.appendChild(addBtn("bad"))}}
h.onclick=function(){c.classList.toggle("open");if(!filled&&c.classList.contains("open")){filled=true;fill()}};
c.appendChild(h);c.appendChild(d);return c}
var CNT={};
function showAll(){var m=$("m");m.innerHTML="";var last="",n=0;
L.forEach(function(it){if(cur!=="全部"&&it.g!==cur)return;if(kw&&(it.t+it.g).indexOf(kw)<0)return;n++;if(it.sec!==last){last=it.sec;m.appendChild(el("div","sec",it.sec))}m.appendChild(card(it))});
if(!n)m.appendChild(el("div","empty","找不到符合的項目"))}
function showToday(){var m=$("m");m.innerHTML="";
if(!TD){m.appendChild(el("div",TDERR?"empty":"empty ld",TDERR?"無法讀取今日事項，請改用「全部項目」查詢":"載入今日事項中…"));return}
m.appendChild(el("div","sec","📅 "+TD.date+"　今日清潔事項"));
if(!TD.tasks.length)m.appendChild(el("div","empty","今天沒有清潔事項"));
TD.tasks.forEach(function(t){m.appendChild(el("div","tn","🧹 "+t.name));
if(!t.ids.length)m.appendChild(el("div","g","稽核表沒有對應的項目，無照片對照"));
t.ids.forEach(function(id){m.appendChild(card(L[id]))})})}
function stagger(){[].forEach.call(document.querySelectorAll("#m .card"),function(c,i){c.style.animationDelay=Math.min(i,14)*35+"ms"})}
function render(){CNT=counts();var m=$("m");m.className=still?"still":"";still=false;
$("tools").style.display=mode==="all"?"block":"none";$("seg").setAttribute("data-i",mode==="all"?1:0);
$("t1").classList.toggle("on",mode==="today");$("t2").classList.toggle("on",mode==="all");mode==="all"?showAll():showToday();stagger()}

var cs=$("chips");
["全部"].concat(G).forEach(function(g){var b=el("button","chip"+(g==="全部"?" on":""),g);b.onclick=function(){cur=g;[].forEach.call(cs.children,function(x){x.classList.toggle("on",x===b)});render()};cs.appendChild(b)});
$("q").oninput=function(e){kw=e.target.value.trim();still=true;render()};
$("t1").onclick=function(){mode="today";render()};
$("t2").onclick=function(){mode="all";render()};
$("ov").onclick=function(){this.classList.remove("show")};

/* ---------- 管理模式 ---------- */
var mg=$("mg"),pr=$("pinrow");
function enterAdmin(){ADMIN=true;mg.textContent="🔓 管理中（點此登出）";pr.style.display="none";loadManifest(function(){render()})}
mg.onclick=function(){
if(ADMIN){if(!confirm("要登出管理模式嗎？（會清除這支手機上儲存的權杖）"))return;ADMIN=false;TOKEN="";try{localStorage.removeItem("ghtoken")}catch(e){}mg.textContent="🔒 管理";loadManifest(render);return}
if(!C.owner||!C.repo){alert("無法判斷 GitHub 帳號與 repo，請在 config.js 填入 owner 與 repo");return}
if(TOKEN){enterAdmin();return}
pr.style.display=pr.style.display==="flex"?"none":"flex"};
$("pinok").onclick=function(){var v=$("pin").value.trim();if(!v)return;TOKEN=v;
gh("GET","").then(function(j){if(j.permissions&&j.permissions.push===false){alert("這個權杖沒有寫入權限，請確認 Contents 是 Read and write");TOKEN="";return}
if(j.default_branch)C.branch=j.default_branch;
try{localStorage.setItem("ghtoken",v)}catch(e){}$("pin").value="";enterAdmin()}).catch(function(e){TOKEN="";alert("驗證失敗："+e.message)})};

/* ---------- 啟動 ---------- */
function loadToday(){
fetch(C.sheetCsv+(C.sheetCsv.indexOf("?")<0?"?":"&")+"t="+Date.now()).then(function(r){if(!r.ok)throw new Error(r.status);return r.text()}).then(function(t){
var vals=parseCsv(t).map(function(r){return String(r[0]||"").trim()}).filter(String);
TD={date:vals[0]||"",tasks:[]};vals.slice(1).forEach(function(v){if(v.indexOf("今日清潔")>=0)TD.tasks.push(matchTask_(v))});render()
}).catch(function(){TDERR=true;render()})}
render();
loadManifest(function(){still=true;render()});
loadToday();
window.__t={matchTask_:matchTask_,parseCsv:parseCsv,FLAT:FLAT};
})();
