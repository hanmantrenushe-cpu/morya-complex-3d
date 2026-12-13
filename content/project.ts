// ALL DATA BELOW IS DUMMY / PLACEHOLDER — replace with real project details.

export const project = {
  name: 'Morya Complex',
  city: 'Karad',
  taglineEn: 'Your home, where every morning begins with Morya',
  taglineMr: 'मोरया कॉम्प्लेक्स — कराडमधील तुमचं हक्काचं घर',
  builder: 'Morya Developers (dummy)',
  rera: 'P5XXXXXXXXXX (dummy)',
  phone: '+91 90000 00000',
  whatsapp: '919000000000',
  email: 'sales@moryacomplex.example',
  address: 'Survey No. 000, Near Krishna Bridge, Karad, Dist. Satara, Maharashtra 415110 (dummy)',
  possession: 'December 2027 (dummy)',
  floors: 6, // Ground + 5
};

export type FlatStatus = 'available' | 'booked' | 'hold';

export type Unit = {
  id: string;
  floor: number; // 0 = ground
  index: number; // 0..3 position on floor
  type: '2 BHK' | 'Office';
  carpet: number; // sq ft
  facing: 'East' | 'West' | 'North' | 'South';
  status: FlatStatus;
  price: string;
};

const facings: Unit['facing'][] = ['East', 'East', 'West', 'West'];

// deterministic pseudo-random so the dummy statuses don't change between reloads
function statusFor(floor: number, i: number): FlatStatus {
  const n = (floor * 7 + i * 3) % 10;
  if (n < 5) return 'available';
  if (n < 8) return 'booked';
  return 'hold';
}

export const units: Unit[] = [];

// Ground floor: 4 office spaces
for (let i = 0; i < 4; i++) {
  units.push({
    id: `G-0${i + 1}`,
    floor: 0,
    index: i,
    type: 'Office',
    carpet: [420, 380, 380, 450][i],
    facing: facings[i],
    status: statusFor(0, i),
    price: `₹${[38, 34, 34, 41][i]} Lakh*`,
  });
}

// Floors 1–5: 4 × 2 BHK flats each
for (let f = 1; f <= 5; f++) {
  for (let i = 0; i < 4; i++) {
    units.push({
      id: `${f}0${i + 1}`,
      floor: f,
      index: i,
      type: '2 BHK',
      carpet: i % 3 === 0 ? 745 : 712,
      facing: facings[i],
      status: statusFor(f, i),
      price: `₹${(42 + f * 0.8 + (i % 3 === 0 ? 2 : 0)).toFixed(1)} Lakh*`,
    });
  }
}

export const landmarks = [
  { name: 'Karad Bus Stand', time: '5 min' },
  { name: 'Krishna Hospital', time: '8 min' },
  { name: 'Govt. College of Engineering', time: '10 min' },
  { name: 'Pritisangam (Krishna–Koyna)', time: '7 min' },
  { name: 'Karad Railway Station', time: '12 min' },
  { name: 'Pune–Bangalore Highway (NH-48)', time: '4 min' },
];

export const amenities = [
  { icon: '🛗', title: 'Lift with backup', text: '8-passenger lift with ARD and generator backup' },
  { icon: '🚗', title: 'Covered parking', text: 'Stilt + open parking for every flat' },
  { icon: '📹', title: 'CCTV & intercom', text: '24×7 CCTV in common areas, video door phone' },
  { icon: '☀️', title: 'Solar water', text: 'Solar water heater for every flat' },
  { icon: '🌿', title: 'Terrace garden', text: 'Landscaped terrace with sit-out & kids corner' },
  { icon: '💧', title: '24×7 water', text: 'Underground + overhead tanks, borewell' },
  { icon: '⚡', title: 'Power backup', text: 'Backup for lift, pumps and common lights' },
  { icon: '🧘', title: 'Yoga deck', text: 'Open-air yoga & meditation deck on terrace' },
];

export const specs = [
  { title: 'Structure', text: 'Earthquake-resistant RCC frame, 6" AAC block walls' },
  { title: 'Flooring', text: '2×4 ft vitrified tiles in all rooms, anti-skid in toilets & balcony' },
  { title: 'Kitchen', text: 'Granite platform, SS sink, dado tiles up to 2 ft' },
  { title: 'Doors & windows', text: 'Decorative main door, 3-track aluminium sliding windows with mosquito mesh' },
  { title: 'Electrical', text: 'Concealed copper wiring, modular switches, AC point in master bedroom' },
  { title: 'Plumbing', text: 'Concealed CPVC plumbing, branded CP & sanitary fittings' },
];

export const progress = [
  { date: 'Jan 2026', title: 'Bhoomi pujan & excavation', done: true },
  { date: 'Apr 2026', title: 'Foundation & plinth', done: true },
  { date: 'Sep 2026', title: 'Slabs up to 3rd floor', done: true },
  { date: 'Mar 2027', title: 'All slabs & brickwork', done: false },
  { date: 'Sep 2027', title: 'Finishing & fittings', done: false },
  { date: 'Dec 2027', title: 'Possession', done: false },
];

export type RoomKey = 'living' | 'kitchen' | 'master' | 'bed2' | 'bath' | 'balcony';

export const flatRooms: { key: RoomKey; name: string; size: string; note: string; features: string[] }[] = [
  {
    key: 'living',
    name: 'Living room',
    size: "11'0\" × 15'6\"",
    note: 'Large window, east facing, TV wall',
    features: ['L-shaped sofa space', 'TV wall with back panel', 'Wooden-finish vitrified flooring', 'Opens to balcony'],
  },
  {
    key: 'kitchen',
    name: 'Kitchen + dining',
    size: "8'0\" × 10'0\"",
    note: 'Granite platform, utility area',
    features: ['L-shaped granite platform', 'SS sink, chimney & hob point', 'Full-height dado tiles', '4-seater dining space'],
  },
  {
    key: 'master',
    name: 'Master bedroom',
    size: "11'0\" × 12'0\"",
    note: 'Attached toilet, AC point',
    features: ['Space for king-size bed', 'Sliding wardrobe wall', 'AC point', 'Attached bathroom'],
  },
  {
    key: 'bed2',
    name: 'Bedroom 2',
    size: "10'0\" × 11'0\"",
    note: 'Ideal for kids or guests',
    features: ['Space for queen bed', 'Study desk corner', 'Large window', 'Wardrobe niche'],
  },
  {
    key: 'bath',
    name: 'Bathroom',
    size: "5'0\" × 8'0\"",
    note: 'Attached to master bedroom',
    features: ['Glass shower partition', 'Wall-hung WC', 'Vanity with mirror', 'Anti-skid floor tiles'],
  },
  {
    key: 'balcony',
    name: 'Balcony',
    size: "4'0\" × 11'0\"",
    note: 'Sit-out with city view',
    features: ['Glass railing', 'Anti-skid tiles', 'Space for plants & seating'],
  },
];
