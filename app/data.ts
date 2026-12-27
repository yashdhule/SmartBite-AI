export const categories=["All","Breakfast","Lunch","Snacks","Beverages","Healthy","Budget","Surplus"];
export const istDate=()=>new Date().toLocaleDateString("sv-SE",{timeZone:"Asia/Kolkata"});
export const istTime=()=>new Date().toLocaleTimeString("en-GB",{timeZone:"Asia/Kolkata",hour12:false,hour:"2-digit",minute:"2-digit"});
export const foodImages=["paneer","dosa","chole","sandwich","thali","lassi"];
export const statuses=["Order Placed","Order Accepted","Preparing","Ready for Pickup","Completed","Cancelled"];
export const money=(n:number)=>"₹"+Math.round(n).toLocaleString("en-IN");
const item=(id:string,name:string,description:string,category:string,price:number,image:string,minutes:number,stock:number,ingredients:string,tags:string,rating=4.7,featured=1,original_price=0,surplus=0)=>({id,name,description,category,price,image,minutes,stock,ingredients,tags,rating,featured,original_price,surplus,deadline:surplus?istDate()+"T17:30":"",available:1,diet:"Veg"});
export const sampleMenu=[
 item("p1","Paneer Tikka Bowl","Smoky grilled paneer, fragrant rice & crisp garden veggies.","Lunch",79,"paneer",12,28,"Paneer, rice, peppers, spices","protein,filling,spicy",4.9),
 item("p2","Masala Dosa","Golden crispy dosa with spiced aloo, sambar & coconut chutney.","Breakfast",49,"dosa",10,35,"Rice, lentils, potato, coconut","filling,spicy",4.8),
 item("p3","Chole Bhature","Punjabi-style chickpea curry with fluffy bhature.","Lunch",65,"chole",15,22,"Chickpeas, flour, onion, spices","protein,filling,spicy",4.7),
 item("p4","Grilled Veg Sandwich","Toasted sandwich stuffed with crunchy veggies & cheese.","Snacks",39,"sandwich",8,30,"Bread, cheese, vegetables","light,mild",4.6),
 item("p5","Homestyle Dal Rice","Comforting dal, steamed rice, salad & pickle.","Healthy",59,"thali",10,25,"Lentils, rice, salad, spices","protein,mild,filling",4.8),
 item("p6","Mango Lassi","Chilled creamy mango yogurt drink.","Beverages",35,"lassi",3,40,"Mango, yogurt, sugar","light,mild",4.7),
 item("s1","Rescue Dal Rice Bowl","Fresh surplus from today's kitchen. Same good food, better price.","Lunch",35,"thali",5,6,"Lentils, rice, salad","mild,filling,rescue",4.8,0,59,1),
 item("s2","Rescue Veg Sandwich","Freshly prepared extra sandwiches, ready for pickup.","Snacks",25,"sandwich",5,4,"Bread, cheese, vegetables","light,mild,rescue",4.6,0,39,1),
];
export const sampleInventory=[["Rice",12,"kg",5],["Paneer",4,"kg",2],["Lentils",3.5,"kg",4],["Vegetables",9,"kg",4],["Bread",18,"loaves",5],["Yogurt",8,"litres",3]];
export const sampleForecast=[{name:"Mon",value:42},{name:"Tue",value:56},{name:"Wed",value:48},{name:"Thu",value:68},{name:"Fri",value:61},{name:"Sat",value:31},{name:"Sun",value:25}];
export const eligible=(m:any)=>m.available && m.stock>0 && (!m.surplus || !m.deadline || m.deadline>(m.deadline.length>5?istDate()+"T"+istTime():istTime()));
export const recommend=(menu:any[],query:string,defaultBudget=100)=> {
 const match=query.match(/(?:₹|rs\.?\s*|rupees?\s*|under\s+|within\s+|budget\s+)(\d+)/i) || query.match(/(\d+)\s*(?:rupees?|rs)/i);
 const budget=match?Number(match[1]):defaultBudget;
 const q=query.toLowerCase(); const tags= ["protein","light","filling","mild"].filter(x=>q.includes(x));
 if(/not spicy|no spicy|don't want spicy|non.spicy/.test(q))tags.push("mild");
 let results=menu.filter(m=>eligible(m) && m.price<=budget && (!tags.includes("mild") || !m.tags.includes("spicy")));
 if(q.includes("breakfast"))results=results.filter(m=>m.category==="Breakfast");
 if(q.includes("lunch"))results=results.filter(m=>["Lunch","Healthy"].includes(m.category));
 if(q.includes("snack"))results=results.filter(m=>m.category==="Snacks");
 return {budget,items:results.sort((a,b)=>{const score=(m:any)=>tags.filter(t=>m.tags.includes(t)).length*10+(q.includes("healthy")&&m.category==="Healthy"?12:0)+m.rating;return score(b)-score(a)}).slice(0,4)};
};
