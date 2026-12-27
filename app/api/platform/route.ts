import { env } from "cloudflare:workers";
import { sampleMenu,sampleInventory,eligible,statuses } from "../../data";
export const dynamic="force-dynamic";
const res=(body:any,status=200)=>Response.json(body,{status,headers:{"Cache-Control":"no-store"}});
const uid=(req:Request)=>req.headers.get("oai-authenticated-user-id")||"";
const now=()=>new Date().toISOString();
const str=(x:any,max=200)=>typeof x==="string"?x.trim().slice(0,max):"";
const num=(x:any,min=0,max=1000000)=>{const n=Number(x); if(!Number.isFinite(n)||n<min||n>max)throw Error("Invalid numeric value");return n};
const hash=async (x:string)=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(x)))).map(n=>n.toString(16).padStart(2,"0")).join("");
const same=(a:string,b:string)=>{let diff=a.length^b.length;for(let i=0;i<Math.max(a.length,b.length);i++)diff|=(a.charCodeAt(i)||0)^(b.charCodeAt(i)||0);return diff===0};
const db=()=>{if(!env.DB)throw Error("Database unavailable");return env.DB};
const all=async (sql:string,...params:any[])=> (await db().prepare(sql).bind(...params).all()).results as any[];
const one=async (sql:string,...params:any[])=> await db().prepare(sql).bind(...params).first<any>();
const run=async (sql:string,...params:any[])=>await db().prepare(sql).bind(...params).run();
async function seed(){
 if(await one("SELECT id FROM inventory WHERE id=?", "i0"))return;
 const batch=sampleMenu.map(m=>db().prepare("INSERT OR IGNORE INTO menu (id,name,description,category,price,original_price,image,minutes,diet,rating,stock,available,surplus,deadline,ingredients,tags,featured) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)").bind(m.id,m.name,m.description,m.category,m.price,m.original_price,m.image,m.minutes,m.diet,m.rating,m.stock,m.available,m.surplus,m.deadline,m.ingredients,m.tags,m.featured));
 batch.push(...sampleInventory.map((x,i)=>db().prepare("INSERT OR IGNORE INTO inventory VALUES(?,?,?,?,?,?)").bind("i"+i,...x,now())));
 await db().batch(batch);
}
async function profile(req:Request){
 const id=uid(req); if(!id)return null;
 const email=req.headers.get("oai-authenticated-user-email")||"";
 let name=req.headers.get("oai-authenticated-user-full-name")||email.split("@")[0]||"Student";
 try{if(req.headers.get("oai-authenticated-user-full-name-encoding")==="percent-encoded-utf-8")name=decodeURIComponent(name)}catch{}
 await run("INSERT OR IGNORE INTO profiles(id,name,email) VALUES(?,?,?)",id,name,email);
 return await one("SELECT * FROM profiles WHERE id=?",id);
}
async function admin(id:string){
 if(!id||!env.ADMIN_ACCESS_CODE)return false;
 const g=await one("SELECT * FROM admin_grants WHERE id=?",id);
 return !!g&&g.expires>Date.now()&&same(g.key_hash,await hash(env.ADMIN_ACCESS_CODE));
}
async function read(req:Request){
 await seed();const p=await profile(req);const id=uid(req);const isAdmin=await admin(id);
 const menu=await all("SELECT * FROM menu ORDER BY surplus,featured DESC,id");
 const orders=p?await all("SELECT * FROM orders WHERE user_id=? ORDER BY created DESC",id):[];
 for(const o of orders)o.items=await all("SELECT * FROM order_items WHERE order_id=?",o.id);
 const tickets=p?await all("SELECT * FROM support WHERE user_id=? ORDER BY created DESC",id):[];
 const result:any={menu,profile:p,orders,tickets,admin:isAdmin};
 if(isAdmin){const allOrders=await all("SELECT * FROM orders ORDER BY created DESC");for(const o of allOrders)o.items=await all("SELECT * FROM order_items WHERE order_id=?",o.id);
 result.management={orders:allOrders,inventory:await all("SELECT * FROM inventory ORDER BY name"),tickets:await all("SELECT * FROM support ORDER BY created DESC"),customers:await all("SELECT id,name,email FROM profiles")};}
 return result;
}
export async function GET(req:Request){try{return res(await read(req))}catch(e){console.error(e);return res({error:"Could not connect to the canteen database. Please retry."},503)}}
export async function POST(req:Request){
 try {
 if(req.headers.get("origin")&&req.headers.get("origin")!==new URL(req.url).origin)return res({error:"Invalid origin"},403);
 const id=uid(req);if(!id)return res({error:"Sign in with ChatGPT to continue."},401);
 const p=await profile(req);const b=await req.json() as any;const action=b.action;
 if(action==="adminLogin"){
  if(!env.ADMIN_ACCESS_CODE||!same(await hash(str(b.code,200)),await hash(env.ADMIN_ACCESS_CODE)))return res({error:"Invalid administrator access code."},403);
  await run("INSERT OR REPLACE INTO admin_grants VALUES(?,?,?)",id,Date.now()+3600000*8,await hash(env.ADMIN_ACCESS_CODE));
 } else if(action==="adminLogout"){await run("DELETE FROM admin_grants WHERE id=?",id)}
 else if(action==="profile"){
  const name=str(b.name,70);if(!name)throw Error("Enter your name");
  await run("UPDATE profiles SET name=?,preference=? WHERE id=?",name,str(b.preference,200),id);
 } else if(action==="favorite"){
  const item=await one("SELECT id FROM menu WHERE id=?",str(b.id));if(!item)throw Error("Food not found");
  const fav=JSON.parse(p.favorites||"[]");const f=fav.includes(item.id)?fav.filter((x:string)=>x!==item.id):[...fav,item.id];await run("UPDATE profiles SET favorites=? WHERE id=?",JSON.stringify(f),id);
 } else if(action==="order"){
  if(!Array.isArray(b.items)||!b.items.length||b.items.length>40)throw Error("Your cart is empty or invalid");
  const cart=new Map<string,number>();for(const it of b.items){const key=str(it.id);const qty=num(it.qty,1,20);if(!Number.isInteger(qty))throw Error("Quantity must be a whole number");cart.set(key,(cart.get(key)||0)+qty);}
  const items=[];let subtotal=0;for(const [key,qty] of cart){const m=await one("SELECT * FROM menu WHERE id=?",key);if(!m||!eligible(m)||qty>m.stock||qty>20)throw Error("An item is no longer available in that quantity. Please update your cart.");subtotal+=m.price*qty;items.push({m,qty});}
  const payment=str(b.payment);if(!["Cash on Pickup","UPI (Demo)","Online (Demo)"].includes(payment))throw Error("Select a payment option");
  const pickup=str(b.pickup,60);if(!pickup)throw Error("Select a pickup time");
  const fulfilment="Pickup";const discount=b.coupon==="CAMPUS10"?Math.min(20,Math.floor(subtotal*.1)):0;const orderId="SB-"+crypto.randomUUID().slice(0,8).toUpperCase();
  const statements=[db().prepare("INSERT INTO orders VALUES(?,?,?,?,?,?,?,?,?,?)").bind(orderId,id,p.name,now(),statuses[0],pickup,payment,subtotal-discount,discount,fulfilment)];
  for(const {m,qty} of items){statements.push(db().prepare("UPDATE menu SET stock=CASE WHEN available=1 AND stock>=? THEN stock-? ELSE -1 END WHERE id=?").bind(qty,qty,m.id));statements.push(db().prepare("INSERT INTO order_items VALUES(?,?,?,?,?,?,?)").bind(crypto.randomUUID(),orderId,m.id,m.name,m.price,qty,m.surplus));}
  await db().batch(statements);
  return res({...await read(req),orderId});
 } else if(action==="support"){
  const topic=str(b.topic,50),description=str(b.description,1000),orderId=str(b.orderId);
  if(!topic||description.length<5)throw Error("Please describe your concern");
  if(orderId&&!(await one("SELECT id FROM orders WHERE id=? AND user_id=?",orderId,id)))throw Error("Order not found");
  await run("INSERT INTO support VALUES(?,?,?,?,?,?,?,?,?)","TK-"+crypto.randomUUID().slice(0,8).toUpperCase(),id,p.name,orderId,topic,description,"Open","",now());
 } else if(action==="review"){
  const foodId=str(b.foodId),rating=num(b.rating,1,5),comment=str(b.comment,500);
  if(!Number.isInteger(rating)||!comment)throw Error("Provide a rating and review");
  if(!(await one("SELECT id FROM menu WHERE id=?",foodId)))throw Error("Unknown item");
  await run("INSERT INTO reviews VALUES(?,?,?,?,?,?)",crypto.randomUUID(),id,foodId,rating,comment,now());
  await run("UPDATE menu SET rating=(SELECT AVG(rating) FROM reviews WHERE food_id=?) WHERE id=?",foodId,foodId);
 } else {
  if(!(await admin(id)))return res({error:"Administrator permission required"},403);
  if(action==="saveFood"){
   const m=b.item;const name=str(m.name,90),desc=str(m.description,400);if(!name||!desc)throw Error("Name and description are required");
   const price=Math.round(num(m.price,1,5000)),stock=Math.floor(num(m.stock,0,5000)),minutes=Math.floor(num(m.minutes,1,180)),original=Math.round(num(m.original_price||0,0,5000));const surplus=m.surplus?1:0;const deadline=str(m.deadline,16);if(surplus&&(!/^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d$/.test(deadline)||original<=price))throw Error("Surplus needs a valid deadline and original price greater than the offer price.");
   const img=str(m.image,500000);if(img.startsWith("data:")&&!/^data:image\/(png|jpeg|webp);base64,/.test(img))throw Error("Unsupported image");
   await run("INSERT INTO menu VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,description=excluded.description,category=excluded.category,price=excluded.price,original_price=excluded.original_price,image=excluded.image,minutes=excluded.minutes,diet=excluded.diet,stock=excluded.stock,available=excluded.available,surplus=excluded.surplus,deadline=excluded.deadline,ingredients=excluded.ingredients,tags=excluded.tags,featured=excluded.featured",str(m.id)||crypto.randomUUID(),name,desc,str(m.category,30),price,original,img||"thali",minutes,m.diet==="Non-veg"?"Non-veg":"Veg",4.5,stock,m.available?1:0,surplus,deadline,str(m.ingredients,300),str(m.tags,100),m.featured?1:0);
  } else if(action==="deleteFood"){await run("DELETE FROM menu WHERE id=?",str(b.id))}
  else if(action==="orderStatus"){
   const o=await one("SELECT * FROM orders WHERE id=?",str(b.id));if(!o)throw Error("Order not found");
   const next=str(b.status);if(!statuses.includes(next)||["Completed","Cancelled"].includes(o.status)||!(next==="Cancelled"||statuses.indexOf(next)===statuses.indexOf(o.status)+1))throw Error("Invalid order status transition");
   const statements:any[]=[];
   if(next==="Cancelled"){const items=await all("SELECT * FROM order_items WHERE order_id=?",o.id);for(const it of items)statements.push(db().prepare("UPDATE menu SET stock=stock+? WHERE id=? AND EXISTS (SELECT 1 FROM orders WHERE id=? AND status=?)").bind(it.qty,it.food_id,o.id,o.status));}
   statements.push(db().prepare("UPDATE orders SET status=? WHERE id=? AND status=?").bind(next,o.id,o.status));
   await db().batch(statements);
  } else if(action==="saveInventory"){
   const x=b.item;const name=str(x.name,80),unit=str(x.unit,20);if(!name||!unit)throw Error("Name and unit required");
   await run("INSERT OR REPLACE INTO inventory VALUES(?,?,?,?,?,?)",str(x.id)||crypto.randomUUID(),name,num(x.quantity),unit,num(x.threshold),now());
  } else if(action==="ticketStatus"){
   const status=str(b.status);if(!["Open","In review","Resolved","Declined"].includes(status))throw Error("Invalid ticket status");
   await run("UPDATE support SET status=?,response=? WHERE id=?",status,str(b.response,1000),str(b.id));
  } else return res({error:"Unknown action"},400);
 }
 return res(await read(req));
 }catch(e:any){console.error(e);const msg=e?.message||"Action failed";return res({error:msg.includes("D1_ERROR")?"The database could not complete the action. Please refresh and try again.":msg},400)}
}
