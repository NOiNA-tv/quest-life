// Pixel icons: Pixelarticons by Gerrit Halfmann, MIT licence, https://github.com/halfmage/pixelarticons
// (rain, drizzle and fog are ours, built from its cloud on the same 24-pixel grid)
const P = {
"clock": "<path d=\"M6 2h12v2H6zM2 6h2v12H2zm18 0h2v12h-2zm-2-2h2v2h-2zM4 4h2v2H4zm2 18h12v-2H6zm12-2h2v-2h-2zM4 20h2v-2H4zm7-14h2v7h-2zm2 7h2v2h-2zm2 2h2v2h-2z\"/>",
"sliders-horizontal": "<path d=\"M17 18h5v2h-5v2h-2v-6h2zm-4 2H2v-2h11zm-4-5H7v-2H2v-2h5V9h2zm13-2H11v-2h11zm-7-9h7v2h-7v2h-2V2h2zm-4 2H2V4h9z\"/>",
"calendar": "<path d=\"M5 4h14v2H5zm0 16h14v2H5zM3 10h2v10H3zm0-4h2v2H3zm16 0h2v2h-2zm0 4h2v10h-2zM3 8h18v2H3zm12-6h2v2h-2zM7 2h2v2H7z\"/>",
"pencil": "<path d=\"M4 16h2v2h2v2h2v2H2v-8h2zm8 4h-2v-2h2zm2-2h-2v-2h2zm-4-2H8v-2h2zm6 0h-2v-2h2zM6 14H4v-2h2zm6 0h-2v-2h2zm6 0h-2v-2h2zM8 12H6v-2h2zm6 0h-2v-2h2zm6 0h-2v-2h2zm-10-2H8V8h2zm8 0h-2V8h2zm4 0h-2V8h2zM12 8h-2V6h2zm4 0h-2V6h2zm4 0h-2V6h2zm-6-2h-2V4h2zm4 0h-2V4h2zm-2-2h-2V2h2z\"/>",
"check": "<path d=\"M10 18H8v-2h2zm-2-2H6v-2h2zm4-2v2h-2v-2zm-6 0H4v-2h2zm8 0h-2v-2h2zm2-2h-2v-2h2zm2-2h-2V8h2zm2-2h-2V6h2z\"/>",
"flag": "<g><path d=\"M4 2h2v20H4z\"/><path d=\"M4 4h16v2H4zm12 2h2v2h-2zm-2 2h2v2h-2zm2 2h2v2h-2zM4 12h16v2H4z\"/></g>",
"plus": "<path d=\"M13 11h7v2h-7v7h-2v-7H4v-2h7V4h2z\"/>",
"minus": "<path d=\"M4 11h16v2H4z\"/>",
"close": "<path d=\"M7 19H5v-2h2zm12 0h-2v-2h2zM9 15v2H7v-2zm8 2h-2v-2h2zm-6-2H9v-2h2zm4 0h-2v-2h2zm-2-2h-2v-2h2zm-2-2H9V9h2zm4 0h-2V9h2zM9 9H7V7h2zm8 0h-2V7h2zM7 7H5V5h2zm12 0h-2V5h2z\"/>",
"chevron-right": "<path d=\"M16 13v-2h-2v2zm-2-2V9h-2v2zm0 4v-2h-2v2zm-2-6V7h-2v2zm0 8v-2h-2v2zM10 7V5H8v2zm0 12v-2H8v2z\"/>",
"chevron-left": "<path d=\"M8 13v-2h2v2zm2-2V9h2v2zm0 4v-2h2v2zm2-6V7h2v2zm0 8v-2h2v2zm2-10V5h2v2zm0 12v-2h2v2z\"/>",
"text-align-right": "<path d=\"M2 5h20v2H2zm8 6h12v2H10zm-4 6h16v2H6z\"/>",
"calendar-2": "<path d=\"M5 4h14v2H5zm0 16h14v2H5zM3 10h2v10H3zm0-4h2v2H3zm16 0h2v2h-2zm0 4h2v10h-2zM3 8h18v2H3zm12-6h2v2h-2zM7 2h2v2H7zm0 10h2v2H7zm0 4h2v2H7zm4-4h2v2h-2zm0 4h2v2h-2zm4-4h2v2h-2z\"/>",
"bell": "<g><path d=\"M9 2h6v2H9zM7 4h2v2H7zm8 0h2v2h-2zM5 6h2v7H5zm12 0h2v7h-2zM3 13h2v4H3zm16 0h2v4h-2z\"/><path d=\"M3 15h18v2H3zm5 3h2v2H8zm6 0h2v2h-2zm-4 2h4v2h-4z\"/></g>",
"map-pin": "<path d=\"M7 2h10v2H7zM5 4h2v2H5zm14 0h-2v2h2zM7 17h2v2H7zm2 2h2v2H9zm6-2h2v2h-2zm-2 2h2v2h-2zm-2 2h2v2h-2zm-6-7h2v3H5zm12 0h2v3h-2zM3 6h2v8H3zm18 0h-2v8h2zM10 6h4v2h-4zM8 8h2v4H8zm2 4h4v2h-4zm4-4h2v4h-2z\"/>",
"video": "<path d=\"M20 17V7h2v10zm-2-2V9h2v6zM2 7h2v10H2zm14 0h2v10h-2zM4 5h12v2H4zm0 12h12v2H4z\"/>",
"users": "<path d=\"M5 2h6v2H5zm10 0h4v2h-4zM5 10h6v2H5zm10 0h4v2h-4zm4-6h2v6h-2zm-8 0h2v6h-2zM3 4h2v6H3zM0 18h2v4H0zm14 0h2v4h-2zm8 0h2v4h-2zM4 14h8v2H4zm12 0h4v2h-4zM2 16h2v2H2zm10 0h2v2h-2zm8 0h2v2h-2z\"/>",
"keyboard": "<path d=\"M21 21H3v-2h18zM3 19H1V5h2zm20 0h-2V5h2zm-5-2H6v-2h12zm-9-4H7v-2h2zm4 0h-2v-2h2zm4 0h-2v-2h2zM7 9H5V7h2zm4 0H9V7h2zm4 0h-2V7h2zm4 0h-2V7h2zm2-4H3V3h18z\"/>",
"smile": "<path d=\"M6 20h12v2H6zM6 2h12v2H6zm12 2h2v2h-2zM4 4h2v2H4zm0 14h2v2H4zm14 0h2v2h-2zM2 6h2v12H2zm18 0h2v12h-2zM7 13h2v2H7zm2 2h6v2H9zm6-2h2v2h-2zM8 8h2v2H8zm6 0h2v2h-2z\"/>",
"sparkles": "<g><path d=\"M11 1h2v4h-2zm0 22h2v-4h-2zM9 5h2v4H9zm0 14h2v-4H9zm4-14h2v4h-2zm0 14h2v-4h-2zM5 9h4v2H5zm14 0h-4v2h4zM1 11h4v2H1zm22 0h-4v2h4zM5 13h4v2H5zm14 0h-4v2h4zm0-12h2v6h-2z\"/><path d=\"M17 3h6v2h-6zM3 17h2v2H3zm-2 2h2v2H1zm2 2h2v2H3zm2-2h2v2H5z\"/></g>",
"undo": "<path d=\"M18 20h-6v-2h6zm2-2h-2v-8h2zm-10-4H8v-2H6v-2H4V8h2V6h2V4h2v4h8v2h-8z\"/>",
"trash": "<path d=\"M18 22H6v-2h12zM9 6h6V4h2v2h5v2h-2v12h-2V8H6v12H4V8H2V6h5V4h2zm6-2H9V2h6z\"/>",
"bus": "<path d=\"M4 15h6v2H4zm10 0h6v2h-6zM4 19h6v2H4zm10 0h6v2h-6zM0 7h2v10H0zm2-2h18v2H2zm20 4h2v8h-2zM2 11h20v2H2zm2 6h2v2H4zm4 0h8v2H8zm-6 0h2v2H2zm16 0h4v2h-4zm2-10h2v2h-2zm-6 0h2v4h-2zM7 7h2v4H7z\"/>",
"car": "<path d=\"M4 13h6v2H4zm10 0h6v2h-6zM4 17h6v2H4zm10 0h6v2h-6zM2 15h4v2H2zm6 0h8v2H8zm10 0h4v2h-4zm4-4h2v4h-2zm-6-4h2v2h-2zM4 5h12v2H4zm-4 6h2v4H0zm12-2h10v2H12zM2 7h2v4H2zm8 0h2v2h-2z\"/>",
"human": "<path d=\"M10 2h4v4h-4zM3 7h18v2H3zm6 2h2v7H9zm4 0h2v7h-2zm-4 7h2v6H9zm4 0h2v6h-2zm-2-2h2v2h-2z\"/>",
"book-open": "<path d=\"M2 3h9v2H2zM0 19h11v2H0zM13 3h9v2h-9zm0 16h11v2H13zM11 5h2v18h-2zM0 5h2v14H0zm22 0h2v14h-2zm-7 2h5v2h-5zm0 4h5v2h-5zm0 4h2v2h-2z\"/>",
"sun": "<path d=\"M13 22h-2v-3h2zm-6-3H5v-2h2zm12 0h-2v-2h2zm-4-2H9v-2h6zm-6-2H7V9h2zm8 0h-2V9h2zM5 13H2v-2h3zm17 0h-3v-2h3zm-7-4H9V7h6zM7 7H5V5h2zm12 0h-2V5h2zm-6-2h-2V2h2z\"/>",
"moon": "<path d=\"M18 22H8v-2h10zM8 20H6v-2h2zm12 0h-2v-2h2zM6 18H4v-2h2zm16 0h-2v-4h-2v-2h2v-2h2zM4 16H2V6h2zm14 0h-6v-2h6zm-6-2h-2v-2h2zm-2-2H8V6h2zM6 6H4V4h2zm8-2h-2v2h-2V4H6V2h8z\"/>",
"cloud": "<g><path d=\"M22 10h-4v2h4zm2 2h-2v6h2zm-2 6H2v2h20zM2 12H0v6h2zm2-2H2v2h2zm4-2H4v2h4zm8-4h-6v2h6zm-6 2H8v2h2zm0 4H8v2h2zm8-4h-2v2h2z\"/><path d=\"M20 8h-2v4h2zm-2 4h-2v2h2z\"/></g>",
"cloud-sun": "<path d=\"M14 22H4v-2h10zM4 20H2v-4h2zm12 0h-2v-4h2zm-6-2H8v-2h2zm-2-2H4v-2h4zm6 0h-2v-2h2zm-2-2H8v-2h4zm12-1h-4v-2h4zm-6-1h-2v-2h2zM8 10H6V8h2zm8 0h-2V8h2zm-2-2H8V6h6zM6 6H4V4h2zm14 0h-2V4h2zM4 4H2V2h2zm9 0h-2V0h2zm9 0h-2V2h2z\"/>",
"cloud-moon": "<path d=\"M14 22H4v-2h10zM4 20H2v-4h2zm12 0h-2v-4h2zm-6-2H8v-2h2zm-2-2H4v-2h4zm6 0h-2v-2h2zm6 0h-2v-2h2zm-8-2H8v-2h4zm10 0h-2v-4h-2V8h2V6h2zm-4-2h-4v-2h4zM8 10H6V6h2zm6 0h-2V6h2zm-4-4H8V4h2zm8-2h-2v2h-2V4h-4V2h8z\"/>",
"snowflake": "<path d=\"M13 24h-2v-2h2zm-2-2H9v-2H7v2H2v-5h2v3h3v-2h2v-2h2zm4-4h2v2h-2v2h-2v-6h2zm7 4h-5v-2h3v-3h2zM4 15H2v-2h6v2H6v2H4zm18 0h-2v2h-2v-2h-2v-2h6zM2 13H0v-2h2zm22 0h-2v-2h2zM6 9h2v2H2V9h2V7h2zm14 0h2v2h-6V9h2V7h2zm-9-1H9V6H7V4h2V2h2zm4-4h2V2h5v5h-2V4h-3v2h-2v2h-2V2h2zM7 4H4v3H2V2h5zm6-2h-2V0h2z\"/>",
"zap": "<path d=\"M4 13h8v6h2v2h-2v2h-2v-8H2v-4h2zm12 6h-2v-2h2zm2-2h-2v-2h2zm2-2h-2v-2h2zm-6-6h8v4h-2v-2h-8V5h-2V3h2V1h2zm-8 2H4V9h2zm2-2H6V7h2zm2-2H8V5h2z\"/>",
"rain": "<g transform=\"translate(0 -3)\"><g><path d=\"M22 10h-4v2h4zm2 2h-2v6h2zm-2 6H2v2h20zM2 12H0v6h2zm2-2H2v2h2zm4-2H4v2h4zm8-4h-6v2h6zm-6 2H8v2h2zm0 4H8v2h2zm8-4h-2v2h2z\"/><path d=\"M20 8h-2v4h2zm-2 4h-2v2h2z\"/></g></g><path d=\"M6 19h2v2H6zm-2 2h2v2H4zm8-2h2v2h-2zm-2 2h2v2h-2zm8-2h2v2h-2zm-2 2h2v2h-2z\"/>",
"drizzle": "<g transform=\"translate(0 -3)\"><g><path d=\"M22 10h-4v2h4zm2 2h-2v6h2zm-2 6H2v2h20zM2 12H0v6h2zm2-2H2v2h2zm4-2H4v2h4zm8-4h-6v2h6zm-6 2H8v2h2zm0 4H8v2h2zm8-4h-2v2h2z\"/><path d=\"M20 8h-2v4h2zm-2 4h-2v2h2z\"/></g></g><path d=\"M7 20h2v2H7zm8 0h2v2h-2z\"/>",
"fog": "<path d=\"M2 6h14v2H2zm16 0h4v2h-4zM6 11h16v2H6zM2 11h2v2H2zm0 5h10v2H2zm12 0h8v2h-8z\"/>"
};
export const px = (n, cls = '') => `<svg class="px${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" fill="currentColor" shape-rendering="crispEdges" aria-hidden="true">${P[n]}</svg>`;
/* the same icon as a CSS mask, for icons drawn by the stylesheet */
export const pxUrl = n => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" shape-rendering="crispEdges">${P[n]}</svg>`)}")`;
