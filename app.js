/* Agricultural Management System - HTML/CSS/JS only */
(() => {
  'use strict';

  // ---------- Utilities ----------
  const $ = (sel, root = document) => root.querySelector(sel);

  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const STORAGE_KEY = 'agriFlow.v1';

  const uid = () => Math.random().toString(16).slice(2) + Date.now().toString(16);

  const toISODate = (d) => {
    const dt = d instanceof Date ? d : new Date(d);
    if (Number.isNaN(dt.getTime())) return '';
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const day = String(dt.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  const safeText = (s) => (s == null ? '' : String(s));

  const parseDate = (iso) => {
    if (!iso) return null;
    const d = new Date(iso + 'T00:00:00');
    return Number.isNaN(d.getTime()) ? null : d;
  };

  const formatWhen = (task) => {
    const d = parseDate(task.date);
    if (!d) return task.date || '';

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const that = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const diffDays = Math.round((that - today) / (1000 * 60 * 60 * 24));

    const base = d.toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
    });

    if (task.status === 'Completed') return `Completed • ${base}`;
    if (diffDays === 0) return `Due today • ${base}`;
    if (diffDays === 1) return `Due tomorrow • ${base}`;
    if (diffDays > 1) return `Due in ${diffDays} days • ${base}`;
    if (diffDays === -1) return `Due yesterday • ${base}`;
    return diffDays < 0 ? `Overdue by ${Math.abs(diffDays)} days • ${base}` : base;
  };

  // ---------- State ----------
  const defaultState = () => ({
    version: 1,
    crops: [], // {id, name, variety, season, notes}
    plots: [], // {id, name, size, location, cropId, notes}
    tasks: [], // {id, title, type, plotId, cropId, date, time, notes, status}
    inventory: [], // {id, name, category, qty, unit, min, notes}
    notes: [], // {id, date, title, body}
    animals: [], // {id, tag, species, breed, ageWeight, plotId, healthStatus, notes}
  });

  const loadState = () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return defaultState();
      return { ...defaultState(), ...parsed, version: 1 };
    } catch {
      return defaultState();
    }
  };

  let state = loadState();

  const saveState = () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  };

  // ---------- DOM refs ----------
  const dueList = $('#dueList');
  const taskList = $('#taskList');
  const taskFilterPill = $('#taskFilterPill');

  const statCrops = $('#statCrops');
  const statPlots = $('#statPlots');
  const statTasks = $('#statTasks');
  const statItems = $('#statItems');

  const cropForm = $('#cropForm');
  const cropTableBody = $('#cropTableBody');
  const cropId = $('#cropId');
  const plotForm = $('#plotForm');
  const plotTableBody = $('#plotTableBody');
  const plotId = $('#plotId');

  const taskForm = $('#taskForm');
  const taskTableBody = $('#taskTableBody');
  const taskId = $('#taskId');

  const invForm = $('#invForm');
  const invTableBody = $('#invTableBody');
  const invId = $('#invId');
  const invAlert = $('#invAlert');

  // Animals
  const animalForm = $('#animalForm');
  const animalTableBody = $('#animalTableBody');
  const animalId = $('#animalId');
  const animalTag = $('#animalTag');
  const animalSpecies = $('#animalSpecies');
  const animalBreed = $('#animalBreed');
  const animalAgeWeight = $('#animalAgeWeight');
  const animalPlot = $('#animalPlot');
  const animalHealth = $('#animalHealth');
  const animalNotes = $('#animalNotes');
  const btnAnimalCancel = $('#btnAnimalCancel');

  // Notes
  const noteDate = $('#noteDate');
  const noteTitle = $('#noteTitle');
  const noteBody = $('#noteBody');
  const noteId = $('#noteId');
  const btnSaveNote = $('#btnSaveNote');
  const btnCancelNote = $('#btnCancelNote');
  const noteList = $('#noteList');

  // Export/import/reset
  const btnExport = $('#btnExport');
  const btnImport = $('#btnImport');
  const fileImport = $('#fileImport');
  const btnReset = $('#btnReset');

  // Task filter chips
  const chips = $$('.chip[data-filter]');

  // ---------- Lookup helpers ----------
  const cropById = (id) => state.crops.find((c) => c.id === id) || null;
  const plotById = (id) => state.plots.find((p) => p.id === id) || null;
  const animalById = (id) => state.animals.find((a) => a.id === id) || null;

  const cropName = (id) => {
    const c = cropById(id);
    return c ? c.name : '—';
  };

  const plotName = (id) => {
    const p = plotById(id);
    return p ? p.name : '—';
  };

  // ---------- Select refresh ----------
  const refreshSelects = () => {
    // plotCrop (plots form)
    const plotCropSel = $('#plotCrop');
    if (plotCropSel) {
      while (plotCropSel.firstChild) plotCropSel.removeChild(plotCropSel.firstChild);
      const none = document.createElement('option');
      none.value = '';
      none.textContent = 'None';
      plotCropSel.appendChild(none);
      state.crops.forEach((c) => {
        const opt = document.createElement('option');
        opt.value = c.id;
        opt.textContent = c.name;
        plotCropSel.appendChild(opt);
      });
    }

    // taskPlot (tasks form)
    const taskPlotSel = $('#taskPlot');
    if (taskPlotSel) {
      while (taskPlotSel.firstChild) taskPlotSel.removeChild(taskPlotSel.firstChild);
      const none = document.createElement('option');
      none.value = '';
      none.textContent = 'None';
      taskPlotSel.appendChild(none);
      state.plots.forEach((p) => {
        const opt = document.createElement('option');
        opt.value = p.id;
        opt.textContent = p.name;
        taskPlotSel.appendChild(opt);
      });
    }

    // taskCrop (tasks form)
    const taskCropSel = $('#taskCrop');
    if (taskCropSel) {
      while (taskCropSel.firstChild) taskCropSel.removeChild(taskCropSel.firstChild);
      const none = document.createElement('option');
      none.value = '';
      none.textContent = 'None';
      taskCropSel.appendChild(none);
      state.crops.forEach((c) => {
        const opt = document.createElement('option');
        opt.value = c.id;
        opt.textContent = c.name;
        taskCropSel.appendChild(opt);
      });
    }

    // animalPlot (animals form)
    if (animalPlot) {
      while (animalPlot.firstChild) animalPlot.removeChild(animalPlot.firstChild);
      const placeholder = document.createElement('option');
      placeholder.value = '';
      placeholder.textContent = 'Select...';
      animalPlot.appendChild(placeholder);
      state.plots.forEach((p) => {
        const opt = document.createElement('option');
        opt.value = p.id;
        opt.textContent = p.name;
        animalPlot.appendChild(opt);
      });
    }
  };

  // ---------- Overview ----------
  const renderStats = () => {
    statCrops.textContent = state.crops.length;
    statPlots.textContent = state.plots.length;
    statTasks.textContent = state.tasks.length;
    statItems.textContent = state.inventory.reduce((acc, it) => acc + (Number(it.qty) || 0), 0);
  };

  const dueSoon = () => {
    const today = new Date();
    const t0 = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const in7 = new Date(t0);
    in7.setDate(t0.getDate() + 7);

    const notCompleted = state.tasks.filter((t) => t.status !== 'Completed');
    return notCompleted
      .map((t) => ({ ...t, d: parseDate(t.date) }))
      .filter((t) => t.d && t.d >= t0 && t.d <= in7)
      .sort((a, b) => a.d - b.d)
      .slice(0, 6);
  };

  const renderDueSoon = () => {
    const items = dueSoon();
    dueList.innerHTML = '';

    if (!items.length) {
      const empty = document.createElement('div');
      empty.className = 'due-item';
      empty.textContent = 'No due tasks in the next 7 days.';
      dueList.appendChild(empty);
      return;
    }

    items.forEach((t) => {
      const el = document.createElement('div');
      el.className = 'due-item';
      el.innerHTML = `
        <div style="display:flex;justify-content:space-between;gap:10px;align-items:flex-start;">
          <div>
            <div style="font-weight:950;">${safeText(t.title)}</div>
            <div class="small muted" style="margin-top:4px;">${safeText(t.type)} • ${safeText(t.status)}</div>
          </div>
          <div class="small" style="color:rgba(234,241,255,.92);font-weight:850;white-space:nowrap;">${safeText(formatWhen(t))}</div>
        </div>
        <div class="task-meta" style="margin-top:10px;">
          <span>Plot: <b style="color:var(--text);">${safeText(plotName(t.plotId))}</b></span>
          <span>Crop: <b style="color:var(--text);">${safeText(cropName(t.cropId))}</b></span>
        </div>
      `;
      dueList.appendChild(el);
    });
  };

  // ---------- Upcoming tasks list ----------
  let currentTaskFilter = 'all';

  const renderTaskList = (filter) => {
    const today = new Date();
    const t0 = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const in7 = new Date(t0);
    in7.setDate(t0.getDate() + 7);

    let tasks = state.tasks.slice();

    if (filter === 'next7') {
      tasks = tasks.filter((t) => t.status !== 'Completed');
      tasks = tasks
        .map((t) => ({ ...t, d: parseDate(t.date) }))
        .filter((t) => t.d)
        .filter((t) => t.d >= t0 && t.d <= in7);
    } else if (filter === 'overdue') {
      tasks = tasks.filter((t) => t.status !== 'Completed');
      tasks = tasks
        .map((t) => ({ ...t, d: parseDate(t.date) }))
        .filter((t) => t.d)
        .filter((t) => t.d < t0);
    }

    if (filter === 'all') tasks = tasks.slice();

    tasks.sort((a, b) => (parseDate(a.date) || new Date(0)) - (parseDate(b.date) || new Date(0)));

    taskList.innerHTML = '';
    const list = tasks.slice(0, 8);

    if (!list.length) {
      const empty = document.createElement('div');
      empty.className = 'task-item';
      empty.innerHTML = `<div class="task-title">No tasks found.</div><div class="small muted" style="margin-top:6px;">Add a task below to see it here.</div>`;
      taskList.appendChild(empty);
      return;
    }

    list.forEach((t) => {
      const d = parseDate(t.date);
      const badgeClass = t.status === 'Completed' ? 'completed' : 'pending';
      const when = d ? formatWhen(t) : safeText(t.date);

      const el = document.createElement('div');
      el.className = 'task-item';
      el.innerHTML = `
        <div class="task-top">
          <div>
            <div class="task-title">${safeText(t.title)}</div>
            <div class="small muted" style="margin-top:4px;">${safeText(t.type)}</div>
          </div>
          <div class="badge ${badgeClass}">${safeText(t.status)}</div>
        </div>
        <div class="task-meta">
          <span><b>When:</b> ${safeText(when)}</span>
          <span><b>Plot:</b> ${safeText(plotName(t.plotId))}</span>
          <span><b>Crop:</b> ${safeText(cropName(t.cropId))}</span>
        </div>
        ${t.notes ? `<div class="small" style="color:var(--muted);margin-top:10px;">${safeText(t.notes)}</div>` : ''}
      `;
      taskList.appendChild(el);
    });
  };

  const setTaskFilter = (f) => {
    currentTaskFilter = f;
    const label = f === 'all' ? 'Filter: All' : f === 'next7' ? 'Filter: Next 7 days' : 'Filter: Overdue';
    taskFilterPill.textContent = label;
    $$('.chip[data-filter]').forEach((c) => c.classList.toggle('is-active', c.dataset.filter === f));
    renderTaskList(f);
  };

  chips.forEach((chip) => chip.addEventListener('click', () => setTaskFilter(chip.dataset.filter)));

  // ---------- Tables rendering ----------
  const renderCropsTable = () => {
    const tbody = cropTableBody;
    tbody.innerHTML = '';
    state.crops.forEach((c) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${safeText(c.name)}</td>
        <td>${safeText(c.variety)}</td>
        <td>${safeText(c.season)}</td>
        <td>${safeText(c.notes)}</td>
        <td>
          <div class="row-actions">
            <button class="icon-btn primary" data-action="edit-crop" data-id="${c.id}">Edit</button>
            <button class="icon-btn danger" data-action="del-crop" data-id="${c.id}">Delete</button>
          </div>
        </td>
      `;
      tbody.appendChild(tr);
    });
  };

  const renderPlotsTable = () => {
    const tbody = plotTableBody;
    tbody.innerHTML = '';
    state.plots.forEach((p) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${safeText(p.name)}</td>
        <td>${safeText(p.size)}</td>
        <td>${safeText(p.location)}</td>
        <td>${safeText(p.cropId ? cropName(p.cropId) : '—')}</td>
        <td>${safeText(p.notes)}</td>
        <td>
          <div class="row-actions">
            <button class="icon-btn primary" data-action="edit-plot" data-id="${p.id}">Edit</button>
            <button class="icon-btn danger" data-action="del-plot" data-id="${p.id}">Delete</button>
          </div>
        </td>
      `;
      tbody.appendChild(tr);
    });
  };

  const renderTasksTable = () => {
    const tbody = taskTableBody;
    tbody.innerHTML = '';
    state.tasks.forEach((t) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${safeText(t.title)}</td>
        <td>${safeText(t.type)}</td>
        <td>${safeText(formatWhen(t))}</td>
        <td>${safeText(plotName(t.plotId))}</td>
        <td>${safeText(cropName(t.cropId))}</td>
        <td>
          <span class="badge ${t.status === 'Completed' ? 'completed' : 'pending'}">${safeText(t.status)}</span>
        </td>
        <td>
          <div class="row-actions">
            <button class="icon-btn primary" data-action="edit-task" data-id="${t.id}">Edit</button>
            <button class="icon-btn danger" data-action="del-task" data-id="${t.id}">Delete</button>
          </div>
        </td>
      `;
      tbody.appendChild(tr);
    });
  };

  const renderInventoryTable = () => {
    invTableBody.innerHTML = '';
    const alertLines = [];

    state.inventory.forEach((it) => {
      const min = it.min === '' || it.min == null ? null : Number(it.min);
      const qty = Number(it.qty) || 0;
      const isLow = min != null && !Number.isNaN(min) && qty < min;
      if (isLow) alertLines.push(`${it.name} is low (${qty}${it.unit ? ' ' + it.unit : ''}, min ${min})`);

      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${safeText(it.name)}</td>
        <td>${safeText(it.category)}</td>
        <td><b>${qty}</b>${it.unit ? ' ' + safeText(it.unit) : ''}</td>
        <td>${min == null ? '—' : min}</td>
        <td>${safeText(it.notes)}</td>
        <td>
          <div class="row-actions">
            <button class="icon-btn primary" data-action="edit-inv" data-id="${it.id}">Edit</button>
            <button class="icon-btn danger" data-action="del-inv" data-id="${it.id}">Delete</button>
          </div>
        </td>
      `;
      invTableBody.appendChild(tr);
    });

    if (alertLines.length) {
      invAlert.innerHTML = `<b style="color:#fbbf24;">Inventory alert:</b><div class="small" style="margin-top:6px;line-height:1.4;">${alertLines
        .map((x) => safeText(x))
        .join('<br/>')}</div>`;
    } else {
      invAlert.textContent = 'Inventory looks healthy (no items below minimum).';
    }
  };

  const renderNotes = () => {
    noteList.innerHTML = '';
    const list = state.notes
      .slice()
      .sort((a, b) => (parseDate(b.date) || new Date(0)) - (parseDate(a.date) || new Date(0)));

    if (!list.length) {
      const empty = document.createElement('div');
      empty.className = 'note';
      empty.innerHTML = `<div class="small muted">No notes yet.</div>`;
      noteList.appendChild(empty);
      return;
    }

    list.forEach((n) => {
      const el = document.createElement('div');
      el.className = 'note';
      el.innerHTML = `
        <div style="display:flex;justify-content:space-between;gap:12px;align-items:flex-start;">
          <div>
            <h4 style="margin:0 0 6px;">${safeText(n.title || 'Untitled')}</h4>
            <div class="when">${safeText(n.date || '')}</div>
          </div>
          <div class="row-actions">
            <button class="icon-btn primary" data-action="edit-note" data-id="${n.id}">Edit</button>
            <button class="icon-btn danger" data-action="del-note" data-id="${n.id}">Delete</button>
          </div>
        </div>
        <div class="small" style="color:var(--muted);white-space:pre-wrap;margin-top:8px;">${safeText(n.body)}</div>
      `;
      noteList.appendChild(el);
    });
  };

  const renderAnimals = () => {
    if (!animalTableBody) return;
    animalTableBody.innerHTML = '';

    const list = state.animals.slice().sort((a, b) => (a.tag || '').toString().localeCompare((b.tag || '').toString()));

    if (!list.length) {
      const tr = document.createElement('tr');
      tr.innerHTML = `<td colspan="7" class="small muted">No animals yet.</td>`;
      animalTableBody.appendChild(tr);
      return;
    }

    list.forEach((an) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${safeText(an.tag)}</td>
        <td>${safeText(an.species)}</td>
        <td>${safeText(an.breed)}</td>
        <td>${safeText(an.ageWeight)}</td>
        <td>${safeText(an.plotId ? plotName(an.plotId) : '—')}</td>
        <td>${safeText(an.healthStatus)}</td>
        <td>
          <div class="row-actions">
            <button class="icon-btn primary" data-action="edit-animal" data-id="${an.id}">Edit</button>
            <button class="icon-btn danger" data-action="del-animal" data-id="${an.id}">Delete</button>
          </div>
        </td>
      `;
      animalTableBody.appendChild(tr);
    });
  };

  const renderAll = () => {
    renderStats();
    renderDueSoon();
    renderTaskList(currentTaskFilter);
    renderCropsTable();
    renderPlotsTable();
    renderTasksTable();
    renderInventoryTable();
    renderAnimals();
    renderNotes();
  };

  // ---------- Form helpers ----------
  const resetCropForm = () => {
    cropId.value = '';
    $('#cropName').value = '';
    $('#cropVariety').value = '';
    $('#cropSeason').value = '';
    $('#cropNotes').value = '';
  };

  const resetPlotForm = () => {
    plotId.value = '';
    $('#plotName').value = '';
    $('#plotSize').value = '';
    $('#plotLocation').value = '';
    $('#plotCrop').value = '';
    $('#plotNotes').value = '';
  };

  const resetTaskForm = () => {
    taskId.value = '';
    $('#taskTitle').value = '';
    $('#taskType').value = '';
    $('#taskPlot').value = '';
    $('#taskCrop').value = '';
    $('#taskDate').value = toISODate(new Date());
    $('#taskTime').value = '';
    $('#taskNotes').value = '';
    $('#taskStatus').value = 'Pending';
  };

  const resetInvForm = () => {
    invId.value = '';
    $('#invName').value = '';
    $('#invCategory').value = '';
    $('#invQty').value = '';
    $('#invUnit').value = '';
    $('#invMin').value = '';
    $('#invNotes').value = '';
  };

  const resetAnimalForm = () => {
    animalId.value = '';
    animalTag.value = '';
    animalSpecies.value = '';
    animalBreed.value = '';
    animalAgeWeight.value = '';
    animalPlot.value = '';
    animalHealth.value = 'Healthy';
    animalNotes.value = '';
  };

  // ---------- CRUD handlers ----------
  cropForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const id = cropId.value;
    const name = $('#cropName').value.trim();
    const variety = $('#cropVariety').value.trim();
    const season = $('#cropSeason').value;
    const notes = $('#cropNotes').value.trim();

    if (!name || !season) return;

    if (id) {
      const idx = state.crops.findIndex((c) => c.id === id);
      if (idx !== -1) state.crops[idx] = { ...state.crops[idx], name, variety, season, notes };
    } else {
      state.crops.push({ id: uid(), name, variety, season, notes });
    }

    saveState();
    refreshSelects();
    renderAll();
    resetCropForm();
  });

  $('#btnCropCancel').addEventListener('click', resetCropForm);

  plotForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const id = plotId.value;
    const name = $('#plotName').value.trim();
    const size = $('#plotSize').value.trim();
    const location = $('#plotLocation').value.trim();
    const cropIdVal = $('#plotCrop').value || '';
    const cropIdFinal = cropIdVal || null;
    const notes = $('#plotNotes').value.trim();

    if (!name) return;

    if (id) {
      const idx = state.plots.findIndex((p) => p.id === id);
      if (idx !== -1)
        state.plots[idx] = { ...state.plots[idx], name, size, location, cropId: cropIdFinal, notes };
    } else {
      state.plots.push({ id: uid(), name, size, location, cropId: cropIdFinal, notes });
    }

    saveState();
    refreshSelects();
    renderAll();
    resetPlotForm();
  });

  $('#btnPlotCancel').addEventListener('click', resetPlotForm);

  taskForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const id = taskId.value;
    const title = $('#taskTitle').value.trim();
    const type = $('#taskType').value;
    const plotIdVal = $('#taskPlot').value || '';
    const cropIdVal = $('#taskCrop').value || '';

    const date = $('#taskDate').value;
    const time = $('#taskTime').value || '';
    const notes = $('#taskNotes').value.trim();
    const status = $('#taskStatus').value;

    if (!title || !type || !date || !status) return;

    const task = {
      id: id || uid(),
      title,
      type,
      plotId: plotIdVal || null,
      cropId: cropIdVal || null,
      date,
      time,
      notes,
      status,
    };

    if (id) {
      const idx = state.tasks.findIndex((t) => t.id === id);
      if (idx !== -1) state.tasks[idx] = task;
    } else {
      state.tasks.push(task);
    }

    saveState();
    renderAll();
    resetTaskForm();
  });

  $('#btnTaskCancel').addEventListener('click', resetTaskForm);

  invForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const id = invId.value;
    const name = $('#invName').value.trim();
    const category = $('#invCategory').value;
    const qty = Number($('#invQty').value);
    const unit = $('#invUnit').value.trim();
    const minRaw = $('#invMin').value;
    const min = minRaw === '' ? null : Number(minRaw);
    const notes = $('#invNotes').value.trim();

    if (!name || !category || Number.isNaN(qty) || qty < 0) return;

    const item = {
      id: id || uid(),
      name,
      category,
      qty: qty || 0,
      unit: unit || '',
      min: min == null || Number.isNaN(min) ? null : min,
      notes,
    };

    if (id) {
      const idx = state.inventory.findIndex((it) => it.id === id);
      if (idx !== -1) state.inventory[idx] = item;
    } else {
      state.inventory.push(item);
    }

    saveState();
    renderAll();
    resetInvForm();
  });

  $('#btnInvCancel').addEventListener('click', resetInvForm);

  if (animalForm) {
    animalForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const id = animalId.value;
      const tag = animalTag.value.trim();
      const species = animalSpecies.value.trim();
      const breed = animalBreed.value.trim();
      const ageWeight = animalAgeWeight.value.trim();
      const plotIdVal = animalPlot.value || '';
      const plotIdFinal = plotIdVal || null;
      const healthStatus = animalHealth.value;
      const notes = animalNotes.value.trim();

      if (!tag || !species || !healthStatus) return;

      const animal = {
        id: id || uid(),
        tag,
        species,
        breed,
        ageWeight,
        plotId: plotIdFinal,
        healthStatus,
        notes,
      };

      if (id) {
        const idx = state.animals.findIndex((a) => a.id === id);
        if (idx !== -1) state.animals[idx] = animal;
      } else {
        state.animals.push(animal);
      }

      saveState();
      renderAll();
      resetAnimalForm();
    });

    btnAnimalCancel?.addEventListener('click', resetAnimalForm);
  }

  // Notes actions
  btnSaveNote.addEventListener('click', () => {
    const id = noteId.value;
    const date = noteDate.value || '';
    const title = noteTitle.value.trim();
    const body = noteBody.value.trim();

    if (!date && !title && !body) return;

    const note = { id: id || uid(), date, title, body };

    if (id) {
      const idx = state.notes.findIndex((n) => n.id === id);
      if (idx !== -1) state.notes[idx] = note;
    } else {
      state.notes.push(note);
    }

    saveState();
    renderAll();

    noteId.value = '';
    noteTitle.value = '';
    noteBody.value = '';
    noteDate.value = '';
  });

  btnCancelNote.addEventListener('click', () => {
    noteId.value = '';
    noteTitle.value = '';
    noteBody.value = '';
    noteDate.value = '';
  });

  // ---------- Delegated row actions ----------
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;

    const action = btn.dataset.action;
    const id = btn.dataset.id;

    if (!action || !id) return;

    if (action === 'edit-crop') {
      const c = cropById(id);
      if (!c) return;
      cropId.value = c.id;
      $('#cropName').value = c.name;
      $('#cropVariety').value = c.variety || '';
      $('#cropSeason').value = c.season || '';
      $('#cropNotes').value = c.notes || '';
      return;
    }

    if (action === 'del-crop') {
      if (!confirm('Delete this crop? It may be referenced by plots and tasks.')) return;
      state.crops = state.crops.filter((c) => c.id !== id);
      state.plots = state.plots.map((p) => (p.cropId === id ? { ...p, cropId: null } : p));
      state.tasks = state.tasks.map((t) => (t.cropId === id ? { ...t, cropId: null } : t));
      saveState();
      refreshSelects();
      renderAll();
      if (cropId.value === id) resetCropForm();
      return;
    }

    if (action === 'edit-plot') {
      const p = plotById(id);
      if (!p) return;
      plotId.value = p.id;
      $('#plotName').value = p.name;
      $('#plotSize').value = p.size || '';
      $('#plotLocation').value = p.location || '';
      refreshSelects();
      $('#plotCrop').value = p.cropId || '';
      $('#plotNotes').value = p.notes || '';
      return;
    }

    if (action === 'del-plot') {
      if (!confirm('Delete this plot/field? It may be referenced by tasks and animals.')) return;
      state.plots = state.plots.filter((p) => p.id !== id);
      state.tasks = state.tasks.map((t) => (t.plotId === id ? { ...t, plotId: null } : t));
      state.animals = state.animals.map((a) => (a.plotId === id ? { ...a, plotId: null } : a));
      saveState();
      refreshSelects();
      renderAll();
      if (plotId.value === id) resetPlotForm();
      return;
    }

    if (action === 'edit-task') {
      const t = state.tasks.find((x) => x.id === id);
      if (!t) return;
      taskId.value = t.id;
      $('#taskTitle').value = t.title;
      $('#taskType').value = t.type;
      refreshSelects();
      $('#taskPlot').value = t.plotId || '';
      $('#taskCrop').value = t.cropId || '';
      $('#taskDate').value = t.date || '';
      $('#taskTime').value = t.time || '';
      $('#taskNotes').value = t.notes || '';
      $('#taskStatus').value = t.status || 'Pending';
      return;
    }

    if (action === 'del-task') {
      if (!confirm('Delete this task?')) return;
      state.tasks = state.tasks.filter((t) => t.id !== id);
      saveState();
      renderAll();
      if (taskId.value === id) resetTaskForm();
      return;
    }

    if (action === 'edit-inv') {
      const it = state.inventory.find((x) => x.id === id);
      if (!it) return;
      invId.value = it.id;
      $('#invName').value = it.name;
      $('#invCategory').value = it.category;
      $('#invQty').value = it.qty;
      $('#invUnit').value = it.unit || '';
      $('#invMin').value = it.min == null ? '' : it.min;
      $('#invNotes').value = it.notes || '';
      return;
    }

    if (action === 'del-inv') {
      if (!confirm('Delete this inventory item?')) return;
      state.inventory = state.inventory.filter((it) => it.id !== id);
      saveState();
      renderAll();
      if (invId.value === id) resetInvForm();
      return;
    }

    if (action === 'edit-note') {
      const n = state.notes.find((x) => x.id === id);
      if (!n) return;
      noteId.value = n.id;
      noteDate.value = n.date || '';
      noteTitle.value = n.title || '';
      noteBody.value = n.body || '';
      return;
    }

    if (action === 'del-note') {
      if (!confirm('Delete this note?')) return;
      state.notes = state.notes.filter((n) => n.id !== id);
      saveState();
      renderAll();
      return;
    }

    // Animals actions
    if (action === 'edit-animal') {
      const an = animalById(id);
      if (!an) return;
      animalId.value = an.id;
      animalTag.value = an.tag;
      animalSpecies.value = an.species;
      animalBreed.value = an.breed || '';
      animalAgeWeight.value = an.ageWeight || '';
      refreshSelects();
      animalPlot.value = an.plotId || '';
      animalHealth.value = an.healthStatus || 'Healthy';
      animalNotes.value = an.notes || '';
      return;
    }

    if (action === 'del-animal') {
      if (!confirm('Delete this animal?')) return;
      state.animals = state.animals.filter((a) => a.id !== id);
      saveState();
      renderAll();
      if (animalId.value === id) resetAnimalForm();
      return;
    }
  });

  // ---------- Export / Import / Reset ----------
  const downloadJSON = (obj, filename) => {
    const blob = new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 800);
  };

  btnExport.addEventListener('click', () => {
    const payload = { exportedAt: new Date().toISOString(), data: state };
    downloadJSON(payload, `agriFlow-export-${toISODate(new Date())}.json`);
  });

  btnImport.addEventListener('click', () => fileImport.click());

  fileImport.addEventListener('change', async () => {
    const file = fileImport.files && fileImport.files[0];
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const data = parsed && parsed.data ? parsed.data : parsed;
      if (!data || typeof data !== 'object') throw new Error('Invalid payload');

      state = { ...defaultState(), ...data, version: 1 };
      saveState();
      refreshSelects();
      renderAll();
    } catch {
      alert('Import failed. Make sure you selected a valid agriFlow JSON export.');
    } finally {
      fileImport.value = '';
    }
  });

  btnReset.addEventListener('click', () => {
    if (!confirm('Reset all local data? This cannot be undone.')) return;
    state = defaultState();
    saveState();
    refreshSelects();
    renderAll();
    resetCropForm();
    resetPlotForm();
    resetTaskForm();
    resetInvForm();
    noteId.value = '';
    noteTitle.value = '';
    noteBody.value = '';
    noteDate.value = '';
    resetAnimalForm();
    setTaskFilter('all');
  });

  // ---------- Init ----------
  const init = () => {
    $('#taskStatus').value = 'Pending';
    const taskDateInput = $('#taskDate');
    if (taskDateInput && !taskDateInput.value) taskDateInput.value = toISODate(new Date());

    refreshSelects();
    resetTaskForm();
    setTaskFilter('all');
    renderAll();
  };

  init();
})();

