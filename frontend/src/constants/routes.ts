/**
 * Route constants for navigation and redirects. Route groups
 * ((public)/(passenger)/(operator)/(admin)) do not appear in URLs — these are
 * the actual paths served by the App Router.
 */
export const ROUTES = {
  home: '/',
  search: '/search',
  login: '/login',
  register: '/register',
  passengerBookings: '/bookings',
  passengerNotifications: '/notifications',
  operatorDashboard: '/operator',
  adminDashboard: '/admin',
} as const;
