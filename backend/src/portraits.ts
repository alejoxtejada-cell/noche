import fs from 'fs'
import path from 'path'
import { Resvg } from '@resvg/resvg-js'

export type Hair = 'long' | 'bob' | 'crop' | 'curly' | 'pony' | 'buzz' | 'pixie' | 'side'

export type PortraitSpec = {
  file: string
  skin: string
  shadow: string
  hair: string
  hairStyle: Hair
  bg1: string
  bg2: string
  spot: string
  cloth: string
  lip: string
  blush: string
  beard?: boolean
  glasses?: boolean
  hoop?: boolean
  smile?: boolean
  freckles?: boolean
  faceRx?: number
  faceRy?: number
}

export const PORTRAITS: PortraitSpec[] = [
  {
    file: 'lucia.png',
    skin: '#E7B48F',
    shadow: '#C98462',
    hair: '#2A160F',
    hairStyle: 'long',
    bg1: '#241820',
    bg2: '#6A2E45',
    spot: '#E7FF4A',
    cloth: '#1B1A19',
    lip: '#A84B55',
    blush: '#E39A8A',
    hoop: true,
    smile: true,
    faceRx: 146,
    faceRy: 178,
  },
  {
    file: 'lucia-2.png',
    skin: '#E7B48F',
    shadow: '#C98462',
    hair: '#2A160F',
    hairStyle: 'long',
    bg1: '#1A2430',
    bg2: '#3E4E68',
    spot: '#F3C9A5',
    cloth: '#6E2438',
    lip: '#A84B55',
    blush: '#E39A8A',
    hoop: true,
    smile: false,
  },
  {
    file: 'mateo.png',
    skin: '#C98862',
    shadow: '#A86A45',
    hair: '#1A120E',
    hairStyle: 'crop',
    bg1: '#121814',
    bg2: '#1E3A32',
    spot: '#D7B56D',
    cloth: '#101010',
    lip: '#9A5A48',
    blush: '#D18A72',
    beard: true,
    smile: false,
    faceRx: 156,
    faceRy: 176,
  },
  {
    file: 'mateo-2.png',
    skin: '#C98862',
    shadow: '#A86A45',
    hair: '#1A120E',
    hairStyle: 'crop',
    bg1: '#201610',
    bg2: '#5A3424',
    spot: '#E7FF4A',
    cloth: '#243044',
    lip: '#9A5A48',
    blush: '#D18A72',
    beard: true,
    smile: true,
  },
  {
    file: 'camila.png',
    skin: '#F0C7A4',
    shadow: '#D29A78',
    hair: '#111111',
    hairStyle: 'bob',
    bg1: '#1A1020',
    bg2: '#4A2048',
    spot: '#F0B4C8',
    cloth: '#111111',
    lip: '#C45B6A',
    blush: '#F0A8A0',
    hoop: true,
    smile: true,
    faceRx: 150,
    faceRy: 170,
  },
  {
    file: 'diego.png',
    skin: '#8D552F',
    shadow: '#6C3E22',
    hair: '#140E0C',
    hairStyle: 'curly',
    bg1: '#101820',
    bg2: '#24344A',
    spot: '#7EB6FF',
    cloth: '#1C2838',
    lip: '#7A4636',
    blush: '#A86A50',
    beard: true,
    smile: true,
    faceRx: 160,
    faceRy: 180,
  },
  {
    file: 'renata.png',
    skin: '#D9A57C',
    shadow: '#B97C58',
    hair: '#3B2418',
    hairStyle: 'pony',
    bg1: '#241418',
    bg2: '#7A3040',
    spot: '#FFD0A8',
    cloth: '#F4EFE6',
    lip: '#B64E5C',
    blush: '#E7A090',
    smile: true,
    freckles: true,
    faceRx: 142,
    faceRy: 174,
  },
  {
    file: 'alonso.png',
    skin: '#E0B08A',
    shadow: '#C48A64',
    hair: '#24160F',
    hairStyle: 'side',
    bg1: '#161616',
    bg2: '#3A342C',
    spot: '#E7FF4A',
    cloth: '#F7F4EE',
    lip: '#B07060',
    blush: '#E2A48E',
    smile: false,
    faceRx: 152,
    faceRy: 178,
  },
  {
    file: 'sofia.png',
    skin: '#F2D2B8',
    shadow: '#E0B498',
    hair: '#5C3318',
    hairStyle: 'pixie',
    bg1: '#102024',
    bg2: '#1C4A48',
    spot: '#E7FF4A',
    cloth: '#0E2E2A',
    lip: '#C47878',
    blush: '#F0B0A4',
    smile: true,
    faceRx: 144,
    faceRy: 168,
  },
  {
    file: 'kenji.png',
    skin: '#E6C2A2',
    shadow: '#C99678',
    hair: '#1C140F',
    hairStyle: 'side',
    bg1: '#14182A',
    bg2: '#2A2658',
    spot: '#C9B6FF',
    cloth: '#121212',
    lip: '#B87870',
    blush: '#E4AA98',
    glasses: true,
    smile: false,
    faceRx: 150,
    faceRy: 172,
  },
  {
    file: 'andrea.png',
    skin: '#C47A56',
    shadow: '#A25E3E',
    hair: '#1A0E0C',
    hairStyle: 'long',
    bg1: '#10202C',
    bg2: '#1E4A62',
    spot: '#F2D7A2',
    cloth: '#123040',
    lip: '#A25058',
    blush: '#D48A78',
    hoop: true,
    smile: false,
  },
  {
    file: 'luis.png',
    skin: '#A86B45',
    shadow: '#865232',
    hair: '#16120F',
    hairStyle: 'buzz',
    bg1: '#1A140E',
    bg2: '#4A3820',
    spot: '#E7C56A',
    cloth: '#221C18',
    lip: '#8E5644',
    blush: '#C48468',
    beard: true,
    smile: false,
    faceRx: 158,
    faceRy: 176,
  },
  {
    file: 'ejemplo.png',
    skin: '#E4B894',
    shadow: '#C89070',
    hair: '#241810',
    hairStyle: 'bob',
    bg1: '#201818',
    bg2: '#5C4030',
    spot: '#E7FF4A',
    cloth: '#1A1A1A',
    lip: '#B86A68',
    blush: '#E8A898',
    smile: true,
    faceRx: 148,
    faceRy: 174,
  },
]

