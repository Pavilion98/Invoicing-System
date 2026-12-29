import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./prototype.css";

export const metadata: Metadata = {
  title: "Haddad Studio prototype",
  description: "Fixture-only Block 10 frontend prototype",
};

export default function PrototypeLayout({ children }: { children: ReactNode }) {
  return <div className="prototype-root">{children}</div>;
}
