'use client';

import { project, units, landmarks, flatRooms, type Unit, type RoomKey } from '@/content/project';

const statusLabel: Record<Unit['status'], string> = {
  available: 'Available',
  booked: 'Booked',
  hold: 'On hold',
};

export function Header() {
  return (
    <header className="header">
      <a href="#top" className="brand">
        <span className="brand-mark">॥</span>
        <span>
          MORYA <b>COMPLEX</b>
        </span>
      </a>
      <nav className="nav">
        <a href="#location">Location</a>
        <a href="#building">Building</a>
        <a href="#choose">Flats</a>
        <a href="#amenities">Amenities</a>
        <a href="#emi">EMI</a>
      </nav>
      <a href="#contact" className="btn btn-primary btn-sm">
        Book site visit
      </a>
    </header>
  );
}

export function Hero() {
  return (
    <section id="top" data-scene="0" className="scene-section scene-hero">
      <div className="sticky">
        <div className="panel panel-hero">
          <p className="eyebrow">{project.city} · Satara district</p>
          <h1>
            Morya <span>Complex</span>
          </h1>
          <p className="mr">{project.taglineMr}</p>
          <p className="lead">
            A 6-storey address with <b>20 spacious 2 BHK homes</b> and <b>4 ground-floor office spaces</b>, right in the
            heart of Karad.
          </p>
          <div className="row">
            <a href="#choose" className="btn btn-primary">
              Explore flats
            </a>
            <a href="#contact" className="btn btn-ghost">
              Book a site visit
            </a>
          </div>
          <ul className="stats">
            <li>
              <b>G+5</b>
              <span>Storeys</span>
            </li>
            <li>
              <b>712–745</b>
              <span>sq ft carpet</span>
            </li>
            <li>
              <b>₹42 L*</b>
              <span>Onwards</span>
            </li>
          </ul>
        </div>
        <div className="scroll-hint">Scroll to explore</div>
      </div>
    </section>
  );
}

export function LocationSection() {
  return (
    <section id="location" data-scene="1" className="scene-section">
      <div className="sticky">
        <div className="panel reveal">
          <p className="eyebrow">01 · Location</p>
          <h2>Everything Karad offers, minutes away</h2>
          <ul className="landmarks">
            {landmarks.map((l) => (
              <li key={l.name}>
                <span>{l.name}</span>
                <b>{l.time}</b>
              </li>
            ))}
          </ul>
          <p className="muted small">{project.address}</p>
        </div>
      </div>
    </section>
  );
}

export function ExplodeSection() {
  return (
    <section id="building" data-scene="2" className="scene-section">
      <div className="sticky">
        <div className="panel reveal">
          <p className="eyebrow">02 · The building</p>
          <h2>Six floors, thoughtfully stacked</h2>
          <ul className="floor-list">
            <li>
              <b>Terrace</b> Garden, yoga deck & solar panels
            </li>
            <li>
              <b>Floors 1–5</b> 4 × 2 BHK per floor, every flat with a balcony
            </li>
            <li>
              <b>Ground</b> 4 office spaces with glass fronts on the main road
            </li>
          </ul>
          <p className="muted">Central lift and staircase core. Only 4 homes per floor, so more privacy and light.</p>
        </div>
      </div>
    </section>
  );
}

export function ChooseSection({
  selectedId,
  onSelect,
  onEnquire,
}: {
  selectedId: string;
  onSelect: (id: string) => void;
  onEnquire: (id: string) => void;
}) {
  const sel = units.find((u) => u.id === selectedId)!;
  const floorUnits = units.filter((u) => u.floor === sel.floor);
  return (
    <section id="choose" data-scene="3" className="scene-section scene-tall">
      <div className="sticky">
        <div className="panel panel-choose reveal">
          <p className="eyebrow">03 · Choose your home</p>
          <h2>Pick a floor, then a unit</h2>
          <div className="floor-tabs" role="tablist" aria-label="Floor">
            {[0, 1, 2, 3, 4, 5].map((f) => (
              <button
                key={f}
                role="tab"
                aria-selected={sel.floor === f}
                className={sel.floor === f ? 'active' : ''}
                onClick={() => onSelect(units.find((u) => u.floor === f)!.id)}
              >
                {f === 0 ? 'G' : f}
              </button>
            ))}
          </div>
          <div className="unit-grid">
            {floorUnits.map((u) => (
              <button
                key={u.id}
                className={`unit ${u.status} ${u.id === selectedId ? 'active' : ''}`}
                onClick={() => onSelect(u.id)}
              >
                <b>{u.id}</b>
                <span>{statusLabel[u.status]}</span>
              </button>
            ))}
          </div>
          <div className="unit-detail">
            <div>
              <span className="muted small">Unit</span>
              <b>{sel.id}</b>
            </div>
            <div>
              <span className="muted small">Type</span>
              <b>{sel.type}</b>
            </div>
            <div>
              <span className="muted small">Carpet</span>
              <b>{sel.carpet} sq ft</b>
            </div>
            <div>
              <span className="muted small">Facing</span>
              <b>{sel.facing}</b>
            </div>
            <div>
              <span className="muted small">Price</span>
              <b>{sel.price}</b>
            </div>
            <div>
              <span className="muted small">Status</span>
              <b className={`st-${sel.status}`}>{statusLabel[sel.status]}</b>
            </div>
          </div>
          <button className="btn btn-primary" onClick={() => onEnquire(sel.id)} disabled={sel.status === 'booked'}>
            {sel.status === 'booked' ? 'Already booked' : `Enquire for ${sel.id}`}
          </button>
          <p className="legend">
            <i className="dot available" /> Available <i className="dot hold" /> On hold <i className="dot booked" />{' '}
            Booked · Tip: click a unit in 3D
          </p>
        </div>
      </div>
    </section>
  );
}

export function InteriorSection({ room, onRoom }: { room: RoomKey | null; onRoom: (k: RoomKey | null) => void }) {
  const cur = flatRooms.find((r) => r.key === room);
  return (
    <section id="interior" data-scene="4" className="scene-section scene-tall">
      <div className="sticky">
        <div className="panel panel-interior reveal">
          <p className="eyebrow">04 · Step inside</p>
          <h2>{cur ? cur.name : 'A 2 BHK designed for real family life'}</h2>
          <div className="room-tabs" role="tablist" aria-label="Rooms">
            <button role="tab" aria-selected={!room} className={!room ? 'active' : ''} onClick={() => onRoom(null)}>
              Whole flat
            </button>
            {flatRooms.map((r) => (
              <button
                key={r.key}
                role="tab"
                aria-selected={room === r.key}
                className={room === r.key ? 'active' : ''}
                onClick={() => onRoom(r.key)}
              >
                {r.name.replace(' + dining', '')}
              </button>
            ))}
          </div>
          {cur ? (
            <div className="room-detail">
              <p className="room-size">
                <b>{cur.size}</b> · {cur.note}
              </p>
              <ul className="features">
                {cur.features.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="room-size">
              <b>745 sq ft carpet</b> · 2 bedrooms, 2 bathrooms, living, kitchen with dining and a balcony. Pick a
              room to step inside.
            </p>
          )}
          <p className="legend">Tip: tap the orange dots in 3D to visit a room</p>
        </div>
      </div>
    </section>
  );
}
