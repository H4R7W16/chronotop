const paths = {
  bolt: 'M14 2 4 14h7l-1 8 10-13h-7z',
  map: 'M3 5.5 9 3l6 2.5L21 3v15.5L15 21l-6-2.5L3 21zM9 3v15.5M15 5.5V21',
  events: 'M3 5h2v2H3zM3 11h2v2H3zM3 17h2v2H3zM9 6h12M9 12h12M9 18h12',
  filter: 'M3 7h3m5 0h10M3 17h10m5 0h3M11 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0ZM18 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Z',
  tasks: 'M9 5H5v16h14V5h-4M9 3h6v4H9zM8 14l3 3 5-6',
  sources: 'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1zm0 0v14',
  pin: 'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 0 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  castle: 'M3 3h4v4h3V3h4v4h3V3h4v7H3zM5 10 4 21h16l-1-11M10 21v-4a2 2 0 0 1 4 0v4',
  train: 'M5 3h14v14H5zM5 11h14M12 3v8M8 17l-4 5m12-5 4 5M7 20h10M8 14h.4M16 14h.4',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 6v6l4 2',
  next: 'm9 5 7 7-7 7',
  previous: 'm15 5-7 7 7 7',
  up: 'm5 15 7-7 7 7',
  down: 'm5 9 7 7 7-7',
  arrow: 'M3 12h17m-7-7 7 7-7 7',
  back: 'M21 12H4m7-7-7 7 7 7',
  close: 'M5 5l14 14M5 19 19 5',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6',
  edit: 'M4 20l5-1L21 7l-4-4L5 15zM14 6l4 4M13 21h8',
  link: 'M9 15l6-6M7 11 5 13a4.25 4.25 0 0 0 6 6l2-2m4-4 2-2a4.25 4.25 0 0 0-6-6l-2 2',
  more: 'M4 12h.2M12 12h.2M20 12h.2',
  share: 'M4 14v6h16v-6M12 15V3m-5 5 5-5 5 5',
  refresh: 'M20 5v6h-6M4 19v-6h6M5 8a8 8 0 0 1 15 3M4 13a8 8 0 0 0 15 3',
  print: 'M7 8V3h10v5M7 17H3V8h18v9h-4M7 14h10v7H7zm10-3h1',
  grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  target: 'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0ZM12 2v5m0 10v5M2 12h5m10 0h5M12 12h.01',
};

export function AtlasIcon({ name, size = 19 }: { name: keyof typeof paths; size?: number }) {
  return <svg className="ct-icon" aria-hidden="true" width={size} height={size} viewBox="0 0 24 24"
    fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth={name === 'more' ? 3.8 : 1.8}>
    <path d={paths[name]}/>
  </svg>;
}

export function AtlasMark() {
  return <svg className="ct-mark" aria-hidden="true" width="38" height="38" viewBox="0 0 40 40" fill="none" stroke="currentColor">
    <circle cx="20" cy="20" r="15.5" strokeWidth="1.5"/>
    <path d="M20 0v8M20 32v8M0 20h8M32 20h8M8 8l3 3M32 8l-3 3M8 32l3-3M32 32l-3-3" strokeWidth="1.5" />
    <path d="m27 7-3 16-11 10 3-16z" strokeWidth="1.5" />
    <path d="M27 7 16 17l8 6z" fill="currentColor" />
    <circle cx="20" cy="20" r="1.8" fill="#183c3d"/>
  </svg>;
}
