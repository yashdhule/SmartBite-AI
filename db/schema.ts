import { sqliteTable, text, integer, real, check } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";
export const profiles = sqliteTable("profiles",{
 id:text("id").primaryKey(), name:text("name").notNull(), email:text("email").notNull(), favorites:text("favorites").notNull().default("[]"), preference:text("preference").notNull().default("")
});
export const adminGrants=sqliteTable("admin_grants",{id:text("id").primaryKey(),expires:integer("expires").notNull(),keyHash:text("key_hash").notNull()});
export const menu=sqliteTable("menu",{
 id:text("id").primaryKey(),name:text("name").notNull(),description:text("description").notNull(),category:text("category").notNull(),price:integer("price").notNull(),originalPrice:integer("original_price").notNull().default(0),image:text("image").notNull(),minutes:integer("minutes").notNull(),diet:text("diet").notNull(),rating:real("rating").notNull().default(4.5),stock:integer("stock").notNull(),available:integer("available").notNull().default(1),surplus:integer("surplus").notNull().default(0),deadline:text("deadline").notNull().default(""),ingredients:text("ingredients").notNull().default(""),tags:text("tags").notNull().default(""),featured:integer("featured").notNull().default(0)
},t=>[check("menu_stock_nonnegative",sql`${t.stock} >= 0`),check("menu_price_nonnegative",sql`${t.price} >= 0`)]);
export const orders=sqliteTable("orders",{
 id:text("id").primaryKey(),userId:text("user_id").notNull(),customer:text("customer").notNull(),created:text("created").notNull(),status:text("status").notNull(),pickup:text("pickup").notNull(),payment:text("payment").notNull(),total:integer("total").notNull(),discount:integer("discount").notNull().default(0),fulfilment:text("fulfilment").notNull().default("Pickup")
});
export const orderItems=sqliteTable("order_items",{
 id:text("id").primaryKey(),orderId:text("order_id").notNull().references(()=>orders.id),foodId:text("food_id").notNull(),name:text("name").notNull(),price:integer("price").notNull(),qty:integer("qty").notNull(),surplus:integer("surplus").notNull().default(0)
});
export const inventory=sqliteTable("inventory",{id:text("id").primaryKey(),name:text("name").notNull(),quantity:real("quantity").notNull(),unit:text("unit").notNull(),threshold:real("threshold").notNull(),updated:text("updated").notNull()});
export const support=sqliteTable("support",{id:text("id").primaryKey(),userId:text("user_id").notNull(),customer:text("customer").notNull(),orderId:text("order_id").notNull(),topic:text("topic").notNull(),description:text("description").notNull(),status:text("status").notNull(),response:text("response").notNull().default(""),created:text("created").notNull()});
export const reviews=sqliteTable("reviews",{id:text("id").primaryKey(),userId:text("user_id").notNull(),foodId:text("food_id").notNull(),rating:integer("rating").notNull(),comment:text("comment").notNull(),created:text("created").notNull()});
