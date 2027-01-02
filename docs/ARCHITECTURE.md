# Titan Design System Architecture

This document describes the technical architecture, design decisions, and patterns used in the Titan Design System.

## Overview

Titan Design is a cross-platform React design system that uses:

- **React Native primitives** - Components that work on web (via react-native-web) and native platforms
- **NativeWind v4** - Tailwind CSS for React Native with build-time compilation
- **Storybook 10** - Component documentation and visual testing

## Monorepo Structure

```
titan-design/
├── packages/
│   └── ui/                       # @titan-design/react-ui - Core component library
│       ├── src/
│       │   ├── components/
│       │   │   ├── ui/           # Domain-free components
│       │   │   └── custom/       # Domain families
│       │   ├── theme/
│       │   │   ├── tokens/       # Design tokens (primitives + semantic)
│       │   │   ├── global.css    # CSS custom properties + Tailwind
│       │   │   └── config.ts     # Theme CSS-var maps and config
│       │   ├── utils/
│       │   │   └── cn.ts         # Class name utility
│       │   └── types/
│       │       └── nativewind.d.ts  # Type augmentation
│       ├── .storybook/           # Storybook configuration
│       ├── tailwind.config.js    # Tailwind + NativeWind config
│       └── postcss.config.js     # PostCSS for Tailwind processing
├── docs/                         # Documentation
├── pnpm-workspace.yaml           # Workspace definition
└── turbo.json                    # Build orchestration
```

## Cross-Platform Architecture

### Why React Native Primitives?

React Native primitives (`View`, `Text`, `Pressable`) provide a unified API that compiles to:

- **Web**: Standard HTML elements via `react-native-web`
- **iOS/Android**: Native platform components

This "write once, run everywhere" approach eliminates platform-specific code for 95% of UI work.

### NativeWind v4 Architecture

NativeWind v4 uses a fundamentally different approach from v2:

1. **JSX Import Source Transform**: Instead of a babel plugin that converts `className` to `style`, v4 uses a custom JSX transform (`jsxImportSource: 'nativewind'`)

2. **Build-time CSS Compilation**: Tailwind classes are compiled at build time, not runtime

3. **CSS Custom Properties**: Theme values are CSS variables that work on both platforms

4. **Runtime Style Interop**: The `react-native-css-interop` library handles className-to-style conversion at runtime

### Component Patterns

#### Compound Components

Complex components use the compound component pattern for flexibility:

```tsx
// Compound pattern - explicit structure
<Button variant="solid" color="primary">
  <ButtonIcon as={PlusIcon} />
  <ButtonText>Add Item</ButtonText>
</Button>

// Text always goes in ButtonText; a bare string child breaks on native
<Button>
  <ButtonText>Save</ButtonText>
</Button>
```

#### Props Conventions

| Prop         | Type                                                                      | Purpose                       |
| ------------ | ------------------------------------------------------------------------- | ----------------------------- |
| `variant`    | `'solid' \| 'outline' \| 'ghost' \| 'link'`                               | Visual style                  |
| `size`       | `'sm' \| 'md' \| 'lg'`                                                    | Size variant                  |
| `color`      | `'primary' \| 'secondary' \| 'success' \| 'error' \| 'warning' \| 'info'` | Color scheme                  |
| `isDisabled` | `boolean`                                                                 | Disabled state                |
| `isLoading`  | `boolean`                                                                 | Loading state                 |
| `onPress`    | `() => void`                                                              | Press handler (RN convention) |

#### Placement: Which Directory a Component Belongs In

A tier is decided by what the component knows, not by how much it composes. Paths are under `packages/ui/src/`.

| Directory                      | Holds                                                                                                                                             |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `components/ui/<name>/`        | Domain-free components of any size. Any product could render one without knowing another product's vocabulary.                                    |
| `components/ui/charts/<name>/` | Domain-free charts. `d3-*` imports are legal only here (`titan/no-raw-composition`). Shared scales, geometry and motion live in `ui/charts/kit/`. |
| `components/custom/<Family>/`  | A domain family (`Workout`, `Fatigue`, `ActiveWork`). A prop, type or label names a domain concept.                                               |
| `components/shell/`            | The domain-free application frame. `shell/<app>/` is one app's chrome and composes it.                                                            |
| `lab/`                         | Unpublished exploration. Excluded from the published package.                                                                                     |
| `hooks/`, `utils/`             | Hooks and pure functions with no JSX. They never import `components/`.                                                                            |

To decide a new component's home, take the first match, top to bottom:

