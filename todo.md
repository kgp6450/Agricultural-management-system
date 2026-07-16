# TODO - Theme System Extension

- [ ] Inspect current CSS variable usage in `styles.css` to convert hardcoded colors to theme variables.
- [ ] Add a complete CSS theme system using variables in `styles.css` (Dark, Light, Nature, Ocean, Sunset, Lavender, Midnight, Earth).
- [ ] Ensure all UI pieces map to theme variables: background, cards, header, buttons, forms, tables, borders, inputs/selects, badges, stats, alerts, notes, task cards, inventory cards, animals section, hover effects, shadows, links/icons.
- [ ] Add a responsive theme selector UI to `index.html` in the header top-right next to Export/Import.
- [ ] Implement theme manager in `app.js` that:
  - [ ] Loads saved theme from LocalStorage
  - [ ] Applies theme via `data-theme` on `<html>`
  - [ ] Saves selection on change
  - [ ] Adds smooth transitions
- [ ] Mentally test on 320/375/390/414/768/1024.
- [ ] Final attempt to run/validate app manually (open in browser) if tooling allows.