function hairBack(style: Hair, color: string): string {
  switch (style) {
    case 'long':
      return `<path d="M180 470 C150 620 140 860 210 1040 L590 1040 C680 840 670 600 620 460 C560 360 250 340 180 470Z" fill="${color}"/>`
    case 'bob':
      return `<path d="M210 430 C170 560 190 760 250 820 L550 820 C630 740 650 540 590 420 C520 330 280 330 210 430Z" fill="${color}"/>`
    case 'curly':
      return `<g fill="${color}">
        <circle cx="230" cy="430" r="78"/><circle cx="300" cy="360" r="86"/><circle cx="400" cy="330" r="96"/>
        <circle cx="510" cy="360" r="88"/><circle cx="575" cy="440" r="76"/><circle cx="210" cy="520" r="70"/>
        <circle cx="600" cy="530" r="68"/><circle cx="250" cy="600" r="54"/><circle cx="560" cy="610" r="52"/>
      </g>`
    case 'pony':
      return `<path d="M230 460 C200 560 250 700 360 760 L470 760 C560 680 600 540 560 430 C500 340 300 340 230 460Z" fill="${color}"/>
        <path d="M470 250 C520 180 610 190 640 280 C680 400 600 520 540 560 C520 400 500 300 470 250Z" fill="${color}"/>`
    case 'pixie':
      return `<path d="M240 470 C220 390 280 320 400 312 C540 320 590 400 570 490 C590 430 540 350 400 338 C300 346 250 410 240 470Z" fill="${color}"/>`
    case 'crop':
      return `<path d="M235 455 C220 360 300 300 400 296 C530 300 600 370 575 470 C590 390 520 318 400 314 C300 318 250 390 235 455Z" fill="${color}"/>`
    case 'buzz':
      return `<path d="M250 470 C250 370 310 320 400 316 C500 320 560 380 555 475 C540 390 480 350 400 348 C320 350 270 400 250 470Z" fill="${color}" opacity="0.95"/>`
    case 'side':
      return `<path d="M230 480 C200 360 300 300 430 300 C560 304 610 380 580 470 C600 390 520 322 400 318 C300 322 250 400 230 480Z" fill="${color}"/>
        <path d="M250 430 C280 360 360 340 430 360 C360 390 300 430 270 470 C250 450 240 440 250 430Z" fill="${color}"/>`
    default:
      return ''
  }
}

