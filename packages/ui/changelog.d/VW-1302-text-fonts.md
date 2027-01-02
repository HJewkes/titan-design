---
section: Fixed
---

Every component's text names a titan font, so a React Native app no longer draws some of it in the system font: among others `Button`, `Badge`, `Alert`, `Toast`, `ListItem`, `Table`, `Select` and the bar charts' labels. The titles of `Drawer`, `EmptyState` and `FormSection` are in the heading font, as `ModalTitle` and `CardTitle` are, and `Input` and `Autocomplete` show what is typed in the body font; those also change on the web (VW-1302).
