const shapes = {
  share: 'M12 15V3m-5 5 5-5 5 5M5 12H3v9h18v-9h-2',
  download: 'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
  close: 'M6 6l12 12M18 6 6 18',
  home: 'M3 10 12 3l9 7v10H15v-7H9v7H3z',
  sliders:
    'M3 6h4m4 0h10M3 12h10m4 0h4M3 18h5m4 0h9M7 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0M13 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0M8 18a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  custom: 'M14 5l5 5M4 20l5-1L21 7a2 2 0 0 0 0-3l-1-1a2 2 0 0 0-3 0L5 15zM13 20h8',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',
  history: 'M3 5v5h5M3 10a9 9 0 1 1 1 7M12 7v5l4 2',
  fortune: 'M5 9h14l-2 12H7ZM8 9 5 3m6 6L10 2m4 7 1-6m2 6 3-5M12 13l2 2-2 2-2-2Z',
  arrow: 'M4 12h16m-6-6 6 6-6 6',
  calendar: 'M4 5h16v16H4zM8 3v4m8-4v4M4 10h16M8 14h2m4 0h2m-8 3h2',
  star: 'm12 2 3 6.4 7 .9-5.2 5 1.4 7-6.2-3.5-6.2 3.5 1.4-7-5.2-5 7-.9z',
  dice: 'M6 3h12a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3ZM7.5 7.5h.4m8.2 0h.4m-4.7 4.5h.4m-4.7 4.5h.4m8.2 0h.4',
  chevron: 'm6 9 6 6 6-6',
  bigLotto: 'M3 11q5 0 7 2h4q3-2 7-2l-3 7q-6 4-12 0ZM7 11a5 5 0 1 1 10 0M10 16h4',
  powerLottery: 'M14 2 4 14h7l-1 8L20 10h-7z',
  '539':
    'M12 12C1 4 13-2 12 6c1-8 11-2 0 6C20 1 26 13 18 12c8 1 2 11-6 0C23 20 11 26 12 18c-1 8-11 2 0-6C4 23-2 11 6 12c-8-1-2-11 6 0Z',
};
export function Icon({
  name,
  size = 20,
  filled = false,
}: {
  name: keyof typeof shapes;
  size?: number;
  filled?: boolean;
}) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={name === 'dice' ? 2 : 1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={shapes[name]} />
    </svg>
  );
}
