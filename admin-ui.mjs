// Remote labels are text only. Only validated HTTPS destinations become review links.
export function page(nonce){return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>Moovie · 私人订阅</title>
<style nonce="${nonce}">
:root{color-scheme:light dark;--bg:#f4f6f9;--card:#fff;--ink:#172337;--muted:#5a687d;--accent:#176554;--line:#dce3e9;--tint:#e1f4ed;--warn:#9b4709;--warm:#fff2db;--bad:#aa3447;--pink:#ffebec}
@media(prefers-color-scheme:dark){:root{--bg:#10151e;--card:#1a2230;--ink:#eeeff4;--muted:#a2b1c6;--line:#303b4c;--accent:#80dfc2;--tint:#163d37;--warn:#ffc681;--warm:#463319;--bad:#ff9a9a;--pink:#48222c}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.6 system-ui,"Microsoft YaHei",sans-serif}main{max-width:1140px;padding:0 28px;margin:0 auto 60px}h1,h2,p{margin:0}h1{font-size:25px;letter-spacing:-.5px}h2{font-size:19px}p,small,.hint{color:var(--muted);font-size:13px}button,input,select{font:inherit;color:inherit;background:var(--card);border:1px solid var(--line);border-radius:9px;padding:8px 13px;min-width:0}button{font-size:14px;cursor:pointer;font-weight:550;white-space:nowrap}button:hover,button.active{background:var(--tint);color:var(--accent);border-color:transparent}button:disabled{opacity:.52;cursor:default}.primary,.primary:hover{background:#13735c;color:white;border-color:transparent}.primary:hover{background:#0c5b49}input[type=checkbox]{width:17px;height:17px;accent-color:#13735c;vertical-align:middle;margin:0 6px 0 0}label{cursor:pointer}input:focus,select:focus,button:focus-visible{outline:2px solid #299d89;outline-offset:2px}header,nav,.flex,.actions,.between{display:flex;align-items:center;flex-wrap:wrap;gap:10px}header,.between{justify-content:space-between}header{padding:26px 0 20px}.brand{display:flex;gap:12px;align-items:center}.mark{display:grid;place-items:center;background:#13735c;color:white;width:42px;height:42px;border-radius:13px;font:bold 25px system-ui}.brand small{letter-spacing:1px}.metrics{display:grid;grid-template-columns:repeat(4,1fr);gap:14px;margin:10px 0 18px}.metrics button{text-align:left;background:var(--card);border:1px solid var(--line);padding:16px 20px;border-radius:15px;color:var(--ink);white-space:normal}.metrics button:hover{border-color:var(--accent)}.metrics b{display:block;font-size:31px;line-height:1.35;font-variant-numeric:tabular-nums}.metrics button:nth-child(3) b{color:var(--warn)}.metrics button:nth-child(4) b{color:var(--bad)}nav{gap:4px;margin:18px 0 12px}nav button{background:none;border:0;font-size:15px}.panel,dialog{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:22px}.row{display:flex;align-items:center;gap:14px;border-top:1px solid var(--line);padding:16px 0}.row:last-child{padding-bottom:0}.grow{flex:1;min-width:0;overflow-wrap:anywhere}.actions{gap:6px}.actions button{padding:6px 10px;font-size:13px}.line{margin:14px 0}.num{color:var(--muted);font-size:13px;font-weight:bold;letter-spacing:1px}.pill{border-radius:6px;background:var(--tint);color:var(--accent);padding:3px 8px;white-space:nowrap;font-size:12px;font-weight:600}.bad{color:var(--bad)}.pill.bad{background:var(--pink)}.warn{color:var(--warn)}.pill.warn{background:var(--warm)}.quiet{background:var(--bg);color:var(--muted)}.sub{font-size:14px}#login{max-width:400px;margin:16vh auto 0;padding:32px}#login input[type=password],#login button,dialog input{width:100%}#notice{position:fixed;bottom:24px;left:50%;transform:translateX(-50%);z-index:3;max-width:92%;padding:10px 17px;border-radius:12px;background:#18302f;color:#fff;box-shadow:0 7px 25px #0002}dialog{width:min(440px,94vw);color:inherit}dialog::backdrop{background:#0b162362}dialog input{margin:5px 0 12px}.empty{text-align:center;padding:36px 0}.filters{padding:15px 0;position:sticky;top:0;background:var(--card);z-index:1}.filters input[type=search]{flex:1;min-width:120px}.filters select{max-width:200px}.pick{padding:6px 0}.item:hover{background:var(--bg)}.settings{max-width:700px}.settings .row{justify-content:space-between}.busy{opacity:.7;pointer-events:none}[hidden]{display:none!important}
@media(max-width:720px){main{padding:0 14px}.panel{padding:15px}.metrics{grid-template-columns:repeat(2,1fr);gap:9px}.metrics button{padding:12px}.metrics b{font-size:25px}.row{flex-wrap:wrap;gap:9px}.actions{width:100%}.row .grow{min-width:50%}nav button{padding:8px 9px;font-size:14px}.brand small{display:none}.filters{position:static}.filters input[type=search]{width:100%;flex-basis:100%}.filters select{max-width:48%}.filters .between{gap:6px}.num{display:none}header{padding:18px 0 9px}header .flex button{padding:7px 10px}}
.review-links{display:flex;flex-wrap:wrap;gap:6px 12px;margin-top:7px}
.review-links a{display:inline-flex;flex-wrap:wrap;align-items:center;gap:2px 6px;border:1px solid var(--line);padding:5px 9px;border-radius:8px;text-decoration:none;font-size:13px;font-weight:600;color:var(--accent);background:var(--card);max-width:100%}
.review-links a:hover,.review-links a:focus-visible{border-color:var(--accent);background:var(--tint)}.review-links small{font-size:12px;font-weight:400;overflow-wrap:anywhere;min-width:0}
@media(max-width:720px){.review-links a{min-height:40px}.item input{margin-top:4px}.item{align-items:flex-start;display:grid;grid-template-columns:auto minmax(0,1fr) auto}.item .grow{display:contents}.item .grow>*{grid-column:2/-1}.item .grow>label{grid-column:2}.item .pill{grid-area:1/3}.item .grow>p,.item .grow>label{overflow-wrap:anywhere}}
#stats,.summary{display:flex;flex-wrap:wrap;align-items:center;gap:5px 16px;font-size:13px;padding:10px 14px;background:var(--card);border:1px solid var(--line);border-radius:12px;margin:6px 0 12px}#stats span:last-child{font-weight:650;color:var(--accent)}
.filters .flex,.pick .flex{gap:6px}.filters select,.filters input,.pick button{padding:7px 9px;font-size:14px}.filters .pick{margin-top:6px}.tags{gap:5px;margin:4px 0}.route .num{display:block;min-width:24px;color:var(--accent);text-align:center}.route .actions{max-width:365px;justify-content:flex-end}.route .grow{min-width:0}.route .flex b,.item b{overflow-wrap:anywhere}.row .status{font-size:13px;color:var(--accent)}.row .status.warn{color:var(--warn)}.check button{padding:4px 10px;font-size:13px}.check{border-color:var(--accent);justify-content:space-between}.check p{color:var(--ink)}
#markField select{display:block;width:100%;margin:6px 0 18px}#notice{pointer-events:none;width:max-content}#notice button{pointer-events:auto;color:#c9ffef;background:transparent;padding:0 3px;border:0;margin-left:12px;text-decoration:underline}#adult{appearance:none;width:46px;height:26px;border-radius:99px;padding:3px;flex:none;background:var(--muted);cursor:pointer;border:none}#adult:checked{background:#13735c}#adult:before{display:block;content:'';width:20px;height:20px;border-radius:50%;background:#fff}#adult:checked:before{transform:translateX(20px)}
@media(max-width:720px){.route .actions{justify-content:start;max-width:none}.route .num{align-self:flex-start}.route .actions button,.pick button{font-size:13px;padding:7px}.item .tags{grid-column:2/-1}.item .grow>label{grid-column:2/-1}.item{grid-template-columns:auto minmax(0,1fr)}.item .grow>*{max-width:100%}.filters select{flex:1;max-width:none;min-width:115px}.filters .between{align-items:stretch}.filters .pick .flex{width:100%}#stats{gap:4px 12px}.route .flex b{min-width:0}nav{gap:2px}nav button{padding:7px}}
#orderHint{margin-top:6px}#orderHint.preview,.route .next{color:var(--accent);font-weight:600}.route .next{white-space:nowrap}.route .pick-route{display:flex;align-items:center;gap:5px;flex:none}.pick-route input{margin:0}.row .status:not(:empty){display:flex;align-items:center;flex-wrap:wrap;gap:2px 14px;flex-basis:100%;overflow-wrap:anywhere}.advice{font-size:13px;color:var(--muted)}.warn .advice{color:inherit}
@media(max-width:720px){.route .pick-route{align-self:flex-start}.route .grow{min-width:0}.route .num{min-width:16px}.route .next{white-space:normal}.route .actions{width:100%}#released .filters button{padding:7px;font-size:13px}#released .filters .pick{margin-top:10px}}
#note{overflow-wrap:anywhere}.tags .review-allow{margin-left:auto;padding:6px 10px;color:var(--accent);background:var(--tint);font-size:13px}.tags .review-allow:hover{border-color:var(--accent)}
#resourceDialog{width:min(540px,94vw)}#resourceForm label{display:block;margin-top:10px}#resourceForm input{margin:3px 0}#resourceError{margin:6px 0}.review-links button{font-size:13px;padding:5px 10px}.route .actions{max-width:308px}.route .actions button{flex:none}
.settings h3{font-size:16px;margin:22px 0 8px}.settings .config{border-top:1px solid var(--line);padding:12px 0;gap:10px 18px}.config label{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.config input[type=number]{width:78px}.settings p{margin:5px 0}.settings .config input[type=checkbox]{margin:0 4px 0 0;flex:none}.settings .config label:has(input[type=checkbox]){flex-wrap:nowrap}.comparison{background:var(--bg);border-radius:10px;padding:10px 12px;margin:10px 0 0;overflow-wrap:anywhere;font-size:13px}.comparison a{color:var(--accent);overflow-wrap:anywhere}.comparison button,#healthBar button{padding:5px 9px;font-size:13px}.comparison .candidate{border-top:1px solid var(--line);padding:9px 0 4px;margin-top:8px}.comparison .flex{margin-top:6px}.comparison .status{margin:5px 0}.comparison .address{display:block;margin:3px 0}.comparison .address strong{margin-right:6px}#healthBar{margin-top:8px}#healthBar .warn{font-weight:600;background:var(--warm)}.route .grow,.item .grow{overflow-wrap:anywhere}.filters .flex select{min-width:0}
@media(max-width:720px){.filters .flex select{min-width:110px}.comparison button{white-space:normal}.settings .config{align-items:start}.settings label{font-size:14px}.settings .config>label{flex-basis:100%}.settings .config #period{max-width:59%}}
</style></head><body><main>
<form id="login" class="panel" hidden><div class="brand"><span class="mark">M</span><h1>Moovie</h1></div><h2 class="line">私人订阅管理</h2>
<label>管理密码<input id="password" type="password" class="line" autocomplete="current-password" required maxlength="256"></label>
<label class="sub"><input id="remember" type="checkbox">在此设备记住7天</label><button class="primary line">登录</button><p id="loginHint" role="alert"></p></form>
<div id="app" hidden><header><div class="brand"><span class="mark">M</span><h1>Moovie</h1><small>私人订阅</small></div>
<div class="flex"><button id="undo" disabled>撤销上一步</button><button id="refresh" class="primary">立即更新</button><button id="logout">退出</button></div></header>
<div class="between"><div class="flex"><label for="format" class="sub">订阅格式</label><select id="format"><option value="sub">Moovie · Base58</option><option value="tvbox">TVBox · 单仓 sites</option><option value="tvbox-list">TVBox · 多仓 urls</option></select><button id="getLink">查看订阅链接</button></div><small>共享同一份放行清单，切换不影响旧链接。</small></div>
<div class="metrics" id="metrics"></div><div class="between"><p id="schedule"></p><p id="health"></p></div>
<div id="stats" aria-label="启用来源合并统计"></div>
<div id="healthBar" class="flex"><small id="healthTime"></small><button id="healthRefresh">刷新测速结果</button><button id="failureNotice" class="warn" hidden></button><button id="reviewNotice" class="warn" hidden></button></div>
<nav><button data-tab="sources">订阅来源</button><button data-tab="resources">资源审核</button><button data-tab="released">实际放行</button><button data-tab="settings">系统设置</button><button data-tab="history">操作记录</button></nav>
<div id="checkPanel" class="summary check" hidden><div><p id="checkStatus" role="status"></p><small>仅检查服务器能否读取视频列表。耗时不是播放速度，未通过不代表播放器一定不能用，也不会自动屏蔽。</small></div><button id="stopCheck">停止后续测试</button></div>
<section class="panel" id="sources"><div class="between"><h2>订阅来源</h2><div class="flex"><select id="feedSort" aria-label="来源列表排序"></select><button id="add">＋ 添加来源</button></div></div>
<p class="line">按来源优先级合并。去重按接口线路计算，与屏蔽分开统计。更新失败时沿用该来源上次成功的清单。</p><div id="feeds"></div></section>
<section class="panel" id="resources" hidden><div class="between"><h2>资源审核</h2><button id="reviewAdd">＋ 手动添加资源</button></div><p id="policy"></p><button id="reviewHint" class="line warn" hidden></button>
<p>每行一个资源链接，直连和加速分开审核。单独放行不受勾选影响；批量放行只处理勾选的链接。</p>
<div class="filters"><div class="flex"><input type="search" id="search" placeholder="搜索名称、接口或网站" aria-label="搜索名称、接口或网站"><select id="scope" aria-label="审核状态"><option value="pending">未人工审核</option><option value="review">已放行待复核</option><option value="similar">待审核 · 名称相似</option><option value="exclude">屏蔽情况 · 已排除</option><option value="adult">成人网址</option><option value="manual">手动屏蔽</option><option value="accepted">已放行</option><option value="all">全部资源</option></select><select id="rowHealth" aria-label="审核测速筛选"></select><select id="from" aria-label="所属来源"></select><select id="rowSort" aria-label="审核列表排序"></select></div>
<p id="failureScopeHint" hidden>按失败地址去重，手改和来源可能同列在一条线路下。请核对标记，勾选操作只处理当前线路，不处理其来源地址。</p>
<div class="between pick"><label class="sub"><input type="checkbox" id="all"><span id="totals"></span></label><div class="flex"><button id="checkSelected">测试所选</button><button id="mark">改成人标记</button><button id="block" class="bad">屏蔽</button><button id="allow" class="primary" hidden>放行所选</button></div></div></div><div id="rows"></div></section>
<section class="panel" id="released" hidden><div class="between"><h2>实际放行</h2><div class="flex"><span id="routeCount" class="pill"></span><button id="addResource">＋ 手动添加资源</button></div></div>
<p>选择排序先预览，点击应用排序到订阅后，Moovie和TVBox才会按新顺序返回网站。单条可直接指定序号。</p>
<div class="filters"><div class="flex"><input type="search" id="routeSearch" placeholder="搜索放行名称、接口或网站" aria-label="搜索放行线路"><select id="routeScope" aria-label="内容标记"><option value="all">全部线路</option><option value="adult">仅成人</option><option value="normal">仅非成人</option><option value="auto">自动放行</option></select><select id="routeHealth" aria-label="放行测速筛选"></select><select id="routeFrom" aria-label="线路来源"></select><select id="routeSort" aria-label="放行列表排序"></select><button id="applyOrder" class="primary" disabled>应用排序到订阅</button><button id="checkListed">测试当前列表</button></div>
<p id="orderHint" role="status"></p>
<div class="between pick"><label class="sub"><input type="checkbox" id="routeAll"><span id="routeTotals"></span></label><div class="flex"><button id="routeCheck">测试所选</button><button id="routeMark">改成人标记</button><button id="routeBlock" class="bad">屏蔽</button></div></div></div><div id="routes"></div></section>
<section class="panel settings" id="settings" hidden><h2>系统设置</h2>
<h3>来源更新</h3><div class="between config"><label for="period">来源更新周期</label><select id="period"></select></div>
<p>所有启用来源共用这个周期。也可以在订阅来源里单独更新，失败的来源沿用上次成功的清单。</p>
<h3>线路测速</h3>
<div class="between config"><label><input type="checkbox" id="checkAuto">开启自动测速</label><label>来源更新后 <input type="number" min="1" max="60" required id="checkDelay"> 分钟开始</label></div>
<div class="flex config"><label><input id="checkReleased" type="checkbox">已放行线路</label><label><input id="checkExcluded" type="checkbox">已排除及待审核线路</label><label><input id="checkCompare" type="checkbox">对比手改与来源地址</label></div>
<p>自动、手动更新都会触发。后台分批读取接口首页，保存最近测试结果，不测试播放。测速不改变订阅，关闭自动测速会取消后续批次。</p>
<h3>异常提醒</h3>
<p><b>全链接失败提醒</b> · 所有纳入自动测速的接口分别计数，包括手动添加、已排除、待审核及参与对比的来源地址。达到以下门槛会在页首提醒，不改变放行或屏蔽状态。</p>
<div class="between config"><label>连续失败天数 <input type="number" min="1" max="30" required id="checkDays"> 天</label><label>每天至少失败 <input type="number" min="1" max="48" required id="checkDaily"> 次</label></div>
<p id="thresholdNote"></p>
<p>按北京时间自然日统计，仅自动测速计数。当天测通不抵消之前的失败，整天未达门槛会中断连续计数。</p>
<h3>手改地址复核</h3>
<p>仅对已放行、且有不同来源地址的手改线路额外提醒。达到同一门槛后进入「已放行待复核」，保留手改地址，等你决定。</p>
<div class="config"><label><input id="checkRequireSource" type="checkbox">只在同一轮来源正常、手改失败时计入复核</label><p id="sourceCondition"></p></div>
<h3>内容过滤</h3>
<div class="row"><div class="grow"><label for="adult"><b>屏蔽成人网址</b></label><p>默认开启。识别结果可用人工标记更正，已人工放行的成人资源仍会标明成人。</p></div><input id="adult" type="checkbox" role="switch" checked aria-label="屏蔽成人网址" title="清除成人资源"></div>
<div class="row"><div><b>待审核和手动屏蔽的资源始终不放行</b><p>关闭开关只会放行仅因成人规则被拦截的资源。重新开启后，未获人工放行的成人资源会再次被拦截。</p></div></div><button id="saveSettings" class="primary line">保存并重新合并</button></section>
<section id="history" class="panel" hidden><div class="between"><h2>操作记录</h2><select id="logSort" aria-label="操作记录排序"><option value="recent">最近优先</option><option value="old">最早优先</option><option value="name">按操作名称</option></select></div><p class="line">最近40次操作，时间为北京时间。可撤销或重做最近一次修改，批量操作算一步。再次修改会替换记录，手动或定时更新来源后不能再撤销。</p><div id="logs"></div></section></div>
<dialog id="linkDialog"><h2>私人订阅链接</h2><p class="line">持有链接的人可以读取已放行的资源。请复制到可信播放器，不要公开或截图。</p><input readonly id="privateLink" aria-label="私人订阅链接"><button id="closeLink">关闭</button></dialog>
<dialog id="edit"><form id="editor"><h2 id="title"></h2><label>来源名称<input required id="name" maxlength="48"></label><label>HTTPS订阅地址<input required id="url" type="url" maxlength="1024" autocomplete="off"></label><p id="tested" class="line" role="status"></p><div class="between"><button type="button" id="test">测试来源</button><div class="flex"><button type="button" id="cancel">取消</button><button class="primary">验证并保存</button></div></div></form></dialog>
<dialog id="resourceDialog" aria-labelledby="resourceTitle"><form id="resourceForm" autocomplete="off">
<h2 id="resourceTitle"></h2><p id="resourceNote"></p>
<label>资源名称<input id="resourceName" required maxlength="100"></label>
<label>资源接口地址（HTTPS）<input id="resourceApi" required type="url" maxlength="1024" spellcheck="false" placeholder="填写采集接口，不是订阅链接"></label>
<label>网站地址（选填）<input id="resourceDetail" type="url" maxlength="1024" spellcheck="false" placeholder="留空使用接口所在域名"></label>
<p id="resourcePolicy" class="line"></p><p id="resourceError" class="bad" role="alert"></p>
<div class="between"><div><button type="button" id="resourceReset" hidden>恢复来源原值</button><button type="button" id="resourceDelete" class="bad" hidden>删除手动资源</button></div>
<div class="flex"><button type="button" id="resourceCancel">取消</button><button id="saveResource" class="primary">保存资源</button><button id="publishEdit" class="primary" hidden>保存并放行新地址</button></div></div>
</form></dialog>
<dialog id="confirm"><h2 id="question"></h2><p id="note" class="line"></p><label id="markField" hidden>内容标记<select id="markValue"><option value="keep">保持原标记</option><option value="adult">标记为成人</option><option value="normal">标记为非成人</option><option value="reset">恢复自动识别</option></select></label>
<label id="routeField" hidden><span id="routeLabel"></span><input id="routeValue" autocomplete="off"></label>
<div class="flex"><button id="no">取消</button><button class="primary" id="yes">确认</button></div></dialog>
<div id="notice" role="status" hidden></div></main><script nonce="${nonce}">${client}</script></body></html>`}

const client=String.raw`(()=>{
  'use strict';
  const $=id=>document.getElementById(id);
  const el=(tag,cls,text)=>{const node=document.createElement(tag);node.className=cls;if(text!=null)node.textContent=text;return node};
  const button=(text,fn,cls='')=>{const b=el('button',cls,text);b.type='button';b.onclick=fn;return b};
  const clock=t=>t?new Date(t*1000).toLocaleString('zh-CN',{hour12:false,timeZone:'Asia/Shanghai',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'}):'暂无';
  const period=t=>!t?'仅手动':t<3600?'每30分钟':'每'+t/3600+'小时';
  const labels={pending:'未人工审核',accepted:'已放行',manual:'手动屏蔽',adult:'成人网址屏蔽'};
  const actions={adopt:'采用来源地址',keep:'保留手动地址',tick:'定时更新',refresh:'手动更新',move:'调整顺序',block:'手动屏蔽',pause:'手动屏蔽',mark:'更改成人标记',rename:'线路改名',position:'调整订阅顺序',reorder:'应用排序到订阅',allow:'审核放行',settings:'修改设置',toggle:'切换来源',save:'保存来源',remove:'删除来源',addResource:'手动添加资源',editResource:'编辑资源',resetResource:'恢复来源原值',deleteResource:'删除手动资源',undo:'撤销',redo:'重做'};
  const actionName=h=>actions[h.action]+(h.target?' · '+actions[h.target]:'');
  function failure(status){
    const match=/^http-(\d{3})$/.exec(status);
    if(match){
      const code=Number(match[1]);
      const hint={401:'需要身份验证',403:'拒绝访问',404:'地址不存在',408:'请求超时',410:'资源已移除',429:'请求过于频繁',
        500:'对方服务器出错',502:'网关异常',503:'服务暂不可用',504:'网关超时',530:'上游服务异常（可能无法解析源站）'}[code];
      return 'HTTP '+code+' · '+(hint||(code>=300&&code<400?'地址重定向，未跟随':'请求未成功'));
    }
    return {timeout:'请求超时',network:'网络异常',blank:'返回内容为空',html:'返回网页，不是视频列表',xml:'返回XML，当前仅验证JSON',
      'not-json':'返回内容不是有效的JSON',code:'接口返回码不符合预期',list:'缺少视频列表（list）',fields:'列表缺少有效的视频编号或名称',
      empty:'空列表',size:'响应超过512 KiB',schema:'来源格式或地址不符合要求',parse:'清单解析失败',response:'无法读取清单'}[status]||'请求未成功';
  }
  let state,tab='sources',editId,chosen=new Set(),visible=[],timer,working=false;
  function show(text){clearTimeout(timer);$('notice').textContent=text;$('notice').hidden=false;timer=setTimeout(()=>$('notice').hidden=true,3800)}
  function loggedOut(){$('notice').hidden=true;$('linkDialog').close();$('privateLink').value='';stopChecks();results.clear();picked.clear();state=null;visible=[];listed=[];$('app').hidden=true;$('login').hidden=false;for(const id of ['feeds','logs','rows','from','routes','routeFrom','note','checkStatus'])$(id).replaceChildren();$('editor').reset();$('edit').close();$('resourceDialog').close();editables.clear();$('confirm').close();$('routeValue').value='';$('yes').onclick=null;chosen.clear()}
  async function request(action,fields={}){
    const res=await fetch(location.pathname,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,rev:state?.rev,...fields})});
    if(res.status===401)loggedOut();
    const result=await res.json().catch(()=>({}));
    if(!res.ok){const msgs={blocked:'新地址已手动屏蔽，请先在资源审核中单独解除屏蔽。',login:'密码不正确',rate:'尝试过多，请10分钟后再试',session:'请重新登录',duplicate:'已存在相同地址',last:'至少保留一个启用来源',schema:'来源格式或地址不符合要求',capacity:'超过订阅容量限制，未保存，请减少资源',busy:'正在执行其他更新，请稍后重试',conflict:'数据已变更，请刷新页面再操作',unavailable:'这一步已失效，请刷新页面'};throw Error(msgs[result.error]||failure(result.error||'http-'+res.status))}
    return result;
  }
  async function run(fn){
    if(working)return;working=true;document.body.classList.add('busy');
    try{await fn()}catch(e){if($('edit').open)$('tested').textContent=e.message;else if($('resourceDialog').open)$('resourceError').textContent=e.message;else if(!state)$('loginHint').textContent=e.message;else show(e.message)}
    finally{working=false;document.body.classList.remove('busy')}
  }
  function change(action,data={}){return run(async()=>{
    const prev=state.rev,next=await request(action,data);$('edit').close();$('resourceDialog').close();
    if(['reorder','position'].includes(next.history[0]?.target||action))$('routeSort').value='default';
    render(next);
    if(prev===state.rev)return show('没有变更');
    const result=next.history[0];
    if(action==='refresh')return show('更新完成 · 成功'+result.ok+'路，失败'+result.failed+'路');
    const message=action==='undo'||action==='redo'?'已'+actionName(result):action==='reorder'?'已应用订阅排序':'已保存';
    const resource=['addResource','editResource'].includes(action)&&state.rows.find(r=>r.apis.includes(data.api));
    if(resource&&resource.state!=='accepted'){
      $('search').value=resource.id;$('from').value='';$('rowHealth').value=$('scope').value='all';go('resources');
    }else if(resource&&action==='addResource'){
      $('routeSearch').value=data.api;$('routeFrom').value='';$('routeHealth').value=$('routeScope').value='all';go('released');
    }
    const outcome=resource?' · '+(resource.state==='accepted'?'已放行':labels[resource.kind]):'';
    show(message+outcome+' · '+state.count+'条订阅线路');
    if(state.undo)$('notice').append(button(state.undo.redo?'重做':'撤销',reverse));
  })}
  function reverse(){
    const step=state?.undo;if(!step)return;
    const op=step.redo?'redo':'undo';
    const title=actions[op]+'：'+actions[step.action]+' · '+step.items+' 项？';
    const note=clock(step.at)+'（北京）。确认后订阅线路：'+state.count+' → '+step.count+' 条。'+
      (step.adult!==state.adult?(step.adult?'将开启成人过滤。':'将关闭成人过滤。待审核和手动屏蔽的资源仍不放行。'):'')+
      (step.redo?'重做后仍可撤销。':'再次修改或更新来源前，可以重做这一步。');
    $('notice').hidden=true;ask(title,note,()=>change(op));
  }
  function ask(title,note,fn){
    $('markField').hidden=$('routeField').hidden=true;$('markValue').value='keep';$('markValue').options[0].disabled=false;
    $('yes').disabled=false;$('markValue').onchange=null;$('routeValue').oninput=null;$('question').textContent=title;$('note').textContent=note;$('no').onclick=()=>$('confirm').close();$('yes').onclick=()=>{$('confirm').close();fn()};$('confirm').showModal()}
  function go(key,filter,healthFilter='all'){tab=key;document.querySelectorAll('[data-tab]').forEach(b=>{b.classList.toggle('active',b.dataset.tab===key);$(b.dataset.tab).hidden=b.dataset.tab!==key});if(filter){$('rowHealth').value=healthFilter;$('scope').value=filter;$('from').value='';$('search').value=''}if(key==='resources')list();if(key==='released')routes()}
  document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>go(b.dataset.tab));
  function editor(x){editId=x?.id;$('name').value=x?.name||'';$('url').value=x?.url||'';$('title').textContent=x?'编辑来源':'添加来源';$('tested').textContent='支持Moovie、LunaTV、Base58和监测清单。只检查清单格式，不测试视频接口。';$('edit').showModal()}
  function feed(x,i){
    const row=el('div','row'),txt=el('div','grow'),top=el('div','flex');
    const status=!x.enabled?'已停用':x.error?(x.last?'沿用缓存':'访问失败'):x.last?'正常':'待更新';
    top.append(el('b','',x.name),el('span','pill '+(!x.enabled?'quiet':x.error?'bad':x.last?'':'warn'),status));
    const note=x.last?[x.format,'来源 '+(x.count+x.skipped)+' 条','跳过 '+x.skipped,x.enabled?'去重 '+x.duplicates:'不参与合并','上次成功 '+clock(x.last)]:['尚未获取清单'];
    if(x.error)note.push(failure(x.error));txt.append(top,el('p','',new URL(x.url).hostname),el('p',x.error?'warn':'',note.filter(Boolean).join(' · ')),el('p','',added(x)));
    const tools=el('div','actions');
    for(const by of [-1,1]){const b=button(by===-1?'↑':'↓',()=>change('move',{id:x.id,by}));b.disabled=!state.sources[i+by]||$('feedSort').value!=='default';b.title=by===-1?'提高优先级':'降低优先级';tools.append(b)}
    if(x.enabled)tools.append(button('更新',()=>change('refresh',{id:x.id})));
    tools.append(button('编辑',()=>editor(x)),button(x.enabled?'停用':'启用',()=>change('toggle',{id:x.id})),button('删除',()=>ask('删除来源？',x.name+'将移出订阅。审核决定保留。为方便撤销，地址和清单暂存至下次修改或来源更新。若无其他已放行线路，订阅将不可用。',()=>change('remove',{id:x.id})),'bad'));
    row.append(el('span','num',String(i+1).padStart(2,'0')),txt,tools);return row;
  }
  function count(){
    $('totals').textContent='全选 '+visible.length+' 项 · 已选 '+chosen.size;
    $('all').checked=Boolean(visible.length&&chosen.size===visible.length);$('all').indeterminate=Boolean(chosen.size&&chosen.size!==visible.length);
    $('allow').hidden=!selection('allow').length;
    $('block').disabled=!selection('block').length;
    $('mark').disabled=!chosen.size;$('checkSelected').disabled=Boolean(batch)||!selection('test').length;
  }
  const editables=new Map();
  function resourceEditor(item){
    const dialog=$('resourceDialog'),prior=item?.api;
    $('resourceTitle').textContent=item?'编辑资源':'手动添加资源';
    $('resourceNote').textContent=!item||item.manual?'手动资源独立保存，不需要订阅来源，也不会被同步覆盖。':
      '修改对相同接口的所有来源生效，更新时保留修正，可恢复来源原值。已有的播放器别名优先显示，可用「改名」清除。';
    $('resourcePolicy').textContent='更换资源链接不继承原链接的放行决定。待审核和手动屏蔽的链接不会进入订阅。';
    $('resourceError').textContent='';$('resourceName').value=item?.name||'';
    $('resourceApi').value=prior||'';$('resourceDetail').value=item?.detail||'';
    $('resourceDelete').hidden=!item?.manual;$('resourceReset').hidden=!item?.corrected||!item.candidates?.length;
    const released=prior&&state.released.some(r=>r.api===prior);
    const displayEdit=()=>{
      const switching=released&&prior!==$('resourceApi').value.trim();
      $('publishEdit').hidden=!switching;$('saveResource').textContent=switching?'仅保存，按规则审核':'保存资源';
      if(released)$('resourcePolicy').textContent=switching?'保存并放行将批准这个新地址，保留原序号和别名，不能绕过手动屏蔽。仅保存则不继承原放行决定。':'手动修正优先，来源同步不会覆盖已确认的地址。';
    };
    $('resourceApi').oninput=displayEdit;displayEdit();
    $('resourceForm').onsubmit=e=>{
      e.preventDefault();change(item?'editResource':'addResource',{previous:prior,publish:e.submitter===$('publishEdit'),name:$('resourceName').value.trim(),
        api:$('resourceApi').value.trim(),detail:$('resourceDetail').value.trim()});
    };
    function confirmChange(action,note){
      dialog.close();ask(actions[action]+'？',note,()=>change(action,{previous:prior}));
    }
    $('resourceDelete').onclick=()=>confirmChange('deleteResource','只删除手动添加的条目。若来源中也有同一接口，仍会按审核规则合并。');
    $('resourceReset').onclick=()=>confirmChange('resetResource','撤销这条接口的本地修正，使用来源的最新名称与地址并重新合并。');
    dialog.showModal();
  }
  $('reviewAdd').onclick=$('addResource').onclick=()=>resourceEditor();
  $('resourceCancel').onclick=()=>$('resourceDialog').close();
  $('resourceDialog').onclose=()=>{
    $('resourceApi').oninput=null;$('resourceForm').reset();$('resourceForm').onsubmit=$('resourceDelete').onclick=$('resourceReset').onclick=null;
  };
  function reviewLinks(body,links,review=false){
    for(const pair of links){
      const group=el('div','review-links');
      for(const [key,label] of [['api','资源链接'],['detail','网站链接']]){
        let url;try{url=new URL(pair[key])}catch{continue}
        if(url.protocol!=='https:'||url.username||url.password||url.port||url.hash)continue;
        const a=el('a','');a.href=url.href;a.target='_blank';a.rel='noopener noreferrer';a.referrerPolicy='no-referrer';a.title=url.href;
        a.append(el('span','',label+' ↗'),el('small','',url.hostname));group.append(a);
      }
      if(group.childElementCount){
        const item=editables.get(pair.api);
        if(item?.corrected)group.append(el('span','pill','已修正'));
        if(review&&item)group.append(button('编辑',()=>resourceEditor(item)));
        if(!item?.corrected)group.append(statusFor(pair.api));
        body.append(group);
      }
    }
  }
  const owners=r=>r.sources.map(id=>id==='manual'?'手动添加':state.sources.find(x=>x.id===id)?.name||'迁移基准').join(' · ');
  const added=r=>'首次加入 '+(r.added?new Date(r.added*1000).toLocaleString('zh-CN',{hour12:false,timeZone:'Asia/Shanghai'}):'历史未记录');
  const title=r=>r.name||r.names[0];
  const compare=(a,b)=>a.localeCompare(b,'zh-CN',{numeric:true});
  const results=new Map(),picked=new Set();let batch=null,listed=[];
  const checked=r=>results.get(r.api||r.apis?.[0]);
  const speedInputs={auto:'checkAuto',released:'checkReleased',excluded:'checkExcluded',compare:'checkCompare',requireSource:'checkRequireSource',delay:'checkDelay',days:'checkDays',daily:'checkDaily'};
  function explainSettings(){
    const auto=$('checkAuto').checked,compare=$('checkCompare').checked;
    $('checkRequireSource').disabled=!compare;
    const n=Number($('period').value),daily=Number($('checkDaily').value);
    $('thresholdNote').textContent=!auto?'当前只可手动测试，不会累计新的失败次数。':
      !n?'当前仅手动更新来源；更新后仍会按设置延时测速。':
      daily>86400/n?'每天的定时更新次数不足，需额外手动更新来源才能达到该门槛。':
      '按当前周期，每天定时更新 '+86400/n+' 次。';
    $('sourceCondition').textContent=!auto||!compare||!$('checkReleased').checked?'需同时开启自动测速、已放行线路和对比测速，才会新增复核提醒。':
      $('checkRequireSource').checked?'已勾选：手改失败时，同一轮至少一个未手动屏蔽的来源接口有效才计入复核。不影响全链接失败提醒。':
      '未勾选：手改失败就计入复核，两边都失败也算。不影响全链接失败提醒。';
  }
  function speedData(){
    const speed={};
    for(const [key,id] of Object.entries(speedInputs)){
      const input=$(id);if(!input.reportValidity())return;
      speed[key]=input.type==='checkbox'?input.checked:Number(input.value);
    }
    if(speed.auto&&!speed.released&&!speed.excluded){show('请至少选择一组需要自动测速的线路。');return;}
    return speed;
  }
  for(const id of ['period',...Object.values(speedInputs)])$(id).oninput=explainSettings;
  for(const id of ['rowHealth','routeHealth']){
    for(const [key,label] of Object.entries({all:'全部测速结果',ok:'接口有效',bad:'最近未通过',none:'尚未测试',failure:'全链接失败提醒',streak:'连续 ≥ 2 天有失败',slow:'耗时 ≥ 1 秒',review:'已放行待复核',edited:'手动修正'}))$(id).append(new Option(label,key));
  }
  function matchesHealth(r,id){
    const key=$(id).value,res=checked(r);
    if(key==='all')return true;
    if(key==='edited')return editables.get(r.api||r.apis?.[0])?.corrected;
    if(key==='failure')return res?.failureAlert||editables.get(r.api||r.apis?.[0])?.candidates?.some(c=>results.get(c.api)?.failureAlert);
    if(!res)return key==='none';
    return {ok:res.status==='ok',bad:res.status!=='ok',streak:res.days>=2,slow:res.ms>=1000,review:res.review}[key];
  }
  function healthInfo(health){
    results.clear();for(const r of health.results)results.set(r.api,r);
    const failures=health.results.filter(r=>r.failureAlert).length;
    $('failureNotice').hidden=!failures;$('failureNotice').textContent='全链接失败提醒 · '+failures+' 个地址';
    const count=health.results.filter(r=>r.review).length;
    $('reviewNotice').hidden=!count;$('reviewNotice').textContent='已放行待复核 · '+count+' 条';
    $('healthTime').textContent=(health.last?'上轮自动测速 '+clock(health.last):'暂无自动测速记录')+
      (health.running?' · 正在分批测试':health.next?' · 下轮 '+clock(health.next):state.speed.auto?' · 来源更新后 '+state.speed.delay+' 分钟测速':' · 自动测速已关闭');
  }
  function statusFor(api,placeholder=''){
    const status=el('span','status',placeholder);status.dataset.api=api;paint(status);return status;
  }
  function compareAddresses(body,item){
    if(!item?.corrected)return;
    const api=item.api,res=results.get(api),candidates=item.candidates.filter(c=>c.api!==api);
    const published=state.released.some(r=>r.api===api),box=el('div','comparison');
    function address(label,url,host=box){
      if(!url)return;
      const line=el('div','address'),link=el('a','',url);link.href=url;link.target='_blank';link.rel='noopener noreferrer';link.referrerPolicy='no-referrer';
      line.append(el('strong','',label),link);host.append(line);
    }
    if(res?.review)box.append(el('strong','warn','订阅仍使用手动地址，请核对以下测试结果。'));
    else if(res?.qualifying)box.append(el('strong','warn','复核提醒进度 · 已连续 '+res.qualifying+' / '+state.speed.days+' 天达到门槛'));
    address('手改地址',api);box.append(statusFor(api,'尚未测试'));
    if(item.original&&item.original!==api&&!candidates.some(c=>c.api===item.original))address('最初来源（仅供参考）',item.original);
    if(!item.candidates.length)box.append(el('p','','来源中未找到可靠对应项，保留现有修正。'));
    else if(!candidates.length)box.append(el('p','','当前地址与来源一致。'));
    for(const c of candidates){
      const line=el('div','candidate'),source=state.sources.find(x=>x.id===c.source);
      address('来源地址 · '+(source?.name||'原清单')+(source?.error?'（缓存）':''),c.api,line);
      line.append(statusFor(c.api,'尚未测试'));
      if(c.blocked)line.append(el('p','warn','该来源地址已手动屏蔽，需先单独解除。'));
      else if(published){
        const other=results.get(c.api);
        if(other&&other.status!=='ok')line.append(el('p','warn','来源地址未通过测试，建议先复测，不要直接切换。'));
        if(res&&res.status!=='ok'&&other?.status==='ok')line.append(el('p','','来源接口正常，可在播放器验证后切换。'));
        line.append(button('采用此来源地址',()=>ask('改用来源地址并放行？','订阅将使用 '+c.api+'，保留当前排序和别名。请核对地址与内容后确认。',()=>change('adopt',{previous:api,api:c.api}))));
      }
      box.append(line);
    }
    const tools=el('div','flex');
    if(candidates.length)tools.append(button('对比测速',()=>ask('对比测试？','检查手改地址和 '+candidates.length+' 个来源接口，手动测试不累计失败天数。',()=>runChecks([api],candidates)),'test-route'));
    if(res?.review){
      tools.append(button('保留手动地址',()=>ask('继续使用手动地址？','清除此提醒，并从下一轮重新累计失败。',()=>change('keep',{previous:api})), 'primary'));
      tools.append(button('屏蔽此线路',()=>decide('block',[state.released.find(r=>r.api===api).id]),'bad'));
    }
    box.append(tools);body.append(box);
  }
  function sorted(rows,key){
    const speed=r=>Math.min(...(r.apis||[r.api]).map(api=>results.get(api)?.status==='ok'?results.get(api).ms:Infinity));
    const sort={name:(a,b)=>compare(title(a),title(b)),nameDesc:(a,b)=>compare(title(b),title(a)),
      added:(a,b)=>(a.added||Infinity)-(b.added||Infinity),addedDesc:(a,b)=>b.added-a.added,
      source:(a,b)=>compare(owners(a),owners(b))||compare(title(a),title(b)),speed:(a,b)=>speed(a)-speed(b),
      status:(a,b)=>compare(checked(a)?.status||'~',checked(b)?.status||'~'),
      failures:(a,b)=>(checked(b)?.days||0)-(checked(a)?.days||0),
      duration:(a,b)=>(checked(b)?.ms??-1)-(checked(a)?.ms??-1),
      count:(a,b)=>b.count-a.count,last:(a,b)=>b.last-a.last}[$(key).value];
    return sort?[...rows].sort(sort):rows;
  }
  for(const key of ['feedSort','rowSort','routeSort']){
    const options={default:key==='feedSort'?'来源优先级':key==='routeSort'?'订阅顺序':'默认顺序',name:'名称 ↑',nameDesc:'名称 ↓',addedDesc:'首次加入 · 最新',added:'首次加入 · 最早'};
    Object.assign(options,key==='feedSort'?{count:'有效条数 ↓',last:'最近成功更新'}:{source:'按来源',speed:'接口耗时 ↑',duration:'响应耗时 ↓',status:'测速结果',failures:'连续失败天数 ↓'});
    for(const [value,label] of Object.entries(options))$(key).append(new Option(label,value));
  }
  function feeds(){
    $('feeds').replaceChildren(...sorted(state.sources,'feedSort').map(x=>feed(x,state.sources.indexOf(x))));
    if(!state.sources.length)$('feeds').append(el('p','empty','未配置任何来源。可添加有权使用的HTTPS清单，或在资源审核、实际放行中手动添加资源。'));
  }
  function selection(action){
    return visible.filter(r=>chosen.has(r.id) && (action==='allow'?r.state!=='accepted':action==='block'?r.kind!=='manual':action==='test'?r.apis.length:true));
  }
  function decide(action,ids,scopeNote=''){
    if(!ids.length)return;
    const note={allow:'仅放行所选资源链接，保留成人标记。同一链接的别名合并为一条，不影响其他线路。',
      mark:'仅更改成人标记，不会放行待审核或手动屏蔽的链接。开启过滤时，新标为成人的资源可能需要重新审核。',
      block:'屏蔽所选链接及其在其他来源的重复项。关闭成人过滤也不会放行，可在手动屏蔽列表单独放行。名称相似但链接不同的新资源需单独审核。'};
    ask(actions[action]+' · '+ids.length+' 项',scopeNote+note[action],()=>{
      const mark={normal:false,adult:true,reset:null}[$('markValue').value];
      change(action,{ids,mark});
    });
    if(action!=='allow')$('markField').hidden=false;
    if(action==='mark'){
      $('markValue').options[0].disabled=true;$('yes').disabled=true;
      $('markValue').onchange=()=>$('yes').disabled=$('markValue').value==='keep';
    }
  }
  function tags(r,review){
    const bar=el('div','flex tags');
    if(checked(r)?.review)bar.append(el('span','pill warn','已放行待复核'));
    if(review&&!checked(r)?.review)bar.append(el('span','pill '+(r.state==='accepted'?'':r.state==='pending'?'warn':'bad'),r.auto?'自动放行':labels[r.kind]));
    if(!review&&r.auto)bar.append(el('span','pill','自动放行'));
    if(r.adult || review || r.mark!=null)bar.append(el('span',r.adult?'pill bad adult-tag':'pill quiet',r.adult?'成人':'非成人'));
    if(r.mark!=null)bar.append(el('small','','人工标记'));
    if(review&&r.apis.length)bar.append(el('span','pill quiet route-kind',r.relay?'加速':'直连'));
    if(review&&r.state!=='accepted'){
      const note=r.apis.length?'仅增加 1 条线路（'+(r.relay?'加速':'直连')+'）：'+r.apis[0]+'。':
        '仅解除 '+r.id+' 的屏蔽。当前没有可用线路，来源恢复后按放行决定合并。';
      // The row ID is the delivery link, not the nested relay destination.
      bar.append(button(r.apis.length?'只放行此链接':'解除此网址屏蔽',
        ()=>decide('allow',[r.id],note+'其他勾选项不受影响。'),'review-allow'));
    }
    return bar;
  }
  function inScope(r,filter){
    // Content labels are independent of access decisions, including automatic release.
    if(filter==='review')return checked(r)?.review;
    if(filter==='adult')return r.adult;
    if(filter==='similar')return r.state==='pending'&&r.similar;
    if(filter==='exclude')return r.state==='adult'||r.state==='blocked';
    return filter==='all'||filter===r.state||(r.state!=='accepted'&&filter===r.kind);
  }
  function list(){
    const filter=$('scope').value,q=$('search').value.trim().toLowerCase();chosen.clear();
    $('failureScopeHint').hidden=$('rowHealth').value!=='failure';
    $('reviewHint').hidden=filter!=='pending'||$('reviewNotice').hidden;
    $('reviewHint').textContent='另有 '+$('reviewNotice').textContent+'，点击查看';
    visible=sorted(state.rows.filter(r=>{
      return inScope(r,filter) && matchesHealth(r,'rowHealth') && (!$('from').value||r.sources.includes($('from').value)) &&
        [...r.names,r.id,...r.links.flatMap(p=>[p.api,p.detail])].join(' ').toLowerCase().includes(q);
    }),'rowSort');
    const panel=$('rows');panel.replaceChildren();if(!visible.length)panel.append(el('p','empty','没有符合条件的资源'));
    for(const r of visible){
      const line=el('div','row item'),input=el('input','');input.id='pick-'+panel.childElementCount;input.type='checkbox';input.onchange=()=>{if(input.checked)chosen.add(r.id);else chosen.delete(r.id);count()};
      const body=el('div','grow'),name=el('label','');name.htmlFor=input.id;name.append(el('b','',r.names.join(' / ')));body.append(name,tags(r,true),el('p','',r.apis[0]?.slice(8)||r.id));
      body.append(el('p','',(r.sources.length?owners(r)+(r.names.length>1?' · '+r.names.length+'个名称共用此链接':''):'当前来源已无此项，仅保留规则')+' · '+added(r)));
      if(r.auto)body.append(el('p','warn','重新开启过滤后：'+labels[r.kind]));
      if(r.reason)body.append(el('p','warn',r.reason));
      reviewLinks(body,r.links,true);compareAddresses(body,editables.get(r.apis[0]));
      if(r.similar&&r.state==='pending'){
        const tools=el('div','flex'),note='仅处理这一条资源链接：'+r.apis[0]+'。';
        tools.append(button('屏蔽此网址',()=>decide('block',[r.id],note),'bad'));
        body.append(tools);
      }
      line.append(input,body);panel.append(line);
    }count();
  }
  function editRoute(r,index,rename){
    const input=$('routeValue');
    ask(rename?'修改线路名称':'调整订阅顺序',r.name+' · '+(rename?'留空恢复原名，保留加速标识及重名编号。':'输入 1 至 '+state.count+' 的序号，影响播放器顺序。'),()=>{
      if(rename)change('rename',{route:r.route,name:input.value});
      else change('position',{route:r.route,position:Number(input.value)});
    });
    $('routeField').hidden=false;$('routeLabel').textContent=rename?'自定义名称':'订阅序号';
    input.type=rename?'text':'number';input.required=!rename;input.min='1';input.max=String(state.count);input.maxLength=80;
    input.value=rename?r.alias:String(index);input.placeholder=rename?r.name:'';
    input.oninput=()=>$('yes').disabled=!input.validity.valid||(rename&&/[<>]/.test(input.value));input.focus();input.select();
  }
  const selectedRoutes=()=>listed.filter(r=>picked.has(r.route));
  const orderChanged=()=>listed.some(r=>r.index!==r.slot);
  function routeControls(){
    const n=picked.size;
    $('routeTotals').textContent='全选当前 '+listed.length+' 条 · 已选 '+n;
    $('routeAll').disabled=!listed.length;$('routeAll').checked=Boolean(n&&n===listed.length);
    $('routeAll').indeterminate=Boolean(n&&n<listed.length);
    $('routeCheck').disabled=Boolean(batch)||!n;
    $('routeMark').disabled=$('routeBlock').disabled=!n;
    $('checkListed').disabled=Boolean(batch)||!listed.length;
    $('applyOrder').disabled=Boolean(batch)||!orderChanged();
  }
  function decideRoutes(action,rows){
    decide(action,rows.map(r=>r.route),'仅影响所选 '+rows.length+' 条放行线路。');
  }
  function applyOrder(){
    if(batch||!orderChanged())return;
    const positions=listed.map(r=>r.index),mode=$('routeSort').selectedOptions[0].textContent;
    const scope=positions.length===state.count?'将按当前列表调整全部 '+positions.length+' 条线路。':
      '只调整筛选出的 '+positions.length+' 条线路，其他线路的位置保持不变。';
    ask('应用排序到订阅？',mode+'。'+scope+'排序与勾选无关。确认后两种订阅格式同时生效，播放器可能需要刷新订阅。',
      ()=>change('reorder',{positions}));
  }
  function routes(){
    const panel=$('routes'),scope=$('routeScope').value,q=$('routeSearch').value.trim().toLowerCase();
    const numbered=state.released.map((r,i)=>({...r,index:i+1}));
    const filtered=numbered.filter(r=>matchesHealth(r,'routeHealth')&&(scope==='all'||(scope==='auto'?r.auto:r.adult===(scope==='adult')))&&
      (!$('routeFrom').value||r.sources.includes($('routeFrom').value))&&[r.name,r.api,r.detail].join(' ').toLowerCase().includes(q));
    listed=sorted(filtered,'routeSort').map((r,i)=>({...r,slot:filtered[i].index}));
    $('routeCount').textContent=listed.length+' / '+state.count+' 条线路 · 成人 '+listed.filter(r=>r.adult).length;
    const preview=orderChanged(),hint=$('orderHint');hint.classList.toggle('preview',preview);
    hint.textContent=preview?'预览中 · 原序号 → 新序号。只调整当前列表，不受勾选影响。':
      $('routeSort').value==='default'?'当前为订阅顺序。勾选用于批量操作，屏蔽与标记仅对所选链接生效。':
      listed.length<2?'至少需要两条线路才能调整顺序。':'当前列表与订阅顺序一致。';
    if($('routeSort').value==='speed')hint.textContent+=' 按有效接口耗时从短到长排列，未测或未通过的排在后面。';
    routeControls();
    panel.replaceChildren();if(!listed.length)panel.append(el('p','empty','没有符合条件的放行线路'));
    for(const r of listed){
      const line=el('div','row route'),body=el('div','grow'),top=el('div','flex'),tools=el('div','actions');
      top.append(el('b','',r.name),tags(r,false));body.append(top,el('p','',owners(r)+' · '+added(r)));reviewLinks(body,[r]);
      const item=editables.get(r.api);
      const test=button(item?.corrected?'仅测手改地址':'测试',()=>requestCheck([r.api]),'test-route');test.disabled=Boolean(batch);
      compareAddresses(body,item);
      tools.append(test,button('编辑',()=>resourceEditor(item)),button('改名',()=>editRoute(r,r.index,true)),button('指定序号',()=>editRoute(r,r.index,false)));
      tools.append(button('屏蔽',()=>decideRoutes('block',[r]),'bad'));
      const select=el('label','pick-route'),input=el('input','');input.type='checkbox';input.checked=picked.has(r.route);
      input.setAttribute('aria-label','选择线路 '+r.index+' '+r.name);
      input.onchange=()=>{if(input.checked)picked.add(r.route);else picked.delete(r.route);routeControls()};
      select.append(input,el('span',r.index===r.slot?'num':'num next',r.index===r.slot?r.index:r.index+' → '+r.slot));
      line.append(select,body,tools);panel.append(line);
    }
  }
  function advice(status){
    const tips={ok:'列表可读，请在播放器中确认能否播放。',timeout:'稍后复测，连续超时再考虑屏蔽。',
      network:'稍后复测，并检查站点能否访问。',blank:'检查接口地址，稍后复测。',empty:'稍后复测，确认站点是否有内容。',
      html:'检查是否误填网站首页或返回了验证页面。',xml:'用支持XML的播放器验证，或改用JSON接口。',
      'not-json':'确认填写的是JSON采集接口，不是网页或订阅地址。',code:'核对接口要求，再用播放器验证。',
      list:'确认接口支持视频列表查询。',fields:'核对视频编号和名称字段，用播放器验证兼容性。',
      size:'响应超过检测上限，请用播放器验证。',
      'http-401':'核对访问权限，不要在链接中填写密码。','http-403':'先用自己的播放器验证，不要仅凭本次结果屏蔽。',
      'http-404':'核对接口路径，检查来源是否已更新。','http-410':'查找更新后的接口地址。',
      'http-429':'减少测试频率，稍后复测。','http-530':'稍后复测，持续异常可屏蔽。'};
    if(/^http-3/.test(status))return '核对来源提供的最终接口地址。';
    return tips[status]||'稍后复测，持续异常时再用播放器验证。';
  }
  function paint(node){
    const r=results.get(node.dataset.api);if(!r)return;
    const label=r.status==='ok'?'接口有效':failure(r.status);
    node.replaceChildren(el('span','',label+' · 耗时 '+r.ms+' ms'),el('small','advice','建议：'+advice(r.status)));
    node.append(el('small','','最近测试 '+clock(r.at)+' · '+(r.auto?'自动':'手动')+(r.days?' · 连续 '+r.days+' 天有失败':'')+(r.today?' · 今日失败 '+r.today+' 次':'')));
    if(r.failureAlert)node.append(el('span','pill warn failure-tag','自动测速 · 连续 '+r.failureDays+' 天达到失败门槛'));
    node.classList.toggle('warn',r.status!=='ok');
  }
  function requestCheck(apis){
    if(batch||!apis.length)return;
    const distinct=[...new Set(apis)];
    ask('测试 '+distinct.length+' 条接口？','服务器将读取每条接口的第一页JSON视频列表，不测试影片播放。订阅格式只决定如何导出地址，不会转换接口响应。测试结果不会改变订阅。',()=>runChecks(distinct));
  }
  function stopChecks(){if(batch)batch.stop=true;$('stopCheck').disabled=true}
  async function runChecks(apis,candidates=[]){
    if(batch)return;
    // Only the stored primary is sent for a comparison. The Worker resolves
    // the candidate addresses and reports every distinct result by address.
    const compare=candidates.length>0,expected=new Set([...apis,...candidates.map(c=>c.api)]),total=expected.size;
    const job={rev:state.rev,stop:false};batch=job;
    let done=0,ok=0;
    function progress(label){
      $('checkStatus').textContent=label+' '+done+'/'+total+' · 有效 '+ok+' · 未通过 '+(done-ok)+' · 接口有效不代表可播放';
      document.querySelectorAll('.status[data-api]').forEach(paint);
      document.querySelectorAll('.test-route').forEach(b=>b.disabled=Boolean(batch));
      routeControls();count();
    }
    $('checkPanel').hidden=$('stopCheck').hidden=$('stopCheck').disabled=false;progress('测试中');
    try{
      for(let i=0;i<apis.length&&!job.stop&&state?.rev===job.rev;i+=3){
        const part=apis.slice(i,i+3),checks=await request('check',{apis:part,compare});
        if(!state||state.rev!==job.rev)break;
        if(compare&&(checks.length!==total||new Set(checks.map(r=>r.api)).size!==total||checks.some(r=>!expected.has(r.api)))){
          throw Error('对比结果不完整，请刷新页面后重试。');
        }
        checks.forEach((item,index)=>{
          const api=compare?item.api:part[index];
          results.set(api,{...results.get(api),...item,auto:false});if(item.status==='ok')ok++;
        });
        done+=checks.length;progress('测试中');
      }
      if(compare&&state?.rev===job.rev)go(tab);
    }catch(e){if(state)show(e.message)}finally{
      batch=null;$('stopCheck').hidden=true;
      if(state){
        progress(done===total?'测试完成':'已停止');
        if(tab==='released'&&$('routeSort').value==='speed')routes();
        if(tab==='resources'&&$('rowSort').value==='speed')list();
      }
    }
  }
  function logs(){
    const rows=[...state.history];if($('logSort').value==='old')rows.reverse();
    if($('logSort').value==='name')rows.sort((a,b)=>compare(actionName(a),actionName(b)));
    $('logs').replaceChildren(...rows.map(h=>{const r=el('div','row');r.append(el('small','',clock(h.at)),el('b','grow',actionName(h)),el('span',h.failed?'warn':'hint',h.ok+h.failed?'成功'+h.ok+'路 · 失败'+h.failed+'路':''),el('span','pill',h.count+'条线路'));return r}));
    if(!rows.length)$('logs').append(el('p','empty','暂无操作记录'));
  }
  function render(next){
    editables.clear();for(const item of next.editable||[])editables.set(item.api,item);
    state=next;healthInfo(next.health);$('login').hidden=true;$('app').hidden=false;$('loginHint').textContent='';
    const active=state.sources.filter(r=>r.enabled),bad=active.filter(r=>r.error).length,ok=active.filter(r=>r.last&&!r.error).length;
    const metrics=[['订阅线路',state.count,'released'],['启用来源',active.length],['待审核',state.rows.filter(r=>r.state==='pending').length,'pending'],['已排除',state.rows.filter(r=>['adult','blocked'].includes(r.state)).length,'exclude']];
    $('metrics').replaceChildren(...metrics.map(([name,n,f])=>{const b=button('',()=>{
      if(f==='released'){picked.clear();$('routeSearch').value=$('routeFrom').value='';$('routeHealth').value=$('routeScope').value='all';go(f)}
      else go(f?'resources':'sources',f);
    });b.append(el('small','',name),el('b','',n));return b}));
    const t=state.stats;
    $('stats').replaceChildren(...['来源 '+t.raw+' 条','跳过 '+t.skipped,t.manual?'手动添加 '+t.manual:'','去重 '+t.duplicates,t.retained?'保留修正 '+t.retained+' 条':'',t.seed?'迁移补充 '+t.seed:'','剩余 '+t.unique,'未放行 '+t.excluded,'实际放行 '+state.count+' 条'].filter(Boolean).map(v=>el('span','',v)));
    $('schedule').textContent=(active.length?period(state.period):'暂无自动更新来源')+(active.length&&state.next?' · 下次更新 '+clock(state.next)+'（北京）':'')+' · 成人过滤'+(state.adult?'已开启':'已关闭');
    $('health').textContent='最近状态：成功'+ok+'路，失败'+bad+'路'+(active.length-ok-bad?'，待更新'+(active.length-ok-bad)+'路':'');
    $('policy').textContent=state.adult?'同一资源链接的多个名称合并显示。名称相似但链接不同的新资源需单独审核。':'成人过滤已关闭。待审核和手动屏蔽的资源仍不放行；仅因成人规则被拦截的资源自动放行。';
    $('refresh').disabled=!active.length;
    $('undo').disabled=!state.undo;$('undo').textContent=state.undo?.redo?'重做上一步':'撤销上一步';
    $('undo').title=state.undo?actions[state.undo.action]+' · '+state.undo.items+' 项':'暂无可撤销的修改，更新来源后撤销失效';
    for(const key of ['from','routeFrom']){
      const from=$(key).value;$(key).replaceChildren(new Option('全部来源',''),...state.sources.map(x=>new Option(x.name,x.id)));
      if(t.manual)$(key).append(new Option('手动添加','manual'));
      if(state.sources.some(x=>x.id===from)||(t.manual&&from==='manual'))$(key).value=from;
    }
    $('adult').checked=state.adult;$('period').value=String(state.period);chosen.clear();picked.clear();visible=[];listed=[];
    for(const [key,id] of Object.entries(speedInputs)){
      if($(id).type==='checkbox')$(id).checked=state.speed[key];else $(id).value=String(state.speed[key]);
    }
    explainSettings();$('rows').replaceChildren();$('routes').replaceChildren();feeds();logs();go(tab);
  }
  $('login').onsubmit=e=>{e.preventDefault();run(async()=>{const password=$('password').value;$('password').value='';await request('login',{password,remember:$('remember').checked});render(await request('state'))})};
  $('logout').onclick=()=>run(async()=>{await request('logout');loggedOut();location.reload()});
  $('failureNotice').onclick=()=>go('resources','all','failure');
  $('reviewHint').onclick=$('reviewNotice').onclick=()=>go('resources','review');
  $('healthRefresh').onclick=()=>run(async()=>{
    const next=await request('state');
    if(next.rev!==state.rev)return show('来源或管理设置有更新，请刷新页面查看。');
    healthInfo(next.health);picked.clear();go(tab);show('已读取最近测速结果');
  });
  $('undo').onclick=reverse;
  $('refresh').onclick=()=>change('refresh');$('add').onclick=()=>editor();$('cancel').onclick=()=>$('edit').close();
  $('test').onclick=()=>run(async()=>{const r=await request('test',{url:$('url').value.trim()});$('tested').textContent=r.format+' · 有效'+r.count+'条 · 跳过'+r.skipped+'条'});
  $('editor').onsubmit=e=>{e.preventDefault();change('save',{id:editId,name:$('name').value,url:$('url').value.trim()})};
  $('feedSort').onchange=feeds;$('logSort').onchange=logs;
  for(const key of ['search','from','scope','rowHealth','rowSort'])$(key).oninput=list;
  for(const key of ['routeSearch','routeFrom','routeScope','routeHealth'])$(key).oninput=()=>{picked.clear();routes()};
  $('routeSort').oninput=routes;$('applyOrder').onclick=applyOrder;
  $('routeAll').onchange=()=>{
    picked.clear();if($('routeAll').checked)for(const r of listed)picked.add(r.route);
    $('routes').querySelectorAll('.pick-route input').forEach(b=>b.checked=$('routeAll').checked);routeControls();
  };
  $('routeCheck').onclick=()=>requestCheck(selectedRoutes().map(r=>r.api));
  for(const [buttonId,action] of [['routeMark','mark'],['routeBlock','block']])
    $(buttonId).onclick=()=>decideRoutes(action,selectedRoutes());
  $('all').onchange=()=>{const checked=$('all').checked;$('rows').querySelectorAll('input').forEach(b=>b.checked=checked);chosen=new Set(checked?visible.map(r=>r.id):[]);count()};
  for(const action of ['allow','block','mark'])$(action).onclick=()=>decide(action,selection(action).map(r=>r.id));
  $('checkSelected').onclick=()=>requestCheck(selection('test').flatMap(r=>r.apis));
  $('checkListed').onclick=()=>requestCheck(listed.map(r=>r.api));$('stopCheck').onclick=stopChecks;
  $('getLink').onclick=()=>run(async()=>{
    const format=$('format').value;
    const {path}=await request('link',{format});
    $('privateLink').value=location.origin+path;$('linkDialog').showModal();$('privateLink').select();
  });
  $('closeLink').onclick=()=>$('linkDialog').close();$('linkDialog').onclose=()=>$('privateLink').value='';
  for(const n of [1800,3600,7200,14400,21600,28800,43200,86400,0])$('period').append(new Option(period(n),n));
  $('saveSettings').onclick=()=>{const speed=speedData();if(!speed)return;const data={speed,period:Number($('period').value),adult:$('adult').checked};const save=()=>change('settings',data);if(state.adult&&!data.adult)ask('关闭成人资源过滤？','只有因成人规则被拦截且无需其他审核的资源会加入订阅。待审核和手动屏蔽的资源仍不放行。重新开启后恢复成人过滤。',save);else save()};
  run(async()=>{try{render(await request('state'))}catch(e){loggedOut();if(e.message!=='请重新登录')throw e}});
} )();`
