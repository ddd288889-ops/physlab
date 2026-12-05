modules["icons.js"]=(()=>{
const paths = {
 orbit:'<ellipse cx="12" cy="12" rx="10" ry="5" transform="rotate(-26 12 12)"/><path d="M9 3.5c4-1 9 14 6 16.5"/><circle cx="12" cy="12" r="1.5"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',minus:'<path d="M5 12h14"/>',
 fit:'<path d="M8 3v5H3m13-5v5h5M3 16h5v5m13-5h-5v5"/>',
 signal:'<path d="M3 16v-5m6 8V6m6 11V8m6 6v-3"/>',
 atom:'<ellipse cx="12" cy="12" rx="10" ry="3.6" transform="rotate(-42 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="3.6" transform="rotate(42 12 12)"/><circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none"/>',
 layout:'<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M3 9h18M9 9v12"/>',
 library:'<rect x="3" y="4" width="4" height="16" rx="1"/><path d="M10 4h3v16h-3zM15 5l3-1 4 15-3 1z"/>',
 notebook:'<rect x="5" y="3" width="15" height="18" rx="2"/><path d="M3 7h4M3 12h4M3 17h4m3-9h6m-6 4h5"/>',
 graduation:'<path d="m2 9 10-5 10 5-10 5zM6 12v5q6 5 12 0v-5m4-3v7"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>',help:'<circle cx="12" cy="12" r="9"/><path d="M9.2 9.2a2.9 2.9 0 0 1 5.6.8c0 2-2.8 2.4-2.8 4m0 3h.01"/>',
 panel:'<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9 4v16"/>',chevronRight:'<path d="m9 5 7 7-7 7"/>',down:'<path d="m5 9 7 7 7-7"/>',arrowLeft:'<path d="M19 12H5m6-6-6 6 6 6"/>',
 book:'<path d="M12 6q-4-3-9-2v14q5-1 9 2 4-3 9-2V4q-5-1-9 2Zm0 0v14"/>',
 cube:'<path d="m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10"/>',expand:'<path d="M8 3H3v5m13-5h5v5M3 16v5h5m8 0h5v-5"/>',timer:'<circle cx="12" cy="14" r="7.5"/><path d="M12 6V3m-3 0h6m3 4 2-2m-8 6v4"/>',
 play:'<path d="M6 3.7c0-.7.8-1.1 1.4-.7l13 8.3a.9.9 0 0 1 0 1.4L7.4 21c-.6.4-1.4 0-1.4-.7z"/>',pause:'<rect x="5" y="4" width="4.5" height="16" rx="1"/><rect x="14" y="4" width="4.5" height="16" rx="1"/>',reset:'<path d="M3 5v5h5M3.6 10A8 8 0 1 1 5 17"/>',
 sliders:'<path d="M3 7h6m4 0h8M3 16h10m4 0h4"/><circle cx="11" cy="7" r="2"/><circle cx="15" cy="16" r="2"/>',
 grid:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18m6-18v18"/>',route:'<circle cx="5" cy="17" r="2"/><circle cx="19" cy="7" r="2"/><path d="M6.5 15.5C11 5 13 20 17.5 8.5" stroke-dasharray="2.5 2.5"/>',
 waveform:'<path d="M2 13h3l3-8 5 14 3-9 2 3h4"/>',activity:'<path d="M3 19V7m0 12h18M7 15l4-5 3 2 5-7"/>',plusCircle:'<circle cx="12" cy="12" r="8.5"/><path d="M12 8v8m-4-4h8"/>',
 mechanics:'<path d="M5 3h11m-5 0-4 13"/><circle cx="6" cy="18" r="3"/><path d="M13 6v8m3-5 3 6" stroke-dasharray="2 3"/>',
 bolt:'<path d="m14 2-10 12h7l-1 8 10-13h-7z"/>',optics:'<path d="M2 17 9 5l6 12zM18 5l4-2m-5 6 5-1m-4 5 4 1"/>',heat:'<path d="M10 13.5V5a2.5 2.5 0 0 1 5 0v8.5a5 5 0 1 1-5 0Z"/><path d="M12.5 10v7m5-10h3m-3 4h2"/>',ruler:'<path d="m3 15 12-12 6 6L9 21zM7 12l2 2m1-5 3 3m0-6 2 2"/>',
 close:'<path d="m5 5 14 14M19 5 5 19"/>',search:'<circle cx="10.5" cy="10.5" r="6.8"/><path d="m16 16 5 5"/>',download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',menu:'<path d="M3 6h18M3 12h18M3 18h18"/>',trash:'<path d="M3 6h18m-16 0 1 15h12l1-15M9 6V3h6v3m-5 4v7m4-7v7"/>',
 moon:'<path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11Z"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.2m0 14.6v2.2M4.9 4.9l1.6 1.6m11 11 1.6 1.6M2.5 12h2.2m14.6 0h2.2M4.9 19.1l1.6-1.6m11-11 1.6-1.6"/>',
 volume:'<path d="M11 5 6 9H3v6h3l5 4V5Zm4.5 3.5a5 5 0 0 1 0 7m3-9.5a8.5 8.5 0 0 1 0 12"/>',
 volumeOff:'<path d="M11 5 6 9H3v6h3l5 4V5Zm5.5 4.5 5 5m0-5-5 5"/>',
 vectors:'<path d="M4 19 19 4m0 0h-6m6 0v6M4 19h10m-10 0V9"/>',
 spark:'<path d="M12 3l1.9 5.6L19.5 10.5l-5.6 1.9L12 18l-1.9-5.6-5.6-1.9 5.6-1.9Z"/><path d="M19 3v3m-1.5-1.5h3M5 17v2.5M3.75 18.25h2.5"/>',
 poll:'<path d="M4 20h16M6 16v-5h3v5m3 0V7h3v9m3 0v-7h3v7"/>',
 pen:'<path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4 11.5-11.5Z"/><path d="m14 6 4 4"/>',
 freeze:'<path d="M12 3v18M3 12h18m-15-6 3 3-3 3m12-6-3 3 3 3M9 6l3 3 3-3M9 18l3-3 3 3"/>'
};
function icon(name){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(paths[name]||'')+'</svg>'}
function paintIcons(root=document){root.querySelectorAll('[data-icon]').forEach(el=>{el.innerHTML=icon(el.dataset.icon)})}

return {icon, paintIcons};
})();
