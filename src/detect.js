/* ---------- detect: understands any trading journal from its properties and a few rows ----------
   Everything is keyed by Notion's permanent property id, so renaming a property never breaks anything. */
const dNorm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/&/g,' and ').replace(/[^a-z0-9%$#+]+/g,' ').trim();
const TF_RE=/^(\d{1,3} ?(s|sec|secs|seconds?|t|ticks?|m|min|mins|minutes?|minutos?|h|hr|hrs|hours?|horas?|d|days?|dias?|w|wk|weeks?|semanas?|mo|months?|mes|meses)|(m|h|d|w|mn)\d{1,3}|yearly|quarterly|monthly|weekly|daily|hourly|anual|mensual|semanal|diari[oa])$/;
const isTF=s=>TF_RE.test(dNorm(s).replace(/ ?(time ?frame|tf|chart|grafico)$/,''));
/* Short badge for a time frame written in a page: "15 Minute Timeframe" is 15m. Property tags are shown exactly as tagged. */
function tfLabel(s){const raw=String(s||'').trim();if(raw.length>40)return null;const had=/\s*(time\s*-?frame|\bTF)\s*:?$/i.test(raw),k=raw.replace(/\s*(time\s*-?frame|\bTF)\s*:?$/i,'').trim(),n=dNorm(k);if(!k)return null;
  if(/^(yearly|quarterly|monthly|weekly|daily|hourly|anual|mensual|semanal|diari[oa])$/.test(n))return k[0].toUpperCase()+k.slice(1).toLowerCase();
  const m=n.match(/^(\d{1,3}) ?(m|min|mins|minutes?|minutos?|h|hr|hrs|hours?|horas?)$/);if(m)return m[1]+(m[2][0]==='h'?'H':'m');if(isTF(k))return k;return had?k:null}

const V={win:/^(w|win|wins|won|winner|tp|tp ?\d|tp hit|target|target hit|profit|green|ganad[oa]s?|ganancia|ganadora|positiv[oa])$/,loss:/^(l|loss|losses|lost|loser|sl|sl hit|stop|stopped|stopped out|stop loss|red|perdid[oa]s?|perdedora|negativ[oa])$/,
  be:/^(b|be|b e|break ?even|scratch|flat|even|empate|neutral|tablas)$/,missed:/^(miss|missed|skipped|skip|no trade|not taken|no tomad[oa]|perdida la entrada)$/,open:/^(open|opened|running|active|live|in progress|pending|abiert[oa]|en curso|activ[oa]|pendiente|planned)$/,closed:/^(closed|close|done|complete|completed|finished|cerrad[oa]|finalizad[oa])$/,
  long:/^(l|long|buy|bull|bullish|largo|compra|alcista)$/,short:/^(s|short|sell|bear|bearish|corto|venta|bajista)$/};
const SYM_STRONG=/^(M?NQ|M?ES|M?YM|M2K|RTY|M?CL|M?GC|SI|NAS100|US100|US30|US500|SPX500|SPX|SPY|QQQ|DAX|GER40|DOW|GOLD|XAU|BTC|ETH|SOL|AAPL|TSLA|NVDA|MSFT|AMZN|META|AMD|GOOGL)$|^(EUR|GBP|USD|JPY|AUD|NZD|CAD|CHF|XAU|XAG|MXN)[\/ -]?(EUR|GBP|USD|JPY|AUD|NZD|CAD|CHF|MXN)$|^[A-Z0-9]{2,8}[\/ -]?(USDT|USDC|USD|PERP|BTC)$/i;
const BAD_MOOD=/fear|anxi|greed|peek|tilt|hesit|bored|impatien|tired|doubt|fomo|gambl|over ?trad|over ?lever|unprepar|unplann|reveng|rush|angry|stress|distract|chas|miedo|ansi|codicia|venganza|impacien|cansad|dud|aburri|prisa|enoj|estres/;
/* k, label, Notion types it can be, exact names, name patterns */
const CONCEPTS=[
 ['title','Trade name',['title'],[],null],
 ['date','Date',['date'],['date','trade date','fecha','open date','entry date','opened','data','day','when'],/\b(date|fecha|opened|data|apertura)\b/],
 ['time','Entry time',['rich_text','select'],['time','entry time','time of entry','hora','hora de entrada'],/\b(entry time|time of entry|hora)\b/],
 ['symbol','Ticker',['select','multi_select','rich_text'],['pair','symbol','ticker','asset','instrument','market','coin','contract','par','activo','instrumento','mercado','moneda','simbolo','mkt','stock','underlying'],/\b(pair|symbol|ticker|asset|instrument|market|coin|par|activo)\b/],
 ['side','Direction',['select','rich_text','multi_select'],['side','direction','position','long short','buy sell','direccion','lado','posicion','dir','l s'],/\b(direction|side|long|direccion)\b/],
 ['entry','Entry',['number','rich_text'],['entry','entry price','avg entry','open price','entrada','precio de entrada','precio entrada','in'],/\b(entry|entrada)\b/],
 ['exit','Exit',['number','rich_text'],['exit','exit price','avg exit','close price','salida','precio de salida','precio salida','out'],/\b(exit|salida)\b/],
 ['stop','Stop loss',['number','rich_text'],['stop loss','stop','sl','stop price','sl price'],/\b(stop|sl)\b/],
 ['target','Take profit',['number','rich_text'],['take profit','target','tp','tp price','target price','objetivo'],/\b(take profit|tp|target|objetivo)\b/],
 ['qty','Size',['number'],['size','qty','quantity','lots','contracts','position size','shares','tamano','lotes','cantidad','contratos'],/\b(size|qty|quantity|lots|contracts|lotes|cantidad)\b/],
 ['fees','Fees',['number'],['fees','fee','commission','commissions','comision','comisiones'],/\b(fees?|commissions?|comision(es)?)\b/],
 ['risk','Money at risk',['number'],['risk $','risk amount','risk usd','$ risk','riesgo $','riesgo usd','1r'],/(risk.*(amount|usd|\$))|(\$ ?risk)/],
 ['outcome','Result',['select','status','rich_text','formula','checkbox'],['outcome','result','win loss','w l','win or loss','resultado','wl','win'],/\b(outcome|result|resultado|win)\b/],
 ['rr','R multiple',['number','formula','rich_text'],['r','rr','r r','r multiple','risk to reward','risk reward','r result','realized r','achieved r','achieved rr','actual rr','net r','r ganado','r obtenido','ratio','riesgo beneficio'],/\b(rr|r multiple|risk (to )?reward|realized r|achieved r+|actual r+)\b/],
 ['pnl','P&L',['number','formula'],['pnl','p and l','p l','profit','profit loss','net','net pnl','net profit','net p and l','gain','return $','ganancia','beneficio','ganancia perdida','pnl usd','pnl usdt','pnl $','resultado usd'],/\b(pnl|p and l|profit|ganancia|beneficio)\b/],
 ['points','Points',['number','rich_text'],['points','pts','handles','pips','ticks','puntos','net points','net pips'],/\b(points|pts|handles|pips|puntos)\b/],
 ['strategy','Setup',['select','multi_select','rich_text'],['setup','strategy','model','playbook','pattern','estrategia','modelo','patron','system','entry model','play'],/\b(setup|strategy|model|playbook|estrategia|pattern)\b/],
 ['rating','Rating',['select','status','number'],['rating','grade','stars','trade rating','calificacion','nota','quality','calidad'],/\b(rating|grade|stars|calificacion)\b/],
 ['status','Status',['status','select'],['status','state','trade status','estado'],/\b(status|state|estado)\b/],
 ['notes','Notes',['rich_text'],['notes','note','comments','comment','thoughts','review','journal','notas','comentarios','observaciones','reflection','analysis','lessons'],/\b(notes?|comments?|notas|comentarios|thoughts|review)\b/]];
const CNAME=Object.fromEntries(CONCEPTS.map(c=>[c[0],c[1]]));
const SKIP_TYPES=['created_time','last_edited_time','created_by','last_edited_by','button','verification','unique_id','relation','place'];
const dOptions=p=>{const x=(p&&p[p.type])||{};return(x.options||[]).map(o=>({id:o.id||o.name,name:o.name}))};
const fKey=id=>'n_'+[...String(id)].map(c=>/[a-z0-9]/i.test(c)?c:'_'+c.charCodeAt(0).toString(16)).join('');

/* One flat list of the journal's properties, each with sample values from its rows */
function dProps(schema,pages){return Object.entries(schema).map(([name,p])=>{const vals=[];for(const pg of pages||[]){const q=Object.values(pg.properties||{}).find(x=>x.id===p.id)||(pg.properties||{})[name];const v=q?nProp(q):'';if(v!=='')vals.push(v)}
  let type=p.type;if(type==='formula'||type==='rollup'){const one=(pages||[]).map(pg=>(pg.properties||{})[name]).find(q=>q&&q[q.type]);const ft=one&&one[one.type]&&one[one.type].type;type=!one?'unknown':ft==='number'?'number':ft==='boolean'?'checkbox':ft==='date'?'date':'rich_text'}
  return{id:p.id||name,name,raw:p.type,type,opts:dOptions(p),fmt:p.type==='number'?((p.number||{}).format||''):'',vals,n:dNorm(name)}})}
const share=(a,f)=>a.length?a.filter(f).length/a.length:0;
function dEvidence(k,p,all){const words=(p.opts.length?p.opts.map(o=>o.name):[...new Set(p.vals.flatMap(v=>p.type==='multi_select'?v.split(', '):[v]))]).slice(0,60),w=words.map(dNorm),nums=p.vals.map(v=>parseFloat(v)).filter(isFinite),money=/dollar|euro|pound|peso|yen|real|franc|rupee|won|yuan|ruble|krona|lira/.test(p.fmt);
  switch(k){
   case'date':return all.filter(q=>q.type==='date').length===1?45:0;
   case'symbol':return w.length?(share(words,x=>SYM_STRONG.test(x.trim()))>=.5?50:0):0;
   case'side':return w.length&&w.length<=4&&share(w,x=>V.long.test(x)||V.short.test(x))===1?(w.some(x=>x.length>1)?55:30):0;
   case'outcome':if(p.type==='checkbox')return 0;return w.length&&share(w,x=>V.win.test(x)||V.loss.test(x)||V.be.test(x)||V.missed.test(x))>=.6&&w.some(x=>V.win.test(x))?55:0;
   case'status':return w.length&&share(w,x=>V.open.test(x)||V.closed.test(x))>=.6?50:-30;
   case'rating':return w.length&&share(words,x=>/^([1-5]\/5|★+|⭐+|[A-D][+-]?)$/u.test(x.trim()))>=.8?45:(p.type==='number'?0:-20);
   case'pnl':return money?30:(nums.length&&nums.some(v=>v<0)&&Math.max(...nums.map(Math.abs))>20?20:0);
   case'rr':return money||p.fmt==='percent'?-60:(nums.length>3&&Math.max(...nums.map(Math.abs))<=15&&nums.some(v=>v<0)&&nums.some(v=>v>0)&&nums.some(v=>v%1)?20:0);
   case'qty':case'points':case'entry':case'exit':case'stop':case'target':return money&&/qty|points/.test(k)?-40:(p.type==='rich_text'&&p.vals.length&&share(p.vals,v=>/^[+-]?[\d.,]+$/.test(v.trim()))<.6?-50:0);
   case'time':return p.vals.length&&share(p.vals,v=>/^\d{1,2}([:.]\d{2})?\s*(am|pm)?$/i.test(v.trim()))<.5?-50:0;
   case'notes':return p.vals.length&&p.vals.reduce((a,v)=>a+v.length,0)/p.vals.length>40?20:0}
  return 0}
function dScore(c,p,all){const[k,,types,exact,re]=c;if(!types.includes(p.type))return 0;if(k==='title')return 100;
  if(/^(planned|target|expected|potential|max|plan|objetivo|esperado|planeado) /.test(p.n+' ')&&['rr','pnl','outcome'].includes(k))return 0;if(/ (planned|target|expected|potential|planeado|esperado)$/.test(p.n)&&['rr','pnl'].includes(k))return 0;
  if(/%/.test(p.name)&&['risk','pnl','rr','qty'].includes(k))return 0;
  const name=exact.includes(p.n)?62:re&&re.test(p.n)?40:0,ev=dEvidence(k,p,all);if(!name&&!['symbol','side','outcome','date'].includes(k))return ev>=50?ev:0;return name+ev}
const SURE=60,MAYBE=40;

/* What an outcome value means: first by its words, then by what actually happened in those trades */
function dOutcome(name,p,props,map){const w=dNorm(name);for(const k of['win','loss','be','missed','open'])if(V[k].test(w))return k;return null}
function dSignOf(name,p,pages,map){let pos=0,neg=0,zero=0;for(const pg of pages||[]){const by=Object.fromEntries(Object.values(pg.properties||{}).map(q=>[q.id,q]));if(!by[p.id]||nProp(by[p.id])!==name)continue;for(const k of['pnl','rr','points']){const q=map[k]&&by[map[k]];const v=q?parseFloat(nProp(q)):NaN;if(isFinite(v)){v>0?pos++:v<0?neg++:zero++;break}}}
  const n=pos+neg+zero;if(!n)return null;return n>=3&&pos===n?'win':n>=3&&neg===n?'loss':n>=3&&zero===n?'be':'sign'}

/* Reads the whole journal and proposes a setup, plus the few questions it could not answer alone */
function detectJournal(schema,pages,keep={}){const props=dProps(schema,pages),use=props.filter(p=>!SKIP_TYPES.includes(p.raw)),cand=[];
  const tf=use.filter(p=>['select','multi_select','status','rich_text'].includes(p.type)&&(()=>{const words=p.opts.length?p.opts.map(o=>o.name):[...new Set(p.vals.flatMap(v=>v.split(', ')))];return(words.length&&share(words,isTF)>=.6)||/\b(time ?frames?|tf|temporalidad|temporalidades|marco temporal)\b/.test(p.n)})()).map(p=>p.id);
  const files=use.filter(p=>p.type==='files').map(p=>p.id);
  for(const c of CONCEPTS)for(const p of use){if(tf.includes(p.id)||files.includes(p.id))continue;const s=dScore(c,p,use);if(s>=MAYBE)cand.push({k:c[0],p,s})}
  cand.sort((a,b)=>b.s-a.s);const map={},score={},used=new Set(),asks=[];
  for(const x of cand){if(map[x.k]||used.has(x.p.id))continue;map[x.k]=x.p.id;score[x.k]=x.s;used.add(x.p.id)}
  Object.assign(map,keep.map||{});
  const rows=p=>[...new Set(p.vals)].slice(0,3).join(', ');const byId=Object.fromEntries(props.map(p=>[p.id,p]));
  /* unsure guesses: only the ones that change the numbers are worth a question */
  for(const k of['date','outcome','rr','pnl','symbol']){if(!map[k]||score[k]>=SURE)continue;const p=byId[map[k]];if(score[k]<SURE)asks.push({type:'is',k,id:map[k],q:`Is “${p.name}” your ${CNAME[k]==='P&L'?'P&L':CNAME[k].toLowerCase()}?`,eg:rows(p)})}
  for(const k of['rr','pnl','outcome','date']){const top=cand.filter(x=>x.k===k&&(x.p.id===map[k]||!used.has(x.p.id))&&x.s>=MAYBE);if(top.length>1&&top[0].s-top[1].s<15&&!asks.some(a=>a.k===k))asks.push({type:'which',k,q:`Which one is your ${CNAME[k]==='P&L'?'P&L':CNAME[k].toLowerCase()}?`,opts:top.slice(0,3).map(x=>({id:x.p.id,l:x.p.name,eg:rows(x.p)}))})}
  const canR=map.entry&&map.exit&&map.stop;if(!map.outcome&&!map.rr&&!map.pnl&&!map.points&&!canR){const nums=use.filter(p=>p.type==='number'&&!used.has(p.id)||(p.type==='select'&&!used.has(p.id)));if(nums.length)asks.push({type:'result',k:'result',q:'Which property says how the trade ended?',opts:nums.slice(0,5).map(p=>({id:p.id,l:p.name,eg:rows(p)}))})}
  if(!map.date){const ct=props.find(p=>p.raw==='created_time');map.date=ct?ct.id:''}
  const outcomes={};if(map.outcome&&byId[map.outcome]){const p=byId[map.outcome];for(const o of p.opts){const k=dOutcome(o.name)||dSignOf(o.name,p,pages,map);if(k)outcomes[o.id]=k;else if(p.vals.includes(o.name))asks.push({type:'value',k:'outcome',oid:o.id,q:`What does “${o.name}” mean in ${p.name}?`})}}
  /* does R on a loss hold the real loss, or the reward that was planned? */
  let lossR='minus1';if(map.rr&&byId[map.rr]){const ls=(pages||[]).map(pg=>{const b=Object.fromEntries(Object.values(pg.properties||{}).map(q=>[q.id,q])),o=map.outcome&&b[map.outcome]?dOutcome(nProp(b[map.outcome])):null,v=b[map.rr]?parseFloat(nProp(b[map.rr])):NaN;return{o,v}}).filter(x=>isFinite(x.v)&&x.v!==0);if(ls.some(x=>x.v<0))lossR='value';else{const l=ls.filter(x=>x.o==='loss');if(l.length>=3&&l.every(x=>x.v<=1.5)&&l.some(x=>x.v!==1))lossR='value'}}
  const su={v:2,map,tf,files,outcomes,lossR,fields:[],behavior:'',mistakes:[],rule:'',broken:[]};dFields(su,props);return{su,asks:asks.slice(0,3),props,score}}

/* Everything that is not a standard concept stays, under its own name and type */
function dFields(su,props){const taken=new Set([...Object.values(su.map),...su.files]),old=new Map((su.fields||[]).map(f=>[f.id,f]));su.fields=[];
  for(const p of props){if(taken.has(p.id)||SKIP_TYPES.includes(p.raw)||/^(day of (the )?week|weekday|dia de la semana|dia semana)$/.test(p.n))continue;const type={select:'select',status:'select',multi_select:'multi',number:'number',checkbox:'checkbox',date:'date',url:'url'}[p.type]||(p.type==='unknown'&&old.get(p.id)||{}).type||'text';su.fields.push(Object.assign({},old.get(p.id),{id:p.id,key:fKey(p.id),label:p.name.trim()||'Untitled',type,options:p.opts.map(o=>o.name),fmt:p.fmt}))}
  for(const[id,f]of old)if(!su.fields.some(x=>x.id===id)&&!taken.has(id)&&!props.some(p=>p.id===id))su.fields.push(Object.assign(f,{gone:true}));
  for(const f of su.fields)if(props.some(p=>p.id===f.id))delete f.gone;
  const mood=su.fields.find(f=>['multi','select'].includes(f.type)&&/\b(emotions?|psychology|behaviou?rs?|mood|mindset|mistakes?|errors?|feelings?|emocion(es)?|psicologia|errores|animo|vibes?)\b/.test(dNorm(f.label)));su.behavior=mood?mood.key:'';
  su.mistakes=mood?mood.options.filter(o=>/mistake|error/.test(dNorm(mood.label))?!/^(none|no|ninguno|clean|n a)$/.test(dNorm(o)):BAD_MOOD.test(dNorm(o))):[];
  const rule=su.fields.find(f=>['checkbox','select'].includes(f.type)&&/\b(rules?|followed|plan|discipline[d]?|reglas|seguido|segui|cumpli|disciplina)\b/.test(dNorm(f.label)));su.rule=rule?rule.key:'';
  su.broken=rule?(rule.type==='checkbox'?['No']:rule.options.filter(o=>/viol|brok|^no$|^not|rot[oa]|incumpl|partial/.test(dNorm(o)))):[];return su}
