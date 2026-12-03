"use client";
import { signOut } from "next-auth/react";
export function Logout() { return <button className="secondary" onClick={()=>signOut({callbackUrl:"/"})}>Log out</button>; }
export function PrintButton() { return <button onClick={()=>window.print()}>Print / save PDF</button>; }