| Question                                                                                       | Home                                                                                                                                                   |
| ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Is it an exploration that must not publish?                                                    | `lab/<family>/`                                                                                                                                        |
| Does any prop, type or label name a domain concept (set, rep, mesocycle, initiative, fatigue)? | `components/custom/<Family>/` of that domain                                                                                                           |
| Does it know the app's own chrome (its routes, its brand, its page regions)?                   | `components/shell/`, or `shell/<app>/` if it names an app. A generic sidebar, rail, or band that takes its content as props (e.g. `Sidebar`) is `ui/`. |
| Does it paint data marks from a scale?                                                         | `components/ui/charts/<name>/`                                                                                                                         |
| Is it a hook or pure function with no JSX?                                                     | `hooks/` or `utils/`                                                                                                                                   |
| Otherwise                                                                                      | `components/ui/<name>/`                                                                                                                                |

If the component you want to compose sits in a higher tier, run the table on that component. If it lands lower, move it first.

##### Tier import order

The order is theme, icons, ui, custom, shell, pages. A lower tier never imports a higher one; the `titan/no-upward-tier-import` rule (`eslint-rules/no-upward-tier-import.js`) errors on it. The rule classifies by path only: `theme/` and `components/{icons,ui,custom,shell,pages}/`. It does not yet cover `hooks/` or `utils/`, so their "never import `components/`" rule is not machine-checked, and `lab/` is exempt in both directions. Existing offenders are ratcheted in `eslint-rules/tier-import-baseline.json`, which only shrinks.

`ui/` components may compose `ui/` siblings. If the component you need sits in a higher tier and is domain-free, move it down first; do not copy it and do not replace it with a slot. Generic directories still in `components/custom/` are listed in `src/arch/custom-families.baseline.json`, which only shrinks (`src/arch/custom-families.test.ts`).

##### Slots and controlled state

- Import what is fixed anatomy (Typography, Skeleton, Tooltip, Surface).
- Take a named `ReactNode` slot for consumer vocabulary (wording, headers, actions).
- Give every state slot (`emptyState`, ...) a default built from `ui/`.
- Controlled state is named `x`, `defaultX`, `onXChange`.

Add the export to the family barrel (`components/ui/index.ts` or `components/custom/index.ts`) and, for `ui/`, a row in `components/ui/README.md`; without the row the component stays `status:candidate`.

## Design Token Architecture

### Two-Tier Token System

Following Design Tokens Community Group (DTCG) and Material Design 3 conventions:

#### 1. Primitive Tokens (Raw Values)

Raw ramps with no semantic meaning. Chromatic ramps live in `primitiveRamps` and the warm greys in `greyRamp`:

```typescript
// packages/ui/src/theme/tokens/primitives.ts
export const greyRamp = {
  50: '#F9F6F3', //  L*97.0  W6
  100: '#EDEAE7', // L*92.8  W6
  ...
export const primitiveRamps = {
  red: {
    50: '#FFF4F4',
    100: '#FFE3E5',
    ...
```

#### 2. Semantic Tokens (Meaningful Roles)

Semantic tokens are a flat map of `{category}-{name}` keys per mode (`semanticColorsDark`, `semanticColorsLight`), each pointing at a primitive step or a literal:

```typescript
// packages/ui/src/theme/tokens/semantic.ts
export const semanticColorsDark = {
  // Brand colors stay the same in dark mode
  'brand-primary': ramp.orange[400],
  'brand-primary-light': ramp.orange[300],
  ...
```

See `packages/ui/TOKENS.md` for the full token reference.

### Token Naming Conventions

| Category    | Pattern               | Example                                  |
| ----------- | --------------------- | ---------------------------------------- |
| Brand       | `brand-{role}`        | `brand-primary`, `brand-secondary`       |
| Status      | `status-{type}`       | `status-success`, `status-error`         |
| Text        | `text-{role}`         | `text-primary`, `text-secondary`         |
| Surface     | `surface-{level}`     | `surface-base`, `surface-elevated`       |
| Background  | `background-{role}`   | `background-base`, `background-default`  |
| Border      | `border-{strength}`   | `border-default`, `border-subtle`        |
| Interactive | `interactive-{state}` | `interactive-hover`, `interactive-focus` |

### CSS Custom Properties

Tokens are exposed as CSS custom properties for runtime theming:

```css
/* packages/ui/src/theme/global.css */
  :root {
    --color-brand-primary: #FF7900;
    --color-brand-primary-light: #FFA063;
    ...
    --color-text-primary: #F9F6F3;
    ...
    --color-surface-base: #252321;
    ...
  }
  ...
  .light,
  :root.light {
    --color-brand-primary: #FF7900;
    ...
    --color-text-primary: #121828;
    ...
    --color-surface-base: #FFFFFF;
```

