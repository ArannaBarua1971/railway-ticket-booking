import type { ScheduleResult, Station, Train } from "./types"

export const stations: Station[] = [
  { code: "DAC", name: "Dhaka", city: "Dhaka" },
  { code: "CTG", name: "Chattogram", city: "Chattogram" },
  { code: "SYL", name: "Sylhet", city: "Sylhet" },
  { code: "RJS", name: "Rajshahi", city: "Rajshahi" },
  { code: "KHL", name: "Khulna", city: "Khulna" },
  { code: "CUM", name: "Cumilla", city: "Cumilla" },
  { code: "BOG", name: "Bogura", city: "Bogura" },
  { code: "JSR", name: "Jashore", city: "Jashore" },
  { code: "CLH", name: "Chilahati", city: "Nilphamari" },
  { code: "PAR", name: "Parbatipur", city: "Dinajpur" },
  { code: "PCB", name: "Panchagarh", city: "Panchagarh" },
  { code: "COX", name: "Cox's Bazar", city: "Cox's Bazar" },
]

const dac = stations[0]
const ctg = stations[1]
const syl = stations[2]
const rjs = stations[3]
const khl = stations[4]
const cum = stations[5]

export const trains: Train[] = [
  { number: "701", name: "Sonar Bangla Express", status: "active", operator: "Bangladesh Railway" },
  { number: "702", name: "Subarna Express", status: "active", operator: "Bangladesh Railway" },
  { number: "703", name: "Parabat Express", status: "active", operator: "Bangladesh Railway" },
  { number: "704", name: "Parabat Express", status: "active", operator: "Bangladesh Railway" },
  { number: "705", name: "Ekota Express", status: "active", operator: "Bangladesh Railway" },
  { number: "706", name: "Drutojan Express", status: "active", operator: "Bangladesh Railway" },
  { number: "739", name: "Padma Express", status: "active", operator: "Bangladesh Railway" },
  { number: "740", name: "Padma Express", status: "active", operator: "Bangladesh Railway" },
  { number: "753", name: "Sundarban Express", status: "active", operator: "Bangladesh Railway" },
  { number: "754", name: "Sundarban Express", status: "active", operator: "Bangladesh Railway" },
  { number: "759", name: "Parjatak Express", status: "active", operator: "Bangladesh Railway" },
  { number: "760", name: "Parjatak Express", status: "inactive", operator: "Bangladesh Railway" },
  { number: "769", name: "Nilsagar Express", status: "active", operator: "Bangladesh Railway" },
  { number: "770", name: "Nilsagar Express", status: "active", operator: "Bangladesh Railway" },
  { number: "771", name: "Chitra Express", status: "active", operator: "Bangladesh Railway" },
  { number: "772", name: "Chitra Express", status: "active", operator: "Bangladesh Railway" },
  { number: "787", name: "Banalata Express", status: "active", operator: "Bangladesh Railway" },
  { number: "788", name: "Banalata Express", status: "active", operator: "Bangladesh Railway" },
  { number: "789", name: "Muktijoddha Express", status: "active", operator: "Bangladesh Railway" },
  { number: "790", name: "Muktijoddha Express", status: "active", operator: "Bangladesh Railway" },
]

