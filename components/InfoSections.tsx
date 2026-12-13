'use client';

import { useEffect, useMemo, useState } from 'react';
import { amenities, specs, progress, project, units } from '@/content/project';

export function Amenities() {
  return (
    <section id="amenities" className="info-section">
      <p className="eyebrow reveal">05 · Amenities</p>
      <h2 className="reveal">Comforts that come standard</h2>
      <div className="cards">
        {amenities.map((a) => (
          <article key={a.title} className="card reveal">
            <span className="card-icon" aria-hidden="true">
              {a.icon}
            </span>
            <h3>{a.title}</h3>
            <p>{a.text}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

export function Specs() {
  return (
    <section id="specs" className="info-section alt">
      <p className="eyebrow reveal">06 · Specifications</p>
      <h2 className="reveal">Built right, inside and out</h2>
      <dl className="specs">
        {specs.map((s) => (
          <div key={s.title} className="reveal">
            <dt>{s.title}</dt>
            <dd>{s.text}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export function Progress() {
  return (
    <section id="progress" className="info-section">
      <p className="eyebrow reveal">07 · Construction progress</p>
      <h2 className="reveal">On schedule for {project.possession}</h2>
      <ol className="timeline">
        {progress.map((p) => (
          <li key={p.title} className={`reveal ${p.done ? 'done' : ''}`}>
            <span className="t-date">{p.date}</span>
            <span className="t-title">{p.title}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

const inr = (n: number) => '₹' + Math.round(n).toLocaleString('en-IN');

export function Emi() {
  const [amount, setAmount] = useState(3500000);
  const [rate, setRate] = useState(8.5);
  const [years, setYears] = useState(20);
  const { emi, total, interest } = useMemo(() => {
    const r = rate / 12 / 100;
    const n = years * 12;
    const emi = r === 0 ? amount / n : (amount * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
    return { emi, total: emi * n, interest: emi * n - amount };
  }, [amount, rate, years]);

  return (
    <section id="emi" className="info-section alt">
      <p className="eyebrow reveal">08 · Plan your budget</p>
      <h2 className="reveal">EMI calculator</h2>
      <div className="emi reveal">
        <div className="emi-inputs">
          <label>
            <span>
              Loan amount <b>{inr(amount)}</b>
            </span>
            <input
              type="range"
              min={500000}
              max={6000000}
              step={50000}
              value={amount}
              onChange={(e) => setAmount(+e.target.value)}
            />
          </label>
          <label>
            <span>
              Interest rate <b>{rate.toFixed(2)} %</b>
            </span>
            <input type="range" min={6} max={13} step={0.05} value={rate} onChange={(e) => setRate(+e.target.value)} />
          </label>
          <label>
            <span>
              Tenure <b>{years} years</b>
            </span>
            <input type="range" min={5} max={30} step={1} value={years} onChange={(e) => setYears(+e.target.value)} />
          </label>
        </div>
        <div className="emi-result">
          <span className="muted">Monthly EMI</span>
          <strong>{inr(emi)}</strong>
          <div className="emi-split">
            <div>
              <span className="muted small">Total interest</span>
              <b>{inr(interest)}</b>
            </div>
            <div>
              <span className="muted small">Total payable</span>
              <b>{inr(total)}</b>
            </div>
          </div>
          <p className="muted small">Indicative only. Actual EMI depends on your bank.</p>
        </div>
      </div>
    </section>
  );
}

export function Contact({ preset }: { preset: string }) {
  const [interest, setInterest] = useState('2 BHK');
  const [sent, setSent] = useState<null | { name: string; phone: string; date: string; note: string }>(null);
  useEffect(() => {
    if (preset) setInterest(`Unit ${preset}`);
  }, [preset]);

  const options = useMemo(
    () => ['2 BHK', 'Office space', ...units.filter((u) => u.status !== 'booked').map((u) => `Unit ${u.id}`)],
    []
  );

  const waText = sent
    ? `Hello, I am ${sent.name}. I am interested in ${interest} at Morya Complex, Karad.` +
      (sent.date ? ` Preferred site visit: ${sent.date}.` : '') +
      (sent.note ? ` ${sent.note}` : '')
    : '';

  return (
    <section id="contact" className="info-section contact">
      <div className="contact-grid">
        <div className="reveal">
          <p className="eyebrow">09 · Visit us</p>
          <h2>Book a site visit</h2>
          <p className="lead">See the sample flat, check the views and meet our team at the site office.</p>
          <ul className="contact-list">
            <li>
              <span>Call</span>
              <a href={`tel:${project.phone.replace(/\s/g, '')}`}>{project.phone}</a>
            </li>
            <li>
              <span>Email</span>
              <a href={`mailto:${project.email}`}>{project.email}</a>
            </li>
            <li>
              <span>Site office</span>
              <p>{project.address}</p>
            </li>
            <li>
              <span>MahaRERA</span>
              <p>{project.rera}</p>
            </li>
          </ul>
        </div>
        <form
          className="form reveal"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            // TODO: send to backend / Google Sheet when real details are available.
            setSent({
              name: String(f.get('name') || ''),
              phone: String(f.get('phone') || ''),
              date: String(f.get('date') || ''),
              note: String(f.get('note') || ''),
            });
          }}
        >
          {sent ? (
            <div className="sent">
              <h3>Thank you, {sent.name}!</h3>
              <p>Our team will call you on {sent.phone} shortly.</p>
              <a
                className="btn btn-primary"
                href={`https://wa.me/${project.whatsapp}?text=${encodeURIComponent(waText)}`}
                target="_blank"
                rel="noreferrer"
              >
                Continue on WhatsApp
              </a>
              <button type="button" className="btn btn-ghost" onClick={() => setSent(null)}>
                New enquiry
              </button>
            </div>
          ) : (
            <>
              <label>
                Full name
                <input name="name" required autoComplete="name" />
              </label>
              <label>
                Mobile number
                <input name="phone" required inputMode="tel" pattern="[0-9+ ]{10,15}" autoComplete="tel" />
              </label>
              <label>
                Interested in
                <select value={interest} onChange={(e) => setInterest(e.target.value)}>
                  {options.map((o) => (
                    <option key={o}>{o}</option>
                  ))}
                </select>
              </label>
              <label>
                Preferred visit date
                <input name="date" type="date" />
              </label>
              <label>
                Message (optional)
                <textarea name="note" rows={3} />
              </label>
              <button className="btn btn-primary" type="submit">
                Request a call back
              </button>
            </>
          )}
        </form>
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="footer">
      <div>
        <b>MORYA COMPLEX</b> · {project.city}
        <p className="muted small">by {project.builder}</p>
      </div>
      <p className="muted small">
        MahaRERA No. {project.rera}. All images are artistic impressions. Project details, prices and availability on this
        site are placeholders for demonstration and are not an offer. *Prices exclusive of registration, stamp duty & GST.
      </p>
    </footer>
  );
}

export function WhatsAppFab() {
  return (
    <a
      className="wa-fab"
      href={`https://wa.me/${project.whatsapp}?text=${encodeURIComponent('Hello, I want details of Morya Complex, Karad.')}`}
      target="_blank"
      rel="noreferrer"
      aria-label="Chat on WhatsApp"
    >
      <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
        <path
          fill="currentColor"
          d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3a.5.5 0 0 0 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 11.9 11.9 0 0 0 4.6 4c1.7.7 2.4.8 3.2.7a2.8 2.8 0 0 0 1.8-1.3 2.3 2.3 0 0 0 .2-1.3c-.1-.1-.3-.2-.6-.3Z"
        />
      </svg>
    </a>
  );
}
