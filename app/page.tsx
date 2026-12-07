import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Logo } from "./chrome";

export const metadata: Metadata = {
  title: "The Pearls · EUDIPLO demo",
  description:
    "Demo: a hotel that verifies the guest's identity from the EU Digital Identity Wallet and issues the booking back into it.",
};

/** Intro of the demo: what it shows, then into the hotel. */
export default async function Intro() {
  await connection(); // read the URLs at request time, not at build time
  const hubUrl = process.env.DEMO_HUB_URL ?? "http://localhost:3003";
  const nextUrl = process.env.NEXT_DEMO_URL ?? "http://localhost:3000";

  return (
    <main className="welcome">
      <div className="welcome-text">
        <Logo size={40} />
        <div className="welcome-copy">
          <p className="welcome-step">EUDIPLO demo 02 / 03 · Verify &amp; issue</p>
          <h1>
            <em>The</em> Pearls
          </h1>
          <p className="welcome-lead">
            The wallet in both directions: the guest’s identity arrives verified from the wallet — no forms — and the
            booking is issued back into it, for a check-in in seconds.
          </p>
          <p className="welcome-note">A demonstration experience by Open Elements · Built on EUDIPLO · not a real hotel</p>
          <Link href="/hotel" className="welcome-cta">
            Step inside <span aria-hidden="true">→</span>
          </Link>
          <nav className="welcome-links" aria-label="Demos">
            <a href={hubUrl}>
              <span aria-hidden="true">←</span> Back to overview
            </a>
            <a href={nextUrl}>
              Next: Demo Government <span aria-hidden="true">→</span>
            </a>
          </nav>
        </div>
      </div>

      <figure className="welcome-photo">
        <div className="welcome-frame">
          {/* eslint-disable-next-line @next/next/no-img-element -- static photo, same as the room cards */}
          <img src="/photos/room-linen.jpg" alt="A sunlit bedroom with linen sheets and an open door to the lake" />
        </div>
        <figcaption>
          The Linen Room, morning light <span className="welcome-dot" aria-hidden="true" />
        </figcaption>
      </figure>
    </main>
  );
}
