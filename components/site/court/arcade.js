// A pier seen from an imaginary arcade. The floor converges on the horizon.
const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
function arcade(dark) {
  const ink = dark ? '#86b3c1' : '#403964',
    stone = dark ? '#133448' : '#e6d8ba',
    sun = dark ? '#efb762' : '#ecaa47',
    shadow = dark ? '#0a1d2a' : '#7773a2';
  return `<svg viewBox="0 0 640 570" role="img" aria-label="An imagined arcade opening onto Gabrio’s photograph of the East River">
<defs>
<pattern width="4" height="4" patternUnits="userSpaceOnUse" id="h"><path d="M0 4L4 0" stroke="${ink}" stroke-width=".65"/></pattern>
<pattern width="21" height="22" patternUnits="userSpaceOnUse" id="blocks"><rect x="1" y="1" width="19" height="20" rx="3" fill="${sun}" opacity=".66"/><path d="M4 16V4H17" fill="none" stroke="#ffeebe"/></pattern>
<filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".62" numOctaves="3" stitchTiles="stitch"/></filter>
</defs>
<rect width="640" height="570" fill="${stone}"/>
<path d="M0 0H640V570H0Z" fill="url(#h)" opacity=".3"/>
<image href="${dark ? '12-skyline-night' : '11-pilings'}-large.jpg" x="-22" y="4" width="688" height="450" preserveAspectRatio="xMidYMid slice"/>
<path fill="${stone}" fill-rule="evenodd" d="M0 0H640V450H0ZM115 450V253A205 205 0 0 1 525 253V450Z"/>
<path fill="${shadow}" d="M91 450V253A229 229 0 0 1 549 253V450H514V253A194 194 0 0 0 126 253V450Z"/>
<path fill="url(#h)" d="M91 450V253A229 229 0 0 1 549 253V450H514V253A194 194 0 0 0 126 253V450Z"/>
<g fill="none" stroke="${ink}" stroke-width=".85">
${repeat(10, (i) => `<path d="M${90 - i * 3} 450V253a${230 + i * 3} ${230 + i * 3} 0 0 1 ${460 + i * 6} 0V450"/>`)}
${repeat(29, (i) => {
  let t = (i * Math.PI) / 28;
  return `<path d="M${320 + 230 * Math.cos(t)} ${253 - 230 * Math.sin(t)}l${27 * Math.cos(t)} ${-27 * Math.sin(t)}"/>`;
})}
<path d="M0 252H126M514 252H640M0 245H125M515 245H640M0 443H126M514 443H640"/></g>
<path d="M0 255H60V450H0Z" fill="${dark ? 'url(#blocks)' : sun}"/>
<path d="M580 255H640V450H580Z" fill="${dark ? 'url(#blocks)' : 'url(#h)'}"/>
<path d="M0 450H640V570H0Z" fill="${dark ? '#1d3d50' : '#e9b869'}"/>
<path d="M0 450H126L405 570H0Z M514 450H640V507Z" fill="${shadow}"/>
<g fill="none" stroke="${ink}" stroke-width="1">
${repeat(19, (i) => `<path d="M${320 + (i - 9) * 42} 450L${320 + (i - 9) * 75} 570"/>`)}
${[450, 461, 475, 492, 513, 539, 569].map((y) => `<path d="M0 ${y}H640"/>`).join('')}
</g>
<g fill="none" stroke="${dark ? '#ffda93' : '#fff6e3'}" stroke-width="1.15"><circle cx="320" cy="250" r="142"/><path d="M320 70V424M152 250H488M177 326L320 108L463 326Z" stroke-dasharray="3 5"/></g>
<circle cx="${dark ? 234 : 406}" cy="137" r="15" fill="${sun}"/>
<rect width="640" height="570" filter="url(#grain)" opacity=".14" style="mix-blend-mode:multiply"/>
</svg>`;
}
// A small alphabet cut from a circle, a straight line and a bird's eye.
function marks(dark) {
  let c = dark
    ? ['#f8b650', '#accff8', '#ec7961', '#83c7a6', '#c7a3ea']
    : ['#163cb8', '#bc401f', '#d99e25', '#286b5a', '#7960aa'];
  return `<svg viewBox="0 0 456 152" role="img" aria-label="Coloured circles, twigs and birds in two rows">${repeat(
    12,
    (i) => {
      let k = (i + (dark ? 3 : 0)) % 6,
        a = c[i % 5],
        b = c[(i + 2) % 5];
      return `<g transform="translate(${38 + (i % 6) * 76},${38 + Math.floor(i / 6) * 76}) rotate(${i >= 6 && k !== 2 ? 180 : 0})" fill="${a}">
${
  [
    `<circle r="29" fill="none" stroke="${a}" stroke-width="4"/><path d="M0-30V30A30 30 0 0 0 0-30"/><circle r="8" fill="${b}"/>`,
    `<path d="M-2 32V-30H2V32M0-6Q-30-4-30-30Q0-29 0-6"/><path d="M0 17Q30 17 30-12Q0-12 0 17" fill="${b}"/>`,
    `<path d="M-32-15L5 4V-24Q27-25 24-5A25 25 0 0 1-25 0Z"/><path d="M21-16L35-9L22-6M-26-2H8Q-4 21-26-2" fill="${b}"/><circle cx="14" cy="-14" r="3" fill="var(--paper)"/><path d="M0 14V32M7 14V32" stroke="${a}" stroke-width="3"/>`,
    `<path d="M-32 28L0-32L32 28Z"/><circle cy="9" r="16" fill="${b}"/><circle cy="9" r="6" fill="var(--paper)"/>`,
    `<path d="M-29-28H26A28 28 0 0 1-29-28"/><path d="M-27 28H29A28 28 0 0 0-27 28" fill="${b}"/>`,
    `<g stroke="${a}" stroke-width="3">${repeat(12, (j) => `<path transform="rotate(${j * 30})" d="M0-13V-32"/>`)}</g><circle r="11" fill="${b}"/>`,
  ][k]
}</g>`;
    },
  )}</svg>`;
}

