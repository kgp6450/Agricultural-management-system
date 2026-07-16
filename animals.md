Goal: Add an Animals section.

Chosen design: (2) Animal records per animal.
Fields planned:
- Animal: {id, species, breed, tag/ID, ageOrWeight, plotId, healthStatus, notes}
- Animals table with edit/delete
- Select plot dropdown (reuses existing plots)

Next steps:
1) Update index.html to include Animals UI (form + table)
2) Update app.js: extend state.animals, CRUD handlers, rendering, selects
3) Update renderAll() and reset behavior

