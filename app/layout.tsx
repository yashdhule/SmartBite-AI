import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title:"SmartBite AI — Your campus, your cravings",description:"The smarter way to eat on campus. Discover, order, and rescue meals.",icons:{icon:"/favicon.svg"}};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>}