function hairFront(style: Hair, color: string): string {
  switch (style) {
    case 'long':
      return `<path d="M250 470 C270 360 330 330 400 328 C490 326 560 370 560 450 C520 390 470 400 430 430 C400 390 340 400 300 450 C280 420 260 450 250 470Z" fill="${color}"/>`
    case 'bob':
      return `<path d="M245 455 C270 350 340 318 410 322 C500 326 575 380 565 455 C520 390 470 410 430 445 C390 400 330 400 290 450 C270 420 255 440 245 455Z" fill="${color}"/>`
    case 'pony':
      return `<path d="M255 450 C290 340 350 318 400 320 C470 324 540 370 548 440 C500 380 450 400 410 436 C370 390 320 395 285 450 C270 420 260 440 255 450Z" fill="${color}"/>`
    case 'pixie':
      return `<path d="M270 450 C300 360 360 334 430 348 C390 370 350 390 330 450 C310 400 290 420 270 450Z" fill="${color}"/>`
    case 'crop':
      return `<path d="M255 445 C290 350 350 318 400 316 C470 318 545 360 555 440 C500 375 450 395 410 430 C370 385 320 390 290 445 C275 415 262 430 255 445Z" fill="${color}"/>`
    case 'side':
      return `<path d="M245 455 C280 345 360 318 455 330 C400 360 350 385 325 455 C300 400 270 420 245 455Z" fill="${color}"/>`
    case 'curly':
      return `<circle cx="330" cy="390" r="36" fill="${color}"/><circle cx="400" cy="365" r="34" fill="${color}"/><circle cx="470" cy="388" r="32" fill="${color}"/>`
    default:
      return ''
  }
}

