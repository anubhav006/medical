const CATS={'Prescription Medicines':'pill','OTC':'tablets','Baby Care':'baby','Personal Care':'sparkles','Health Devices':'heart-pulse','First Aid':'briefcase-medical'};
const FLOW=['Pending','Approved','Packed','Out for Delivery','Delivered'];
// Paste your two values from Supabase here
const sb=supabase.createClient('https://adqvgdkmymvbshgjagxf.supabase.co','sb_publishable_bCLBmgf0ZuMCghZYL5FDBA_MepT3I_S');
let db={set:{hours:'',phone:'',address:'',delivery:false,fee:0,free:0},products:[],users:[],orders:[],rx:[],cart:{},me:null};
try{db.cart=JSON.parse(localStorage.getItem('dms-cart'))||{}}catch(e){}
const save=()=>{try{localStorage.setItem('dms-cart',JSON.stringify(db.cart))}catch(e){}};
const ok=async p=>{const{data,error}=await p;if(error){toast(error.message);throw error}return data};
const num=s=>+String(s).replace(/\D/g,''),day=d=>new Date(d).toLocaleDateString('en-IN');
async function load(){const{data:{session}}=await sb.auth.getSession();
db.products=await ok(sb.from('products').select().order('id'));
for(const id in db.cart)if(!db.products.some(p=>p.id==id))delete db.cart[id];
db.set=(await ok(sb.from('settings').select().eq('id',1).single())).data;
db.me=null;db.users=[];db.orders=[];db.rx=[];if(!session)return;
const all=await ok(sb.from('profiles').select()),mine=all.find(u=>u.id===session.user.id);if(!mine)return;
db.me=mine.is_owner?'owner':mine.email;db.users=all.filter(u=>!u.is_owner).map(u=>({...u,addr:u.addr||[]}));
const mail=id=>all.find(u=>u.id===id)?.email;
db.orders=(await ok(sb.from('orders').select().order('id',{ascending:false}))).map(o=>({...o,id:'DMS'+o.id,rx:o.rx?'RX'+o.rx:'',email:mail(o.user_id),date:day(o.created)}));
const rx=await ok(sb.from('rx').select().order('id',{ascending:false}));
const links=rx.length?await ok(sb.storage.from('rx').createSignedUrls(rx.map(r=>r.path),3600)):[];
db.rx=rx.map((r,i)=>({...r,id:'RX'+r.id,email:mail(r.user_id),date:day(r.created),url:links[i]?.signedUrl||''}))}
const sync=async()=>{await load();render();if($('#drawer').innerHTML)cart()};
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const ic=n=>`<i data-lucide="${n}"></i>`,money=n=>'₹'+Number(n).toLocaleString('en-IN');
const user=()=>db.users.find(u=>u.email===db.me),prod=id=>db.products.find(p=>p.id==id),rxMed=p=>p.cat==='Prescription Medicines';
const stock=p=>p.on&&p.qty>0;
const tag=s=>`<span class="tag ${/Delivered|Approved|In Stock/.test(s)?'g':/Reject|Cancel|Out of/.test(s)?'r':/Pending|Clarif/.test(s)?'y':''}">${s}</span>`;
const INFO={1:'Antibiotic. Take only as prescribed and complete the course.',2:'Diabetes medicine. Take as your doctor directs.',3:'For fever and mild pain. Follow the label and do not double up with other paracetamol products.',4:'Replaces fluids and salts. Mix exactly as the sachet says.',5:'Disposable diapers for babies.',6:'Moisturiser for baby skin.',7:'Daily-use soap. External use only.',8:'Measures body temperature.',9:'For checking blood pressure at home. Discuss readings with your doctor.',10:'Covers small cuts and grazes.',11:'For cleaning minor wounds. Dilute as the label says.'};
const soon=p=>p.exp&&new Date(p.exp)-Date.now()<90*864e5,closed=o=>/Rejected|Delivered|Cancelled/.test(o.status);
let sort='Default',q='',cat='All',filt='All',mode='Customer',reg=false;
function toast(m){const t=$('#toast');t.textContent=m;t.style.display='block';clearTimeout(t.t);t.t=setTimeout(()=>t.style.display='none',3000)}
const go=h=>location.hash===('#'+h)?render():location.hash=h;
const link=(h,i,t,cur)=>`<a href="#${h}" class="${cur===h?'on':''}">${ic(i)}${t}</a>`;
const table=(heads,rows,empty)=>rows.length?`<div class="scroll"><table><tr>${heads.map(h=>`<th>${h}</th>`).join('')}</tr>${rows.join('')}</table></div>`:`<div class="card mut">${empty}</div>`;
const field=(label,name,val='',type='text',extra='required')=>`<label>${label}<input name="${name}" type="${type}" value="${esc(val)}" ${extra}></label>`;

