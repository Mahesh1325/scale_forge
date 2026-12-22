const paths = {
  brand: 'M2 7 12 2l10 5-10 5z M2 12l10 5 10-5 M2 17l10 5 10-5',
  loadBalancer: 'M12 3v8M5 16v-5h14v5M2 17h6v4H2z M16 17h6v4h-6z M9 3h6v4H9z',
  api: 'M3 3h18v7H3z M3 14h18v7H3z M6 6.5h.5M6 17.5h.5M15 6.5h3M15 17.5h3',
  database: 'M4 6a8 3.5 0 1 0 16 0 8 3.5 0 1 0-16 0v12a8 3.5 0 0 0 16 0V6 M4 12a8 3.5 0 0 0 16 0',
  cache: 'M14 2 4 14h7l-1 8 10-12h-7z',
  design: 'M3 3h7v7H3z M14 14h7v7h-7z M7 10v7h7 M14 6h7 M17.5 3v6',
  traffic: 'M2 12h5l3-9 4 18 3-9h5',
  faults: 'M12 3 1.8 21h20.4z M12 9v5m0 3v.3',
  pricing: 'M3 20V9m6 11V4m6 16v-6m6 6V7',
  learn: 'M12 6q-5-3-10-1v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  arrow: 'M4 12h16m-6-6 6 6-6 6',
  play: 'M6 3v18l14-9z',
  save: 'M4 3h12l5 5v13H3V3zM8 3v6h7V3M8 21v-7h8v7',
  expand: 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  clock: 'M12 2a10 10 0 1 0 .01 0 M12 6v6l4 2',
  help: 'M12 2a10 10 0 1 0 .01 0 M9 9a3 3 0 1 1 5 2q-2 1-2 3m0 3v.2',
  close: 'M6 6l12 12M18 6 6 18',
}

export function Icon({ name, size = 18 }: { name: keyof typeof paths; size?: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]} /></svg>
}
