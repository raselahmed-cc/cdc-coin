const paths: Record<string, string> = {
  grid: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  users: 'M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 20c0-3 2.5-5 5-5s5 2 5 5M17 11a3 3 0 1 0 0-6M16 20c0-2.5-1.5-4.3-3.5-5',
  wallet: 'M3 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM16 12h3',
  bank: 'M4 10h16M6 10v8M10 10v8M14 10v8M18 10v8M3 20h18M12 3l9 5H3z',
  arrows: 'M7 7h10l-3-3M17 17H7l3 3M17 7v10',
  coins: 'M8 8a5 3 0 1 0 8 0 5 3 0 1 0-8 0zM3 8v6a5 3 0 0 0 8 2.7M3 11a5 3 0 0 0 8 2.7',
  gift: 'M4 9h16v11H4zM12 9v11M4 9l3-5h10l3 5M9.5 9c-2.5 0-3.5-1.5-3.5-3s1-2.5 2.5-2c1.4.5 1.9 2.5 1 5zM14.5 9c2.5 0 3.5-1.5 3.5-3s-1-2.5-2.5-2c-1.4.5-1.9 2.5-1 5z',
  chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  clipboard: 'M9 4h6v2H9zM6 6h12v15H6zM9 11h6M9 15h6',
  gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19 12a7 7 0 0 0-.2-1.6l2-1.6-2-3.4-2.4 1a7 7 0 0 0-2.8-1.6L13.2 2h-2.4l-.4 2.8a7 7 0 0 0-2.8 1.6l-2.4-1-2 3.4 2 1.6A7 7 0 0 0 5 12c0 .5 0 1.1.2 1.6l-2 1.6 2 3.4 2.4-1a7 7 0 0 0 2.8 1.6l.4 2.8h2.4l.4-2.8a7 7 0 0 0 2.8-1.6l2.4 1 2-3.4-2-1.6c.1-.5.2-1 .2-1.6z',
  shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z',
  lock: 'M6 11V8a6 6 0 1 1 12 0v3M5 11h14v10H5zM12 15v3',
  bell: 'M6 10a6 6 0 1 1 12 0c0 5 2 6 2 6H4s2-1 2-6zM10 20a2 2 0 0 0 4 0',
  megaphone: 'M3 10v4h4l7 5V5l-7 5zM17 9a4 4 0 0 1 0 6',
};

export function NavIcon({ name }: { name: string }) {
  return (
    <svg viewBox="0 0 24 24" width={18} height={18} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <path d={paths[name] ?? paths.grid} />
    </svg>
  );
}
