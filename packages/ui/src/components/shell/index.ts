// Shell chrome — the GENERIC persistent app frame (nav / top bar / brand).
// App-specific chrome composes this family; it never leaks back into it.
// (Icons live in the shared `components/icons` primitive.)
export * from './brands'
export * from './BrandLockup'
// S1 · Top bar family.
export * from './TopBar'
// S2 · Side nav family.
export * from './NavItem'
export * from './SideNav'
export * from './NavMore'
// S3 · App shell — composes the nav + top-bar chrome over a content slot.
export * from './AppShell'