/** Dhaka → Chattogram, 20 Dec 2026 — the default search result set */
export const searchResults: ScheduleResult[] = [
  {
    scheduleId: "sch-701-dac-ctg",
    trainNumber: "701",
    trainName: "Sonar Bangla Express",
    origin: dac,
    destination: ctg,
    date: "2026-12-20",
    departureTime: "16:30",
    arrivalTime: "22:50",
    durationMinutes: 380,
    classes: [
      { code: "ac_b", name: "AC Berth", fare: 1490, capacity: 40, remaining: 12 },
      { code: "sleeper", name: "Sleeper", fare: 620, capacity: 64, remaining: 3 },
      { code: "shovon", name: "Shovon Chair", fare: 355, capacity: 80, remaining: 0 },
    ],
  },
  {
    scheduleId: "sch-702-ctg-dac",
    trainNumber: "702",
    trainName: "Subarna Express",
    origin: dac,
    destination: ctg,
    date: "2026-12-20",
    departureTime: "07:00",
    arrivalTime: "13:15",
    durationMinutes: 375,
    classes: [
      { code: "ac_b", name: "AC Berth", fare: 1490, capacity: 40, remaining: 25 },
      { code: "sleeper", name: "Sleeper", fare: 620, capacity: 64, remaining: 41 },
      { code: "shovon", name: "Shovon Chair", fare: 355, capacity: 80, remaining: 58 },
    ],
  },
  {
    scheduleId: "sch-787-dac-rjs",
    trainNumber: "787",
    trainName: "Banalata Express",
    origin: dac,
    destination: cum,
    date: "2026-12-20",
    departureTime: "11:40",
    arrivalTime: "14:05",
    durationMinutes: 145,
    classes: [
      { code: "ac_s", name: "AC Seat", fare: 645, capacity: 48, remaining: 19 },
      { code: "snigdha", name: "Snigdha", fare: 375, capacity: 60, remaining: 34 },
      { code: "shovon", name: "Shovon Chair", fare: 195, capacity: 100, remaining: 72 },
    ],
  },
  {
    scheduleId: "sch-771-dac-khl",
    trainNumber: "771",
    trainName: "Chitra Express",
    origin: dac,
    destination: khl,
    date: "2026-12-20",
    departureTime: "19:00",
    arrivalTime: "07:45",
    durationMinutes: 765,
    classes: [
      { code: "ac_b", name: "AC Berth", fare: 1275, capacity: 36, remaining: 8 },
      { code: "sleeper", name: "Sleeper", fare: 560, capacity: 64, remaining: 22 },
      { code: "shovon", name: "Shovon Chair", fare: 310, capacity: 90, remaining: 47 },
    ],
  },
  {
    scheduleId: "sch-703-dac-syl",
    trainNumber: "703",
    trainName: "Parabat Express",
    origin: dac,
    destination: syl,
    date: "2026-12-20",
    departureTime: "06:30",
    arrivalTime: "14:45",
    durationMinutes: 495,
    classes: [
      { code: "ac_s", name: "AC Seat", fare: 945, capacity: 40, remaining: 14 },
      { code: "snigdha", name: "Snigdha", fare: 545, capacity: 70, remaining: 3 },
      { code: "shovon", name: "Shovon Chair", fare: 275, capacity: 110, remaining: 66 },
    ],
  },
]

/** Popular routes shown on the home page departure board */
export const homeDepartures = [
  {
    trainNumber: "701",
    trainName: "Sonar Bangla Express",
    origin: dac,
    destination: ctg,
    departureTime: "16:30",
    arrivalTime: "22:50",
    fareFrom: 355,
    date: "2026-12-20",
    durationMinutes: 380,
    classes: searchResults[0].classes,
    scheduleId: "sch-701-dac-ctg",
  },
  {
    trainNumber: "702",
    trainName: "Subarna Express",
    origin: dac,
    destination: ctg,
    departureTime: "07:00",
    arrivalTime: "13:15",
    fareFrom: 355,
    date: "2026-12-20",
    durationMinutes: 375,
    classes: searchResults[1].classes,
    scheduleId: "sch-702-ctg-dac",
  },
  {
    trainNumber: "787",
    trainName: "Banalata Express",
    origin: dac,
    destination: cum,
    departureTime: "11:40",
    arrivalTime: "14:05",
    fareFrom: 195,
    date: "2026-12-20",
    durationMinutes: 145,
    classes: searchResults[2].classes,
    scheduleId: "sch-787-dac-rjs",
  },
  {
    trainNumber: "771",
    trainName: "Chitra Express",
    origin: dac,
    destination: khl,
    departureTime: "19:00",
    arrivalTime: "07:45",
    fareFrom: 310,
    date: "2026-12-20",
    durationMinutes: 765,
    classes: searchResults[3].classes,
    scheduleId: "sch-771-dac-khl",
  },
]

export const popularRoutes = [
  { origin: dac, destination: ctg, fareFrom: 355 },
  { origin: dac, destination: syl, fareFrom: 275 },
  { origin: dac, destination: rjs, fareFrom: 195 },
  { origin: dac, destination: khl, fareFrom: 310 },
]
