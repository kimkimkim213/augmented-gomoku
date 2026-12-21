'use strict';
// Only replace formerly duplicated card icons; retain the original monochrome renderer.
const augmentArt={
 A035:'<path d="m24 3 9 9-16 16-9-9Z M20 7l9 9M6 24c-6 7-3 10 1 9s5-4-1-9Z"/><path d="m12 19 5 5"/>',
 A036:'<path d="M12 3h12l4 9-4 10 6 10H6l6-10-4-10Z M12 3l5 10-5 9m12-19-5 10 5 9M10 28h16"/>',
 A039:'<path d="m5 31 3-12 10-4 10 4 3 12ZM18 15V6m-6 0h12M18 2v8M5 8l3 3m23-3-3 3"/><path d="m14 25 3 3 6-7"/>',
 A040:'<path d="M8 32V14a10 10 0 0 1 20 0v18ZM4 32h28M14 12l8 8m0-8-8 8"/><path d="m10 26 6-2 4 3 6-2"/>',
 A044:'<circle cx="9" cy="18" r="6"/><circle cx="27" cy="18" r="6"/><path d="M15 16h6m-6 4h6M5 6h26m-4-3 4 3-4 3"/>',
 A046:'<path d="M18 2v32" stroke-dasharray="2 4"/><path d="m5 9 8 9-8 9Zm26 0-8 9 8 9Z"/><path d="M3 4h10M23 4h10M3 32h10m10 0h10"/>',
 A049:'<path d="M6 5v16a12 12 0 0 0 24 0V5h-8v16a4 4 0 0 1-8 0V5ZM6 12h8m8 0h8"/><path d="m3 1 2 2m28-2-2 2"/>',
 A050:'<circle cx="18" cy="18" r="8"/><path d="M2 12v12m32-12v12M5 18h7m12 0h7M8 14l4 4-4 4m20-8-4 4 4 4M9 3l18 30"/>',
 A051:'<circle cx="8" cy="12" r="5"/><circle cx="28" cy="24" r="5"/><path d="M16 8h15l-4-4m4 4-4 4M20 28H5l4-4m-4 4 4 4"/>',
 A053:'<path d="m18 3 12 5v10c0 8-12 15-12 15S6 26 6 18V8Z"/><path d="m11 17 5 5 9-10"/>',
 A055:'<path d="M4 13h28v19H4ZM10 13V7h16v6M4 21h28M15 19h6v5h-6Z"/><path d="m13 4 5-3 5 3"/>',
 A058:'<rect x="7" y="14" width="22" height="18" rx="3"/><path d="M18 14V7M10 7h16M12 3h12M20 18l-5 6h6l-4 5"/>',
 A059:'<circle cx="15" cy="22" r="10"/><path d="M15 12V7h8V3M12 18v8m6-8v8M27 12h7m-3-3 3 3-3 3"/>',
 A079:'<path d="M3 21a15 15 0 0 1 30 0ZM13 21v7a5 5 0 0 0 10 0v-7"/><circle cx="12" cy="13" r="3"/><circle cx="25" cy="16" r="2"/>',
 A099:'<path d="M28 15c-2-11-20-10-23 1-3 11 11 14 16 8s-2-10-6-6 1 6 3 3M8 24l-3 7m19-14 6 4 4-3M12 9l4-6 4 5"/><circle cx="25" cy="12" r="1"/>',

};
for(const [id,art] of Object.entries(augmentArt))if(id!=='A053')cardVisuals[id][2]=art;
