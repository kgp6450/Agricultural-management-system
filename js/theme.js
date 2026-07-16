const THEME_KEY = 'agriFlow.theme.v1';

const applyTheme = (theme) => {
  const root = document.documentElement;
  root.setAttribute('data-theme', theme);
};

export const initTheme = () => {
  const root = document.documentElement;

  const supported = [
    'dark',
    'light',
    'nature',
    'ocean',
    'sunset',
    'lavender',
    'midnight',
    'earth'
  ];

  const select = document.getElementById('themeSelect');
  const saved = localStorage.getItem(THEME_KEY);
  const initial = saved && supported.includes(saved) ? saved : 'dark';

  applyTheme(initial);

  if (select) {
    select.value = initial;

    select.addEventListener('change', () => {
      const theme = select.value;
      if (!supported.includes(theme)) return;
      applyTheme(theme);
      localStorage.setItem(THEME_KEY, theme);
    });
  }

  // smooth transitions
  root.style.transition = 'background-color 250ms ease, color 250ms ease';
};

