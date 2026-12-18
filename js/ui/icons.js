const paths={
inicio:'<path d="m3 10 9-7 9 7v10H6V10"/>',
torneos:'<path d="M8 3h8v6a4 4 0 0 1-8 0zM8 5H4v2a4 4 0 0 0 4 4m8-6h4v2a4 4 0 0 1-4 4m-4 2v5m-5 3h10"/>',
calendario:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/>',
resultados:'<path d="M4 20V10m6 10V4m6 16v-7m5 7H2"/>',
clasificaciones:'<path d="M3 20v-7h6v7m0 0V6h6v14m0 0v-9h6v9M2 21h20"/>',
eliminatorias:'<path d="M3 4h5v6H3m0 4h5v6H3m5-13h5v10H8m5-5h7"/>',
historico:'<path d="M3 12a9 9 0 1 0 3-7L3 8m0-5v5h5m4-1v6l4 2"/>'};
export function icon(name){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(paths[name]??paths.torneos)+'</svg>'}
