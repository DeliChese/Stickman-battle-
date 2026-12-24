# Desktop UI

## Layout
Preserve the eclipse and sword identity, warm ivory headings, amber primary action and beveled silhouettes. Use existing display and body faces. Prefer a 4 px spacing unit, 8 px between related controls and 16 px between groups. Reuse a panel's existing metrics before introducing new ones.

Anchor vitality and reserves top left, encounter or training top center, utilities top right, warnings bottom left, skills bottom center and minimap right. Check both locales and long names at 1280×720. Keep the combat lane free.

## Component
Scope CSS to the owning component or data-hero. Use local custom properties for surface, ink, edge, accent and motion. Use the hero accent for identity and a stable neutral backing for text. Keep rarity, danger and interactivity distinct.

| State | Required signal |
|---|---|
| Default | Legible label and hit area |
| Hover | Edge or surface emphasis |
| Focus-visible | Persistent keyboard outline |
| Pressed | Immediate depth change |
| Selected | Marker plus contrast |
| Locked or disabled | Reason, label or countdown, no ready pulse |
| Ready | Stable border and redundant label or icon |

## Motion
Use short opacity or transform transitions. Avoid layout changes on hover. Respect prefers-reduced-motion. Pause decorative loops offscreen. Use HUD snapshot values for resources and cooldowns. Denrai's six-round magazine is independent of twelve High Noon shots. Keep vi/en strings in the existing localization pipeline.