function cards(){const l=db.products.filter(p=>(cat==='All'||p.cat===cat)&&p.name.toLowerCase().includes(q.toLowerCase()));
if(sort!=='Default')l.sort((a,b)=>sort==='Price: low to high'?a.price-b.price:b.price-a.price);
return l.map(p=>`<div class="card">${tag(stock(p)?'In Stock':'Out of Stock')}<h3 style="margin-top:10px">${esc(p.name)}</h3><p class="mut">${p.cat}${rxMed(p)?', prescription needed':''}${p.pickup?', store pickup only':''}</p><details style="margin-bottom:10px"><summary>Details</summary><p class="mut">${INFO[p.id]||'Ask our pharmacist about this product.'}</p></details><div class="row between"><b>${money(p.price)}</b><button class="btn" data-a="add" data-id="${p.id}" ${stock(p)?'':'disabled'}>${ic('plus')}Add to cart</button></div></div>`).join('')||'<p>No products match. Try another name or category.</p>'}
const shop=()=>`<h2>Medicines and products</h2><div class="row" style="margin-bottom:14px"><input id="search" style="flex:2 1 220px;width:auto" placeholder="Search by name" aria-label="Search products" value="${esc(q)}"><select id="cat" style="flex:1 1 180px;width:auto" aria-label="Category">${['All',...Object.keys(CATS)].map(c=>`<option ${c===cat?'selected':''}>${c}</option>`).join('')}</select></div><select id="sort" aria-label="Sort" style="max-width:240px;margin-bottom:14px">${['Default','Price: low to high','Price: high to low'].map(x=>`<option ${x===sort?'selected':''}>${x}</option>`).join('')}</select><div class="grid" id="list">${cards()}</div>`;
function home(){const s=db.set;return `<section class="hero"><div><h1>Your neighbourhood pharmacy, now online</h1><p>Order medicines and daily health needs from Daksh Medical Store for home delivery or store pickup.</p><div class="row"><a class="btn" href="#shop">${ic('search')}Browse medicines</a><a class="btn alt" href="#upload">${ic('upload')}Upload prescription</a></div></div><div class="card"><h3>${ic('clock')} Opening hours</h3><p>${esc(s.hours)}</p><h3>${ic('truck')} Delivery</h3><p>${s.delivery?`${money(s.fee)} per order, free above ${money(s.free)}`:'Store pickup only at present'}</p></div></section>
<h2>Shop by category</h2><div class="grid">${Object.entries(CATS).map(([c,i])=>`<a href="#shop" class="card cat" data-a="cat" data-id="${c}">${ic(i)}${c}</a>`).join('')}</div>
<h2>Our services</h2><div class="grid">${[['file-check','Prescription check','Every prescription is reviewed before medicines are packed.'],['truck','Delivery or pickup','Choose what suits you at checkout.'],['map-pin','Order tracking','See each step from approval to delivery.']].map(x=>`<div class="card"><h3>${ic(x[0])} ${x[1]}</h3><p class="mut">${x[2]}</p></div>`).join('')}</div>
<h2 id="about">About us</h2><p>Daksh Medical Store is a local pharmacy serving families with prescription medicines, everyday remedies, baby care and health devices.</p>
<h2>Common questions</h2><div class="card">${[['How do I order a prescription medicine?','Upload your prescription, add the medicine to your cart and choose that prescription at checkout. The pharmacist approves it before the order is accepted.'],['How do I pay?','Pay on delivery or when you collect from the store.'],['Can I cancel an order?','Yes, from Order history while it is still Pending.'],['Is this medical advice?','No. Ask a doctor or pharmacist about your medicines. In an emergency, go to the nearest hospital.']].map(x=>`<details><summary><b>${x[0]}</b></summary><p>${x[1]}</p></details>`).join('')}</div>
<h2 id="contact">Contact us</h2><div class="card"><p>${ic('phone')} ${esc(s.phone)}</p><p>${ic('map-pin')} ${esc(s.address)}</p><p>${ic('clock')} ${esc(s.hours)}</p></div>`}
const login=()=>`<div class="card" style="max-width:440px;margin:auto"><div class="row">${['Customer','Owner'].map(m=>`<button class="btn ${mode===m?'':'alt'}" data-a="mode" data-id="${m}">${m} Login</button>`).join('')}</div><h2>${reg?'Create account':mode+' sign in'}</h2><form id="auth">${reg?field('Full name','name')+field('Mobile number (10 digits)','phone','','tel','required pattern="[0-9]{10}"'):''}${field('Email','email','','email')}${field('Password (6 characters or more)','pass','','password','required minlength="6"')}<button class="btn">${reg?'Register':'Sign in'}</button></form>${mode==='Customer'?`<p style="margin-top:12px"><a href="#login" data-a="reg">${reg?'I already have an account':'New here? Create an account'}</a></p>`:''}</div>`;

