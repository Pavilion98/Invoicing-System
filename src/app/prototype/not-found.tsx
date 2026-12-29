import Link from "next/link";

export default function PrototypeNotFound() {
  return (
    <main className="prototype-main">
      <h1>Unknown gallery state</h1>
      <p>That screen and state combination is not in the 136-route manifest.</p>
      <Link href="/prototype">Return to the gallery</Link>
    </main>
  );
}