// A three-bay elevation. Each photograph keeps its own aspect ratio.
export function gallery(dark) {
  const ink = dark ? '#86b3c1' : '#403964',
    stone = dark ? '#133448' : '#e6d8ba',
    shadow = dark ? '#0a1d2a' : '#7773a2';
  const bay = (cx, photo, left) => `<g transform="translate(${cx} 0)">
 <rect x="-195" width="390" height="450" fill="${stone}"/>
 <clipPath id="bay${left ? 1 : 2}"><path d="M-142 450V253A142 142 0 0 1 142 253V450Z"/></clipPath>
 <path fill="${shadow}" d="M-168 450V253A168 168 0 0 1 168 253V450Z"/>
 <path fill="url(#h)" d="M-168 450V253A168 168 0 0 1 168 253V450Z"/>
 <image clip-path="url(#bay${left ? 1 : 2})" href="${photo}-large.jpg" preserveAspectRatio="xMidYMid slice" x="-143" y="109" width="286" height="343"/>
 <g fill="none" stroke="${ink}" stroke-width=".9">
 ${repeat(8, (i) => `<path d="M-${168 + 3 * i} 450V253a${168 + 3 * i} ${168 + 3 * i} 0 0 1 ${336 + 6 * i} 0V450"/>`)}
 ${repeat(23, (i) => {
   let t = (i * Math.PI) / 22;
   return `<path d="M${168 * Math.cos(t)} ${253 - 168 * Math.sin(t)}l${21 * Math.cos(t)} ${-21 * Math.sin(t)}"/>`;
 })}
 <path d="M-195 245H-142M142 245H195M-195 252H-142M142 252H195M-195 443H-142M142 443H195"/>
 <path d="M-195 25H195M-195 33H195M-195 41H195"/></g>
 <path d="M-195 255H-191V450H-195ZM191 255H195V450H191Z" fill="${dark ? 'url(#blocks)' : ink}"/></g>`;
  const wings =
    bay(-195, dark ? '01-broadway' : '08-fire-escapes', true) +
    bay(835, dark ? '07-rain' : '10-brooklyn-bridge', false);
  const result = arcade(dark)
    .replace('0 0 640 570', '-390 0 1420 570')
    .replace(
      'An imagined arcade opening onto Gabrio’s photograph of the East River',
      'New York through three arches, with the East River at the centre',
    )
    .replace(
      '<path d="M0 450H640V570H0Z"',
      wings + '<path d="M-390 450H1030V570H-390Z"',
    )
    .replace(
      'M0 450H126L405 570H0Z M514 450H640V507Z',
      'M-390 450H-337L-58 570H-390Z M-53 450H126L405 570H226Z M514 450H693L972 570H793Z M977 450H1030V473Z',
    )
    .replace(/M0 (450|461|475|492|513|539|569)H640/g, 'M-390 $1H1030')
    .replace(
      '<g fill="none" stroke="' + ink + '" stroke-width="1">',
      '<g fill="none" stroke="' +
        ink +
        '" stroke-width="1">' +
        repeat(8, (i) =>
          [1, -1]
            .map(
              (s) =>
                `<path d="M${320 + s * (10 + i) * 42} 450L${320 + s * (10 + i) * 75} 570"/>`,
            )
            .join(''),
        ),
    )
    .replace(
      '<rect width="640" height="570" filter',
      '<rect x="-390" width="1420" height="570" filter',
    );
  return result;
}
