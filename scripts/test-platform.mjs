import {build} from "esbuild";
import {DatabaseSync} from "node:sqlite";
import {readFileSync,mkdtempSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
const testdir=mkdtempSync(join(tmpdir(),"smartbite-tests-"));
const sql=new DatabaseSync(":memory:");
sql.exec(readFileSync("drizzle/0000_young_the_stranger.sql","utf8"));
const D1={prepare(query){return {bind(...params){return {async all(){return {results:sql.prepare(query).all(...params)}},async first(){return sql.prepare(query).get(...params)||null},async run(){return sql.prepare(query).run(...params)}}}}},async batch(stmts){sql.exec("BEGIN");try{const results=[];for(const stmt of stmts)results.push(await stmt.run());sql.exec("COMMIT");return results}catch(e){sql.exec("ROLLBACK");throw e}}};
globalThis.__testEnv={DB:D1,ADMIN_ACCESS_CODE:"TEST-ONLY-CODE"};
try{
const file=join(testdir,"route.mjs");
await build({entryPoints:["app/api/platform/route.ts"],bundle:true,platform:"node",format:"esm",outfile:file,plugins:[{name:"test-env",setup(builder){builder.onResolve({filter:/^cloudflare:workers$/},()=>({path:"test",namespace:"env"}));builder.onLoad({filter:/.*/,namespace:"env"},()=>({contents:"export const env=globalThis.__testEnv;"}))}}]});
const {GET,POST}=await import(pathToFileURL(file).href);
function req(id,action=null,fields={}){const headers={"Content-Type":"application/json"};if(id){headers["oai-authenticated-user-id"]=id;headers["oai-authenticated-user-email"]=id+"@example.test"}return new Request("https://localhost/api/platform",{method:action?"POST":"GET",headers,...(action?{body:JSON.stringify({action,...fields})}:{})})}
async function get(id){const r=await GET(req(id));assert.equal(r.status,200);return r.json()}
async function post(id,action,fields,expected=200){const r=await POST(req(id,action,fields));const body=await r.json();assert.equal(r.status,expected,JSON.stringify(body));return body}
let d=await get("student");assert.equal(d.menu.length,8);assert.equal(d.orders.length,0);
await post(null,"order",{},401);await post("student","saveInventory",{item:{}},403);
await post("admin","adminLogin",{code:"wrong"},403);
await post("admin","adminLogin",{code:"TEST-ONLY-CODE"});
let ordered=await post("student","order",{items:[{id:"p2",qty:2}],pickup:"ASAP",payment:"UPI (Demo)",coupon:"CAMPUS10"});assert.equal(ordered.orders[0].total,89);assert.equal(ordered.menu.find(x=>x.id==="p2").stock,33);
assert.equal((await get("different-student")).orders.length,0);
const orderId=ordered.orderId;
await post("student","order",{items:[{id:"p2",qty:40}],pickup:"ASAP",payment:"Cash on Pickup"},400);
d=await get("admin");assert.equal(d.management.orders[0].id,orderId);
await post("admin","orderStatus",{id:orderId,status:"Order Accepted"});
await post("admin","orderStatus",{id:orderId,status:"Preparing"});
assert.equal((await get("student")).orders[0].status,"Preparing");
await post("student","support",{orderId,topic:"Cancellation request",description:"Please cancel this demo order."});
d=await get("admin");assert.equal(d.management.tickets.length,1);
await post("admin","ticketStatus",{id:d.management.tickets[0].id,status:"Resolved",response:"Order reviewed"});
await post("admin","orderStatus",{id:orderId,status:"Cancelled"});
d=await get("student");assert.equal(d.orders[0].status,"Cancelled");assert.equal(d.menu.find(x=>x.id==="p2").stock,35);assert.equal(d.tickets[0].status,"Resolved");
await post("student","favorite",{id:"p2"});assert.equal(JSON.parse((await get("student")).profile.favorites)[0],"p2");
d=await get("admin");const meal=d.menu.find(x=>x.id==="p2");await post("admin","saveFood",{item:{...meal,price:55}});assert.equal((await get("student")).menu.find(x=>x.id==="p2").price,55);
await post("admin","saveInventory",{item:{name:"Test stock",quantity:2,unit:"kg",threshold:3}});assert.ok((await get("admin")).management.inventory.some(x=>x.name==="Test stock"));
await post("admin","adminLogout",{});await post("admin","deleteFood",{id:"p2"},403);
console.log("PASS: schema, seed, authentication, admin permissions, cart totals, stock, orders, isolation, status transitions, support, favourites, menu updates, inventory.");
}finally{sql.close();rmSync(testdir,{recursive:true,force:true})}
