---
section: Changed
---

Overlays now use the named z-index scale (TD-266): Popover, Menu, SelectPopover and ToolbarButton backdrops sit on `z-overlay` (1300), their panels and the Autocomplete panel on `z-popover` (1500), inline tooltips on `z-tooltip` (1800), and the `Page` sticky header on `z-docked` (10, same value). On web, toasts (z-index 11699) and portalled tooltips (11799) now paint above an open `Modal` or `Drawer`, which react-native-web mounts at 9999.
