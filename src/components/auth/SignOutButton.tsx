"use client";

import { signOut } from "next-auth/react";
import { LogOut } from "lucide-react";

export function SignOutButton() {
  return <button className="signout-button" onClick={() => signOut({ callbackUrl: "/" })}><LogOut size={15} /> Sign out</button>;
}
