/* Einheitliche Linien-Icons (24er-Raster). I('name') liefert SVG; im HTML: <i data-ic="name"></i> */
const IP={home:'M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z',grid:'M4 4h16v16H4zM4 9.3h16M4 14.7h16M9.3 4v16M14.7 4v16',
sliders:'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4',gauge:'M5.6 18a9 9 0 1 1 12.8 0M12 13l4-4',pulse:'M3 12h4l3-7 4 14 3-7h4',
undo:'M9 6L4 11l5 5M4 11h10a5 5 0 0 1 0 10h-2',redo:'M15 6l5 5-5 5M20 11H10a5 5 0 0 0 0 10h2',more:'M5 12h.01M12 12h.01M19 12h.01',
check:'M5 12.5l4.5 4.5L19 7.5',alert:'M12 4l9 16H3zM12 10v4.5M12 17.3v.01',stop:'M8 3h8l5 5v8l-5 5H8l-5-5V8zM12 8v5M12 16v.01',info:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v5M12 8v.01',
save:'M12 4v11M7.5 10.5L12 15l4.5-4.5M5 20h14',file:'M14 3H6v18h12V7zM14 3v4h4',refresh:'M20 11a8 8 0 1 0-2.3 6M20 5v6h-6',search:'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l4 4',
trash:'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',play:'M8 5l11 7-11 7z',square:'M7 7h10v10H7z',dot:'M12 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12z',clock:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2',
next:'M9 5l7 7-7 7'};
const I=n=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${IP[n]}"/></svg>`;