function fileView(r){return /\.pdf$/i.test(r.file)?`<iframe src="${r.url}" title="Prescription PDF"></iframe>`:`<img class="rx" src="${r.url}" alt="Prescription">`}
const rxCard=(r,admin)=>`<div class="card"><div class="row between"><b>${r.id}</b>${tag(r.status)}</div><p class="mut">${esc(r.file)}, ${r.date}</p>${fileView(r)}<p>${esc(r.note)}</p>${r.reply?`<p><b>Pharmacist:</b> ${esc(r.reply)}</p>`:''}${admin?`<p>${esc(r.name)}, ${esc(r.phone)}</p><label>Message to customer<textarea id="m${r.id}"></textarea></label><label>Link to order<select data-link="${r.id}"><option value="">Not linked</option>${db.orders.filter(o=>o.email===r.email).map(o=>`<option ${o.rx===r.id?'selected':''}>${o.id}</option>`).join('')}</select></label><div class="row"><button class="btn" data-a="rxok" data-id="${r.id}">Approve</button><button class="btn alt" data-a="rxask" data-id="${r.id}">Request clarification</button></div>`:''}</div>`;
const upload=()=>`<div class="card" style="max-width:560px"><h2 style="margin-top:0">Upload a prescription</h2><form id="rxform"><label>Photo or PDF (up to 1 MB)<input type="file" name="file" accept="image/*,application/pdf" required></label><label>Medicines needed or notes<textarea name="note" maxlength="500"></textarea></label><button class="btn">${ic('upload')}Send to pharmacist</button></form></div>`;
const items=o=>o.items.map(i=>`${esc(i.name)} × ${i.n}`).join('<br>');
const orders=()=>{const l=db.orders.filter(o=>o.email===db.me);return `<h2>Order history</h2><div class="grid">${l.map(o=>`<div class="card"><div class="row between"><b>${o.id}</b>${tag(o.status)}</div><p class="mut">${o.date}, ${o.type}</p><p>${items(o)}</p><p class="mut">${o.addr?'Deliver to: '+esc(o.addr):'Collect from the store'}</p>${/Rejected|Cancelled/.test(o.status)?'':`<p>${FLOW.filter(x=>o.type!=='Store Pickup'||x!=='Out for Delivery').map(x=>FLOW.indexOf(x)<=FLOW.indexOf(o.status)?`<b>${x}</b>`:`<span class="mut">${x}</span>`).join(', ')}</p>`}<div class="row between"><b>${money(o.total)}</b><button class="btn alt" data-a="again" data-id="${o.id}">Order again</button>${o.status==='Pending'?`<button class="btn no" data-a="cancel" data-id="${o.id}">Cancel order</button>`:''}</div></div>`).join('')||'<p>No orders yet. <a href="#shop">Browse medicines</a></p>'}</div>`};
const profile=()=>{const u=user();return `<h2>My profile</h2><div class="card" style="max-width:560px"><form id="prof">${field('Name','name',u.name)}${field('Mobile number','phone',u.phone,'tel','required pattern="[0-9]{10}"')}<label>Saved addresses (one per line)<textarea name="addr" rows="3">${esc(u.addr.join('\n'))}</textarea></label><button class="btn">Save profile</button></form></div><h2>My prescriptions</h2><div class="grid">${db.rx.filter(r=>r.email===db.me).map(r=>rxCard(r)).join('')||'<p>None uploaded yet.</p>'}</div>`};

