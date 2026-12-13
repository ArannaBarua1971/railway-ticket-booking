# components/layout — application chrome

Role shells and navigation: header, sidebar/nav, role switcher, page container.
One layout component set per route group ((public), (passenger), (operator),
(admin)) is imported from `src/app/<group>/layout.tsx`. Keep session/role
checks in the server layout; components here only render what they are given.
