import type { PassengerAccount, StaffAccount } from "./types"

export const passengerAccounts: PassengerAccount[] = [
  { userId: "u_01HZX8K4M2", name: "Rafiul Haque", email: "rafiul@example.com", phone: "+8801712345678", status: "active", createdAt: "2026-08-14", bookingCount: 6 },
  { userId: "u_01HZX9P7QW", name: "Tanjila Rahman", email: "tanjila.r@example.com", phone: "+8801898765432", status: "active", createdAt: "2026-09-02", bookingCount: 3 },
  { userId: "u_01HZXB2N5D", name: "Imran Chowdhury", email: "imran.c@example.com", phone: "+8801555123456", status: "active", createdAt: "2026-09-21", bookingCount: 2 },
  { userId: "u_01HZXC6V8J", name: "Sabbir Ahmed", email: "sabbir.a@example.com", phone: "+8801311987654", status: "active", createdAt: "2026-10-05", bookingCount: 4 },
  { userId: "u_01HZXD9L3F", name: "Farhana Islam", email: "farhana.i@example.com", phone: "+8801677001122", status: "active", createdAt: "2026-10-19", bookingCount: 1 },
  { userId: "u_01HZXE4T7R", name: "Kamrul Hasan", email: "kamrul.h@example.com", phone: "+8801911223344", status: "deactivated", createdAt: "2026-11-01", bookingCount: 2 },
  { userId: "u_01HZXF8M2C", name: "Shirin Akter", email: "shirin.a@example.com", phone: "+8801455667788", status: "active", createdAt: "2026-11-17", bookingCount: 1 },
  { userId: "u_01HZXG3Q6B", name: "Nusrat Haque", email: "nusrat.h@example.com", phone: "+8801722334455", status: "active", createdAt: "2026-12-03", bookingCount: 1 },
]

export const staffAccounts: StaffAccount[] = [
  { userId: "s_01HYA9K2M4", name: "Ashraf Uddin", email: "ashraf@railway.example", phone: "+8801700111222", role: "admin", status: "active", createdAt: "2026-07-01" },
  { userId: "s_01HYAB7N9P", name: "Mizanur Rahman", email: "mizan.r@railway.example", phone: "+8801700333444", role: "admin", status: "active", createdAt: "2026-07-01" },
  { userId: "s_01HYAC5V3T", name: "Jahangir Alam", email: "jahangir.a@railway.example", phone: "+8801700555666", role: "operator", status: "active", createdAt: "2026-07-12", scope: "Dhaka–Chattogram corridor" },
  { userId: "s_01HYAD2R8W", name: "Selina Begum", email: "selina.b@railway.example", phone: "+8801700777888", role: "operator", status: "active", createdAt: "2026-08-09", scope: "Dhaka–Khulna corridor" },
  { userId: "s_01HYAE9J5X", name: "Rokon Mahmud", email: "rokon.m@railway.example", phone: "+8801700999000", role: "operator", status: "deactivated", createdAt: "2026-09-15", scope: "Northern region" },
]
