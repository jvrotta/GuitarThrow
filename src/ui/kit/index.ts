/**
 * kit — the only building blocks screens are made of, so every screen has the same gutter, header, buttons,
 * selected state and touch size (44 px). Styles: kit.css (tokens in ../styles.css).
 * Screen.tsx: page with header (back, title, actions); `wide` = up to 1120 px, else a 640 px column; `fill` = one viewport.
 * parts.tsx: Button, IconButton, Segmented (pick one), Pill (toggle), Tag (label), Card, Row (setting line), Group, Stars.
 * layers.tsx: Overlay (covers its positioned parent), Sheet (panel from the edge). glyphs.tsx: icons.
 */
export { Screen } from './Screen';
export { Button, Card, Group, IconButton, Pill, Row, Segmented, Stars, Tag } from './parts';
export { Overlay, Sheet } from './layers';
export * from './glyphs';
