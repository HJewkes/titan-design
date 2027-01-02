---
section: Added
---

Icons and `LineChart` now draw in a React Native app as well as on the web. They use one shared SVG layer: the same DOM elements as before on web, and `react-native-svg` on native, so a native app must install that peer. On native, `LineChart` takes touches and screen-reader steps and shows its finished state without the entrance. Web output is unchanged (VW-1302).
