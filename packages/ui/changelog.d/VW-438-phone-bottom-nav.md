---
section: Changed
---

`AppShell` (and so `WorkoutShell`) moves its built-in nav from the left rail to a bottom bar
below the `sm` breakpoint (600px), so a phone's content takes the full width. The wall and
every width from 600 up are unchanged, and a replaced `nav` slot stays a rail. `SideNav` and
`NavItem` take `placement: 'rail' | 'bar'` (VW-438).