export function portraitSvg(spec: PortraitSpec): string {
  const rx = spec.faceRx ?? 150
  const ry = spec.faceRy ?? 176
  const mouth = spec.smile
    ? `M340 615 Q400 668 460 615`
    : `M348 628 Q400 646 452 628`
  const freckles = spec.freckles
    ? `<g fill="${spec.shadow}" opacity="0.55">
        <circle cx="338" cy="560" r="2.2"/><circle cx="352" cy="572" r="1.8"/><circle cx="328" cy="578" r="1.6"/>
        <circle cx="462" cy="562" r="2"/><circle cx="476" cy="574" r="1.7"/><circle cx="448" cy="580" r="1.5"/>
      </g>`
    : ''
  const beard = spec.beard
    ? `<path d="M300 610 C310 760 490 760 500 610 C470 690 400 720 330 680 C320 660 305 640 300 610Z" fill="${spec.hair}" opacity="0.92"/>`
    : ''
  const glasses = spec.glasses
    ? `<g fill="none" stroke="#F4EFE6" stroke-width="6">
        <rect x="292" y="500" width="86" height="58" rx="16"/>
        <rect x="422" y="500" width="86" height="58" rx="16"/>
        <path d="M378 528 H422"/>
      </g>`
    : ''
  const hoop = spec.hoop
    ? `<circle cx="248" cy="560" r="16" fill="none" stroke="#E7C56A" stroke-width="5"/>`
    : ''

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1040" viewBox="0 0 800 1040">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${spec.bg1}"/>
      <stop offset="1" stop-color="${spec.bg2}"/>
    </linearGradient>
    <radialGradient id="spot" cx="50%" cy="38%" r="55%">
      <stop offset="0" stop-color="${spec.spot}" stop-opacity="0.55"/>
      <stop offset="1" stop-color="${spec.spot}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="skin" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${spec.skin}"/>
      <stop offset="1" stop-color="${spec.shadow}"/>
    </linearGradient>
  </defs>
  <rect width="800" height="1040" fill="url(#bg)"/>
  <circle cx="620" cy="180" r="220" fill="url(#spot)"/>
  <circle cx="140" cy="860" r="260" fill="${spec.spot}" opacity="0.08"/>
  ${hairBack(spec.hairStyle, spec.hair)}
  <ellipse cx="400" cy="980" rx="290" ry="210" fill="${spec.cloth}"/>
  <path d="M330 980 C300 860 500 860 470 980 Z" fill="${spec.cloth}" opacity="0.001"/>
  <rect x="352" y="690" width="96" height="150" rx="42" fill="url(#skin)"/>
  <ellipse cx="252" cy="545" rx="28" ry="36" fill="${spec.shadow}"/>
  <ellipse cx="548" cy="545" rx="28" ry="36" fill="${spec.shadow}"/>
  <ellipse cx="400" cy="520" rx="${rx}" ry="${ry}" fill="url(#skin)"/>
  <ellipse cx="400" cy="575" rx="${rx * 0.72}" ry="${ry * 0.48}" fill="${spec.skin}" opacity="0.35"/>
  <ellipse cx="338" cy="600" rx="36" ry="18" fill="${spec.blush}" opacity="0.35"/>
  <ellipse cx="466" cy="600" rx="36" ry="18" fill="${spec.blush}" opacity="0.35"/>
  ${beard}
  <g>
    <ellipse cx="338" cy="525" rx="28" ry="16" fill="#F7F3EE"/>
    <ellipse cx="462" cy="525" rx="28" ry="16" fill="#F7F3EE"/>
    <circle cx="344" cy="526" r="8.5" fill="#2A211C"/>
    <circle cx="468" cy="526" r="8.5" fill="#2A211C"/>
    <circle cx="347" cy="523" r="3" fill="#F7F3EE"/>
    <circle cx="471" cy="523" r="3" fill="#F7F3EE"/>
  </g>
  <path d="M300 492 Q338 476 372 494" fill="none" stroke="${spec.hair}" stroke-width="7" stroke-linecap="round"/>
  <path d="M428 494 Q462 476 500 494" fill="none" stroke="${spec.hair}" stroke-width="7" stroke-linecap="round"/>
  <path d="M400 530 C392 575 386 590 400 608 C414 590 408 575 400 530" fill="none" stroke="${spec.shadow}" stroke-width="5" stroke-linecap="round"/>
  <path d="${mouth}" fill="none" stroke="${spec.lip}" stroke-width="7" stroke-linecap="round"/>
  ${spec.smile ? `<path d="M355 622 Q400 650 445 622" fill="${spec.lip}" opacity="0.85"/>` : ''}
  ${freckles}
  ${glasses}
  ${hoop}
  ${hairFront(spec.hairStyle, spec.hair)}
</svg>`
}

export function writePortraits(dir: string) {
  fs.mkdirSync(dir, { recursive: true })
  for (const spec of PORTRAITS) {
    const svg = portraitSvg(spec)
    const png = new Resvg(svg, { fitTo: { mode: 'width', value: 800 } }).render().asPng()
    fs.writeFileSync(path.join(dir, spec.file), png)
  }
}

if (require.main === module) {
  const dir = path.resolve(__dirname, '..', 'uploads', 'seed')
  writePortraits(dir)
  console.log(`Retratos en ${dir}`)
}
