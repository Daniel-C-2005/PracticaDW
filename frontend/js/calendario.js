import { isDateWithin30Days } from './validaciones.js';

const dayNames = ['Lun', 'Mar', 'Mie', 'Jue', 'Vie', 'Sab', 'Dom'];

const toISODate = (date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export const generarCalendario = ({ container, onDateClick, isEnabledDate }) => {
  if (!container) return;

  container.innerHTML = '';

  const header = document.createElement('div');
  header.className = 'grid grid-cols-7 gap-2 mb-2';
  dayNames.forEach((day) => {
    const node = document.createElement('div');
    node.className = 'text-center text-xs font-bold text-slate-600';
    node.textContent = day;
    header.appendChild(node);
  });
  container.appendChild(header);

  const grid = document.createElement('div');
  grid.className = 'grid grid-cols-7 gap-2';

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  let selectedNode = null;

  for (let i = 0; i <= 30; i += 1) {
    const current = new Date(today);
    current.setDate(today.getDate() + i);
    const iso = toISODate(current);

    const jsDay = current.getDay();
    const weekday = jsDay === 0 ? 7 : jsDay;

    if (i === 0) {
      for (let p = 1; p < weekday; p += 1) {
        const pad = document.createElement('div');
        grid.appendChild(pad);
      }
    }

    const dayBtn = document.createElement('button');
    dayBtn.type = 'button';
    dayBtn.className = 'calendar-day p-2 text-left';
    dayBtn.dataset.date = iso;

    const title = document.createElement('div');
    title.className = 'text-xs text-slate-500';
    title.textContent = current.toLocaleDateString('es-MX', { month: 'short' });

    const dayNumber = document.createElement('div');
    dayNumber.className = 'text-xl font-extrabold';
    dayNumber.textContent = String(current.getDate());

    dayBtn.appendChild(title);
    dayBtn.appendChild(dayNumber);

    const isSunday = jsDay === 0;
    const selectable = isDateWithin30Days(iso) && !isSunday && isEnabledDate(iso);

    if (selectable) {
      dayBtn.classList.add('available');
      dayBtn.addEventListener('click', () => {
        if (selectedNode) {
          selectedNode.classList.remove('selected');
        }
        selectedNode = dayBtn;
        selectedNode.classList.add('selected');
        onDateClick(iso);
      });
    } else {
      dayBtn.classList.add('disabled');
      dayBtn.disabled = true;
    }

    grid.appendChild(dayBtn);
  }

  container.appendChild(grid);
};
