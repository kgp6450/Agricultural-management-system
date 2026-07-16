import { initTheme } from './theme.js';
import { initSidebar } from './sidebar.js';
import { initDashboard } from './dashboard.js';
import { initCrops } from './crops.js';
import { initPlots } from './plots.js';
import { initAnimals } from './animals.js';
import { initInventory } from './inventory.js';
import { initTasks } from './tasks.js';
import { initNotes } from './notes.js';
import { initReports } from './reports.js';
import { initCalendar } from './calendar.js';
import { initSettings } from './settings.js';
import { initProfile } from './profile.js';
import { initTheme } from './theme.js';
import { initSidebar } from './sidebar.js';
import { initDashboard } from './dashboard.js';
import { initCrops } from './crops.js';
import { initPlots } from './plots.js';
import { initAnimals } from './animals.js';
import { initInventory } from './inventory.js';
import { initTasks } from './tasks.js';
import { initNotes } from './notes.js';
import { initReports } from './reports.js';
import { initCalendar } from './calendar.js';
import { initSettings } from './settings.js';
import { initProfile } from './profile.js';
import { initHelp } from './help.js';

// Router/controller: shows one page section at a time
const PAGE_IDS = {
  dashboard: 'page-dashboard',
  crops: 'page-crops',
  plots: 'page-plots',
  animals: 'page-animals',
  inventory: 'page-inventory',
  tasks: 'page-tasks',
  notes: 'page-notes',
  reports: 'page-reports',
  calendar: 'page-calendar',
  settings: 'page-settings',
  profile: 'page-profile',
  help: 'page-help',
};

const getRouteFromPath = () => {
  const p = (window.location.pathname || '/').split('/').pop() || 'index.html';
  if (!p || p === 'index.html') return 'dashboard';

  const map = {
    'crops.html': 'crops',
    'plots.html': 'plots',
    'animals.html': 'animals',
    'inventory.html': 'inventory',
    'tasks.html': 'tasks',
    'notes.html': 'notes',
    'reports.html': 'reports',
    'calendar.html': 'calendar',
    'settings.html': 'settings',
    'profile.html': 'profile',
    'help.html': 'help',
  };

  return map[p] || 'dashboard';
};

const showRoute = (route) => {
  Object.values(PAGE_IDS).forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.hidden = true;
  });

  const active = document.getElementById(PAGE_IDS[route]);
  if (active) active.hidden = false;

  // highlight in sidebar
  const activeLink = document.querySelector(`[data-route="${route}"]`);
  if (activeLink) {
    document.querySelectorAll('[data-route]').forEach((a) => a.setAttribute('aria-current', 'false'));
    activeLink.setAttribute('aria-current', 'page');
  }
};

// ---------- SPA module loading ----------
const routeToPath = (route) => {
  const map = {
    dashboard: '/index.html',
    crops: '/crops.html',
    plots: '/plots.html',
    animals: '/animals.html',
    inventory: '/inventory.html',
    tasks: '/tasks.html',
    notes: '/notes.html',
    reports: '/reports.html',
    calendar: '/calendar.html',
    settings: '/settings.html',
    profile: '/profile.html',
    help: '/help.html',
  };
  return map[route] || '/index.html';
};

const ROUTE_SECTION_PREFIX = 'page-';
const contentCache = new Map();

// Extract only the page content container with the expected id.
// Example extracted container: <section id="page-inventory" ...>...</section>
const extractPageSectionHTML = (htmlText, route) => {
  const parser = new DOMParser();
  const doc = parser.parseFromString(htmlText, 'text/html');
  const section = doc.getElementById(`${ROUTE_SECTION_PREFIX}${route}`);
  if (!section) return '';
  return section.outerHTML;
};

const loadRoute = async (route) => {
  // If index.html already contains the section, just show it.
  const existing = document.getElementById(PAGE_IDS[route]);
  if (existing && existing.innerHTML.trim().length > 0) {
    showRoute(route);
    return;
  }

  const cached = contentCache.get(route);
  if (cached == null) {
    const toPath = routeToPath(route);
    const res = await fetch(toPath, { credentials: 'same-origin' });
    const text = await res.text();
    const moduleHTML = extractPageSectionHTML(text, route);
    contentCache.set(route, moduleHTML);
    contentCache.set(`${route}:path`, toPath);
    contentCache.set(`${route}:loaded`, true);
    if (!moduleHTML) {
      // Fallback: at least show empty if missing.
      showRoute(route);
      return;
    }
    const target = document.getElementById(PAGE_IDS[route]);
    if (target) target.replaceWith(parserWrap(moduleHTML));
  }

  const moduleHTML = contentCache.get(route);
  if (moduleHTML) {
    const target = document.getElementById(PAGE_IDS[route]);
    if (target) {
      // Replace the section markup so CRUD bindings can find required IDs.
      const parser = new DOMParser();
      const doc = parser.parseFromString(moduleHTML, 'text/html');
      const newSection = doc.getElementById(`${ROUTE_SECTION_PREFIX}${route}`);
      if (newSection) target.replaceWith(newSection);
    }
  }

  showRoute(route);

  // Re-init only the module tied to the route to avoid duplicate listeners.
  // Existing app.js currently initialized all modules once; after replace, rebind for the route.
  switch (route) {
    case 'dashboard':
      initDashboard();
      break;
    case 'crops':
      initCrops();
      break;
    case 'plots':
      initPlots();
      break;
    case 'animals':
      initAnimals();
      break;
    case 'inventory':
      initInventory();
      break;
    case 'tasks':
      initTasks();
      break;
    case 'notes':
      initNotes();
      break;
    case 'reports':
      initReports();
      break;
    case 'calendar':
      initCalendar();
      break;
    case 'settings':
      initSettings();
      break;
    case 'profile':
      initProfile();
      break;
    case 'help':
      // no-op; help module optional
      initHelp();
      break;
  }
};

// helper used in older replace path; keep simple.
const parserWrap = (htmlText) => {
  const parser = new DOMParser();
  const doc = parser.parseFromString(htmlText, 'text/html');
  // return the section element with matching prefix
  return doc.body.firstElementChild;
};


const boot = () => {
  initTheme();

  initSidebar({
    onNavigate: (route) => {
      // SPA navigation: update history + load module content without page refresh.
      const toPath = routeToPath(route);
      if (toPath === window.location.pathname) {
        // Even if the path matches, still refresh module view.
        loadRoute(route);
        return;
      }

      history.pushState({ route }, '', toPath);
      loadRoute(route);
    },
  });


  // init all page-specific modules (they will bind to existing DOM IDs)
  initDashboard();
  initCrops();
  initPlots();
  initAnimals();
  initInventory();
  initTasks();
  initNotes();
  initReports();
  initCalendar();
  initSettings();
  initProfile();
  initHelp();

  showRoute(getRouteFromPath());
};

boot();


