---
section: Added
---

The phone bottom bar overflows to a More button when the nav holds more categories than fit at
60px each: the bar keeps that many less one, and More (`NavMore`) opens a full-width drawer of
the rest as further rows of the bar. With everything fitting there is no More, and More never
holds a single item. `SideNavItem.pinned` keeps an item in the bar whatever its position, and
`workoutNavItems` pins Live. `Drawer` takes `bottomInset` and `onShow` and honours reduced
motion; `NavItem` takes `isExpanded` and `pressableRef`, and a bar label ends in an ellipsis
on one line. Adds `EllipsisIcon` (VW-1077).
