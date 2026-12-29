const PATHS = {
  building: 'M5 21V3h14v18M3 21h18M9 7h1M14 7h1M9 11h1M14 11h1M10 21v-5h4v5',
  panel: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  unit: 'M3 11l9-8 9 8M5 9.5V21h14V9.5M10 21v-6h4v6',
  service: 'M13 3L5 14h6l-1 7 8-11h-6z',
  consumption: 'M6 3h9l4 4v14H6zM9 12h7M9 16h7M9 8h3',
  report: 'M4 21h16M7 17v-6M12 17V5M17 17v-9',
  info: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 11v5M12 8v0',
  exit: 'M14 4H5v16h9M10 12h11M17 8l4 4-4 4',
  next: 'M9 5l7 7-7 7',
  menu: 'M4 6h16M4 12h16M4 18h16',
  close: 'M6 6l12 12M18 6L6 18',
}

// Decorativo: el texto que lo acompaña es el que explica la opción.
export default function Icon({ name }: { name: keyof typeof PATHS }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  )
}