function cart(){const ids=Object.keys(db.cart),sub=ids.reduce((a,i)=>a+prod(i).price*db.cart[i],0),u=user(),s=db.set,needs=ids.some(i=>rxMed(prod(i)));
const rx=db.rx.filter(r=>r.email===db.me&&!db.orders.some(o=>o.rx===r.id));
$('#drawer').innerHTML=`<div class="row between"><h3>Your cart</h3><button class="btn alt" data-a="close" aria-label="Close cart">${ic('x')}</button></div>${ids.map(i=>{const p=prod(i);return `<div class="row between" style="padding:10px 0;border-bottom:1px solid var(--line)"><span style="flex:1">${esc(p.name)}<br><b>${money(p.price*db.cart[i])}</b></span><button class="btn alt" data-a="dec" data-id="${i}" aria-label="Remove one">${ic('minus')}</button>${db.cart[i]}<button class="btn alt" data-a="add" data-id="${i}" aria-label="Add one">${ic('plus')}</button></div>`}).join('')||'<p>Your cart is empty.</p>'}
${!ids.length?'':!u?`<p>Subtotal ${money(sub)}</p><a class="btn" href="#login" data-a="close">Sign in to check out</a>`:`<form id="checkout" style="margin-top:14px"><label>Receive by<select name="type">${s.delivery?'<option>Home Delivery</option>':''}<option>Store Pickup</option></select></label><label>Delivery address<input name="addr" list="addrs" value="${esc(u.addr[0]||'')}"><datalist id="addrs">${u.addr.map(a=>`<option value="${esc(a)}">`).join('')}</datalist></label>${needs?`<label>Prescription<select name="rx" required><option value="">Choose one</option>${rx.map(r=>`<option>${r.id}</option>`).join('')}</select></label><p><a href="#upload" data-a="close">Upload a new prescription</a></p>`:''}<p>Subtotal ${money(sub)}. ${s.delivery?`Delivery ${sub>=s.free?'free':money(s.fee)+' (home delivery only)'}.`:''} Pay on delivery or pickup.</p><button class="btn">Place order</button></form>`}`;lucide.createIcons()}

