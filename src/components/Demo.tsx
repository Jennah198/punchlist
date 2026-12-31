"use client";
import { useState } from "react";

const MARKS = [
  { at: "pill", name: "Badge over the headline", why: "It says nothing and it is read first. Let the headline lead." },
  { at: "head", name: "Gradient text", why: "“Supercharge your schedule” fits any product. Say what it does, in one colour." },
  { at: "cta", name: "Glowing violet button", why: "The shade every tool starts with. Pick a colour from the subject: here, the red pencil of an appointment book." },
  { at: "proof", name: "A number nobody can check", why: "The AI made it up. Name a real customer or leave it out." },
  { at: "cards", name: "Three identical icon cards", why: "They describe the product. Showing a real Tuesday in the calendar explains it faster." },
];
const DAY = [["9:00", "Selam", "Cut", 2], ["10:00", "Free", "", 1], ["10:30", "Daniel", "Beard", 1], ["11:00", "Hana", "Colour", 3], ["12:30", "Free", "", 1]] as const;

/** The same made-up product twice: as a tool gives it to you, and after working through the list. */
export function Demo() {
  const [fixed, setFixed] = useState(false);
  const [open, setOpen] = useState(1);
  return (
    <div className="demo">
      <div className="demo-bar" role="group" aria-label="Example page">
        <button type="button" aria-pressed={!fixed} onClick={() => setFixed(false)}>As generated</button>
        <button type="button" aria-pressed={fixed} onClick={() => setFixed(true)}>After the list</button>
      </div>
      {fixed ? (
        <div className="demo-page good">
          <div className="good-text">
            <p className="good-brand">Tinsae</p>
            <p className="good-h">Your clients book their own haircut, day or night</p>
            <p>For salons that still take bookings by phone.</p>
            <span className="good-cta">See a sample week</span>
          </div>
          <div className="book" role="img" aria-label="An appointment book for Tuesday with three bookings and two free slots">
            <p className="book-day">Tuesday 14</p>
            {DAY.map(([time, who, what, len]) => (
              <div key={time} className={who === "Free" ? "slot free" : "slot"} style={{ minHeight: 24 + Number(len) * 14 }}>
                <span>{time}</span><b>{who}</b><i>{what}</i>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="demo-page bad">
          <span className="bad-pill" data-on={open === 0}>✨ Introducing Tinsae 2.0<Tag n={0} open={open} set={setOpen} /></span>
          <p className="bad-h" data-on={open === 1}><span>Supercharge your schedule</span><Tag n={1} open={open} set={setOpen} /></p>
          <p className="bad-sub">The seamless all-in-one platform for modern salons.</p>
          <span className="bad-cta" data-on={open === 2}>Get started 🚀<Tag n={2} open={open} set={setOpen} /></span>
          <p className="bad-proof" data-on={open === 3}>Trusted by 10,000+ salons<Tag n={3} open={open} set={setOpen} /></p>
          <div className="bad-cards" data-on={open === 4}>
            {[["⚡", "Lightning fast"], ["🔒", "Secure"], ["🎨", "Beautiful"]].map(([icon, name]) => (
              <div key={name}><span aria-hidden>{icon}</span><b>{name}</b><i>Built for teams who want more.</i></div>
            ))}
            <Tag n={4} open={open} set={setOpen} />
          </div>
        </div>
      )}
      <p className="demo-note" aria-live="polite">
        {fixed ? <><b>Same product, one evening later.</b> The words name the customer, the page shows the thing itself, and red appears once.</>
          : <><b>{open + 1}. {MARKS[open].name}.</b> {MARKS[open].why}</>}
      </p>
    </div>
  );
}

function Tag({ n, open, set }: { n: number; open: number; set: (n: number) => void }) {
  return (
    <button type="button" className={`tape tag at-${MARKS[n].at}`} aria-pressed={open === n} aria-label={`${n + 1}. ${MARKS[n].name}`} onClick={() => set(n)}>{n + 1}</button>
  );
}