## Storybook Architecture

### Why Storybook 10 + react-native-web-vite?

The `@storybook/react-native-web-vite` framework was chosen because:

1. **Native NativeWind Support**: Built-in support for `jsxImportSource: 'nativewind'`
2. **Vite Performance**: Fast HMR and build times
3. **React Native Web Integration**: Automatic aliasing and babel configuration
4. **Feature Rich**: Full Storybook 10 features (docs, interactions, a11y)

### Configuration Requirements

```typescript
// .storybook/main.ts
import type { StorybookConfig } from "@storybook/react-native-web-vite";

const config: StorybookConfig = {
  stories: ["../src/**/*.stories.@(ts|tsx)"],
  addons: ["@storybook/addon-a11y", "@storybook/addon-docs"],
  framework: {
    name: "@storybook/react-native-web-vite",
    options: {
      pluginReactOptions: {
        jsxImportSource: "nativewind", // Critical for NativeWind v4
      },
    },
  },
};
```

### Preview Configuration

```tsx
// .storybook/preview.tsx
import "../src/theme/global.css"; // Must import global CSS

const preview: Preview = {
  parameters: {
    backgrounds: {
      default: "dark",
      values: [
        { name: "dark", value: "#111827" },
        { name: "light", value: "#FFFFFF" },
      ],
    },
  },
};
```

## Testing Strategy

### Unit Tests (Vitest)

- Component rendering and props
- Accessibility compliance (`jest-axe`)
- Utility functions

### Visual Tests (Storybook)

- Component variations and states
- Dark/light mode rendering
- Responsive behavior

### Cross-Platform Verification

1. **Web (Storybook)**: Primary development environment
2. **iOS Simulator**: Native rendering verification
3. **Android Emulator**: Native rendering verification

## Build Pipeline

### Development

```bash
pnpm storybook     # Start Storybook dev server
pnpm dev           # Start monorepo dev mode
```

### Production Build

```bash
pnpm build         # tsup bundles ESM + CJS + DTS
```

### Output Structure

```
packages/ui/dist/
├── index.{js,mjs,d.ts,d.mts}              # root entry
├── bodymap, pages, workout, motion,
│   diagram, visual-router                 # one entry each, same four files
├── theme/
│   ├── index, tokens, tokens-css          # same four files each
└── tokens.css                             # generated by the build
```

Every entry is built self-contained (`splitting: false`). The `exports` map in `packages/ui/package.json` is the source of truth; [packages/ui/README.md](../packages/ui/README.md#subpaths) lists each entry.

## Dependencies

### Peer Dependencies (Consumer Must Provide)

- `react` ^18.0.0 || ^19.0.0
- `react-dom` ^18.0.0 || ^19.0.0 (web)
- `react-native` >=0.72.0 (native; optional peer)
- `react-native-web` >=0.19.0 (web; optional peer)
- `nativewind` ^4.2.1 (optional peer)
- `react-native-body-highlighter` >=3.0.0 and `react-native-svg` >=15.0.0 (optional peers: on web only the `bodymap` subpath needs them; a native app needs `react-native-svg` for icons and charts)

Icons are the package's own (`src/components/icons`), so no icon library is a peer dependency.

### Core Dependencies (Bundled)

- `clsx` ^2.1.0
- `tailwind-merge` ^2.6.0
- `d3-force`, `d3-scale`, `d3-shape` (charts only)
- `@titan-design/chat-protocol` 0.1.0

## Migration from MUI

This design system was created to provide a cross-platform alternative to MUI. Key differences:

| MUI Concept     | Titan Equivalent                                 |
| --------------- | ------------------------------------------------ |
| `<Box>`         | `<View>`                                         |
| `<Typography>`  | `<Typography>` (custom) or `<Text>`              |
| `<Button>`      | `<Button>` + `<ButtonText>`                      |
| `<Paper>`       | `<Card variant="elevated">`                      |
| `sx` prop       | `className` with Tailwind                        |
| `theme.palette` | CSS custom properties                            |
| `useTheme` hook | `.light` class on `<html>` (dark is the default) |

## Future Considerations

1. **Animation Library**: Consider adding `react-native-reanimated` for complex animations
2. **Form Library**: Integration with `react-hook-form`
3. **Data Fetching**: Patterns for `@tanstack/react-query` integration
4. **Additional Components**: DatePicker, Select, Popover, Toast
