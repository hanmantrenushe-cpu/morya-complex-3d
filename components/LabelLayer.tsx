'use client';

import { labelEls } from '@/lib/labels';
import { flatRooms, landmarks, type RoomKey } from '@/content/project';

export const FLOOR_LABELS = [
  'Ground · 4 Office spaces',
  '1st Floor · 4 × 2 BHK',
  '2nd Floor · 4 × 2 BHK',
  '3rd Floor · 4 × 2 BHK',
  '4th Floor · 4 × 2 BHK',
  '5th Floor · 4 × 2 BHK',
  'Terrace · Garden, Yoga deck, Solar',
];

const reg = (id: string) => (el: HTMLDivElement | null) => {
  if (el) labelEls.set(id, el);
  else labelEls.delete(id);
};

/** DOM labels that follow 3D anchors (positioned by LabelProjector inside the canvas). */
export function LabelLayer({ room, onRoom }: { room: RoomKey | null; onRoom: (k: RoomKey) => void }) {
  return (
    <div className="label-layer" aria-hidden="true">
      {FLOOR_LABELS.map((t, i) => (
        <div key={`floor-${i}`} ref={reg(`floor-${i}`)} className="lbl">
          <div className="floor-label">{t}</div>
        </div>
      ))}
      {landmarks.map((l, i) => (
        <div key={`pin-${i}`} ref={reg(`pin-${i}`)} className="lbl">
          <div className="pin-label">
            <b>{l.name}</b>
            <span>{l.time}</span>
          </div>
        </div>
      ))}
      <div ref={reg('pin-home')} className="lbl">
        <div className="pin-label pin-home">
          <b>Morya Complex</b>
          <span>You are here</span>
        </div>
      </div>
      {flatRooms.map((r) => (
        <div key={r.key} ref={reg(`room-${r.key}`)} className="lbl" data-click="1">
          <button
            className={`hotspot ${room === r.key ? 'active' : ''}`}
            onClick={() => onRoom(r.key)}
            tabIndex={-1}
          >
            <span className="hotspot-dot" />
            <span className="hotspot-card">
              <b>{r.name}</b>
              <em>{r.size}</em>
            </span>
          </button>
        </div>
      ))}
    </div>
  );
}