const A=[['admin','layout-dashboard','Overview'],['admin-orders','package','Orders'],['admin-rx','file-text','Prescriptions'],['admin-inventory','boxes','Inventory'],['admin-customers','users','Customers'],['admin-settings','settings','Store Settings']];
function admin(h){const today=new Date().toLocaleDateString('en-IN'),td=db.orders.filter(o=>o.date===today),low=db.products.filter(p=>p.qty<10);let b='';
if(h==='admin')b=`<h2>Overview</h2><div class="grid">${[['package',"Today's orders",td.length],['file-text','Pending prescriptions',db.rx.filter(r=>r.status==='Pending').length],['triangle-alert','Low stock alerts',low.length],['calendar-clock','Expiring within 90 days',db.products.filter(soon).length],['indian-rupee',"Today's sales",money(td.filter(o=>!/Rejected|Cancelled/.test(o.status)).reduce((a,o)=>a+o.total,0))]].map(x=>`<div class="card">${ic(x[0])}<div class="big">${x[2]}</div>${x[1]}</div>`).join('')}</div><h2>Restock soon</h2>${table(['Product','Units left'],low.map(p=>`<tr><td>${esc(p.name)}</td><td>${p.qty}</td></tr>`),'All products are well stocked.')}`;
if(h==='admin-orders')b=`<h2>Orders</h2><select id="filt" aria-label="Filter by status" style="max-width:240px;margin-bottom:12px">${['All',...FLOW,'Rejected','Cancelled'].map(s=>`<option ${s===filt?'selected':''}>${s}</option>`).join('')}</select>${table(['Order','Customer','Items','Total','Status','Action'],db.orders.filter(o=>filt==='All'||o.status===filt).map(o=>{const next=o.status==='Packed'&&o.type==='Store Pickup'?'Delivered':FLOW[FLOW.indexOf(o.status)+1];return `<tr><td>${o.id}<br><span class="mut">${o.date}<br>${o.type}${o.rx?'<br>'+o.rx:''}</span></td><td>${esc(o.name)}<br>${esc(o.phone)}<br>${esc(o.addr)}</td><td>${items(o)}</td><td>${money(o.total)}</td><td>${tag(o.status)}</td><td><div class="row">${closed(o)?'':`<button class="btn" data-a="next" data-id="${o.id}" data-v="${next}">${o.status==='Pending'?'Accept':'Mark '+next}</button>`}${o.status==='Pending'?`<button class="btn no" data-a="reject" data-id="${o.id}">Reject</button>`:''}</div></td></tr>`}),'No orders with this status.')}`;
if(h==='admin-rx')b=`<h2>Prescription queue</h2><div class="grid">${db.rx.map(r=>rxCard(r,1)).join('')||'<p>No prescriptions uploaded yet.</p>'}</div>`;
if(h==='admin-inventory')b=`<h2>Inventory</h2><form id="newp" class="card row" style="margin-bottom:14px"><input name="name" placeholder="Medicine name" aria-label="Medicine name" required><select name="cat" aria-label="Category">${Object.keys(CATS).map(c=>`<option>${c}</option>`).join('')}</select><input name="price" type="number" min="1" step="0.01" placeholder="Price (₹)" aria-label="Price" required><input name="qty" type="number" min="0" placeholder="Stock quantity" aria-label="Stock quantity" required><button class="btn">${ic('plus')}Add medicine</button></form>${table(['Product','Category','Price (₹)','Units','In stock','Expiry','Pickup only'],db.products.map(p=>`<tr class="${p.qty<10?'low':''}"><td>${esc(p.name)} ${p.qty<10?tag('Pending').replace('Pending','Low stock'):''}</td><td><select data-p="${p.id}" data-k="cat">${Object.keys(CATS).map(c=>`<option ${c===p.cat?'selected':''}>${c}</option>`).join('')}</select></td><td><input type="number" min="0" value="${p.price}" data-p="${p.id}" data-k="price"></td><td><input type="number" min="0" value="${p.qty}" data-p="${p.id}" data-k="qty"></td><td><input type="checkbox" ${p.on?'checked':''} data-p="${p.id}" data-k="on" aria-label="In stock"></td><td><input type="date" value="${p.exp||''}" data-p="${p.id}" data-k="exp" aria-label="Expiry date">${soon(p)?tag('Out of date soon').replace('Out of date soon','Check expiry'):''}</td><td><input type="checkbox" ${p.pickup?'checked':''} data-p="${p.id}" data-k="pickup" aria-label="Pickup only"></td></tr>`),'')}`;
if(h==='admin-customers')b=`<h2>Customers</h2>${table(['Name','Email','Phone','Orders'],db.users.map(u=>`<tr><td>${esc(u.name)}</td><td>${esc(u.email)}</td><td>${esc(u.phone)}</td><td>${db.orders.filter(o=>o.email===u.email).length}</td></tr>`),'No customers yet.')}`;
if(h==='admin-settings'){const s=db.set;b=`<h2>Store settings</h2><form id="settings" class="card" style="max-width:560px">${field('Opening hours','hours',s.hours)}${field('Contact number','phone',s.phone)}${field('Address','address',s.address)}<label><input type="checkbox" name="delivery" ${s.delivery?'checked':''}> Home delivery available</label>${field('Delivery charge (₹)','fee',s.fee,'number','required min="0"')}${field('Free delivery above (₹)','free',s.free,'number','required min="0"')}<button class="btn">Save settings</button></form>`}
return `<div class="side"><nav aria-label="Dashboard">${A.map(a=>link(...a,h)).join('')}</nav><div>${b}</div></div>`}

