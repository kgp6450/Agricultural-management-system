export const initSidebar = ({ onNavigate } = {}) => {
  const sidebar = document.getElementById('sidebar');
  const drawer = document.getElementById('sidebar-drawer');
  const toggleBtn = document.getElementById('sidebarToggle');

  const closeDrawer = () => {
    if (drawer) drawer.classList.remove('open');
    if (sidebar) sidebar.classList.remove('open');
  };

  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      if (drawer) drawer.classList.add('open');
    });
  }

  // Close on overlay click
  const overlay = document.getElementById('sidebarOverlay');
  if (overlay) overlay.addEventListener('click', closeDrawer);

  // ESC to close
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeDrawer();
  });

  // Bind nav links
  document.querySelectorAll('[data-route]').forEach((a) => {
    a.addEventListener('click', (ev) => {
      const route = a.getAttribute('data-route');
      if (!route) return;
      ev.preventDefault();
      onNavigate?.(route);
      closeDrawer();
    });
  });
};