function render(){let h=location.hash.slice(1)||'home';const own=db.me==='owner';
if(h.startsWith('admin')&&!own){mode='Owner';reg=false;h='login'}
if((h==='orders'||h==='profile'||h==='upload')&&!user()){mode='Customer';h='login'}
const n=Object.values(db.cart).reduce((a,b)=>a+b,0),isA=h.startsWith('admin');
$('#head').innerHTML=`<a class="brand" href="#${isA?'admin':'home'}">${ic('cross')}Daksh Medical Store</a>${isA?'':`<button class="btn alt" data-a="cart" aria-label="Open cart">${ic('shopping-cart')}${n}</button>`}<button class="btn alt" id="menu" data-a="menu" aria-label="Menu">${ic('menu')}</button><nav>${isA?link('home','store','View store',h):link('home','house','Home',h)+link('shop','pill','Medicines',h)+link('upload','upload','Prescription',h)+link('about','info','About',h)+link('contact','phone','Contact',h)+(user()?link('orders','package','Orders',h)+link('profile','user','Profile',h):'')}${db.me?`<a href="#home" data-a="out">${ic('log-out')}Sign out</a>`:link('login','log-in','Sign in',h)}</nav>`;
const V={home,shop,login,upload,orders,profile};$('#app').innerHTML=isA?admin(h):(V[h]||home)();
$('#foot').textContent=`Daksh Medical Store. ${db.set.phone}.`;
lucide.createIcons()}
document.addEventListener('click',async e=>{const t=e.target.closest('[data-a]');if(!t)return;const a=t.dataset.a,id=t.dataset.id;
if(a==='menu')return $('header nav').classList.toggle('open');
if(a==='cart')return cart();if(a==='close')return $('#drawer').innerHTML='';
if(a==='cat'){cat=id;q='';return}
if(a==='reg')e.preventDefault();
if(a==='mode'){mode=id;reg=false}if(a==='reg')reg=!reg;
if(a==='add'){const p=prod(id);if((db.cart[id]||0)>=p.qty)return toast('No more units in stock');db.cart[id]=(db.cart[id]||0)+1;toast('Added to cart')}
if(a==='dec'&&!--db.cart[id])delete db.cart[id];
if(a==='again'){db.orders.find(o=>o.id===id).items.forEach(i=>{const p=prod(i.id);if(p&&stock(p))db.cart[i.id]=Math.min(p.qty,(db.cart[i.id]||0)+i.n)});save();render();return cart()}
save();
if(a==='out'){await sb.auth.signOut();db.cart={};save();return sync()}
if(['next','reject','cancel'].includes(a)){await ok(sb.rpc('set_status',{p_id:num(id),p_status:a==='next'?t.dataset.v:a==='reject'?'Rejected':'Cancelled'}));return sync()}
if(a==='rxok'||a==='rxask'){const reply=$('#m'+id).value.trim();if(a==='rxask'&&!reply)return toast('Write what you need clarified');await ok(sb.from('rx').update({status:a==='rxok'?'Approved':'Clarification needed',reply}).eq('id',num(id)));return sync()}
render();if($('#drawer').innerHTML)cart()});
document.addEventListener('input',e=>{if(e.target.id==='search'){q=e.target.value;$('#list').innerHTML=cards();lucide.createIcons()}});
document.addEventListener('change',async e=>{const t=e.target;
if(t.id==='cat'){cat=t.value;render()}if(t.id==='sort'){sort=t.value;render()}if(t.id==='filt'){filt=t.value;render()}
if(t.dataset.p){const k=t.dataset.k,v=t.type==='checkbox'?t.checked:t.type==='number'?Math.max(0,+t.value):t.value||null;await ok(sb.from('products').update({[k]:v}).eq('id',t.dataset.p));await sync()}
if(t.dataset.link){const rx=num(t.dataset.link);await ok(sb.from('orders').update({rx:null}).eq('rx',rx));if(t.value)await ok(sb.from('orders').update({rx}).eq('id',num(t.value)));toast('Link saved');await sync()}});
document.addEventListener('submit',async e=>{e.preventDefault();const f=e.target,d=Object.fromEntries(new FormData(f)),u=user(),btn=f.querySelector('button');if(btn.disabled)return;btn.disabled=true;
try{
if(f.id==='auth'){const login={email:d.email.toLowerCase(),password:d.pass};
if(reg){const r=await ok(sb.auth.signUp({...login,options:{data:{name:d.name,phone:d.phone}}}));if(!r.session)return toast('Check your email to confirm your account')}
else await ok(sb.auth.signInWithPassword(login));
await load();if(mode==='Owner'&&db.me!=='owner'){await sb.auth.signOut();await load();return toast('This is not an owner account')}
reg=false;return go(db.me==='owner'?'admin':'shop')}
if(f.id==='rxform'){const file=d.file;if(file.size>1048576)return toast('Choose a file under 1 MB');const{data:{user:me}}=await sb.auth.getUser(),path=me.id+'/'+crypto.randomUUID();
await ok(sb.storage.from('rx').upload(path,file));await ok(sb.from('rx').insert({name:u.name,phone:u.phone,file:file.name,path,note:d.note}));toast('Prescription sent');await load();return go('profile')}
if(f.id==='checkout'){await ok(sb.rpc('place_order',{p_items:db.cart,p_type:d.type,p_addr:d.addr,p_rx:d.rx?num(d.rx):null}));
if(d.type==='Home Delivery'&&!u.addr.includes(d.addr))await ok(sb.from('profiles').update({addr:[...u.addr,d.addr]}).eq('id',u.id));
db.cart={};save();$('#drawer').innerHTML='';toast('Order placed');await load();return go('orders')}
if(f.id==='prof')await ok(sb.from('profiles').update({name:d.name,phone:d.phone,addr:d.addr.split('\n').map(x=>x.trim()).filter(Boolean)}).eq('id',u.id));
if(f.id==='newp')await ok(sb.from('products').insert({name:d.name,cat:d.cat,price:+d.price,qty:+d.qty}));
if(f.id==='settings')await ok(sb.from('settings').update({data:{...d,delivery:!!d.delivery,fee:+d.fee,free:+d.free}}).eq('id',1));
toast('Saved');await sync()
}finally{btn.disabled=false}});
function jump(){const el=['#about','#contact'].includes(location.hash)&&$(location.hash);el?el.scrollIntoView():scrollTo(0,0)}
addEventListener('hashchange',()=>{$('#drawer').innerHTML='';render();jump()});load().then(render).catch(()=>toast('Could not connect. Check your Supabase settings'));
