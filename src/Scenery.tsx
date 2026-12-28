import { memo, useId } from 'react'

const colors = [
  [
    '#85c8d6',
    '#fff0cc',
    '#79bdc9',
    '#197e95',
    '#f8df99',
    '#6eacb2',
    '#399195',
    '#236675',
    '#174251',
    '#092e3e',
    '#e06640',
    '#cae4d9',
  ],
  [
    '#bb95ac',
    '#ffd9ae',
    '#ed9e83',
    '#985974',
    '#ffbd64',
    '#d38379',
    '#aa6076',
    '#774664',
    '#593354',
    '#371f40',
    '#a13b38',
    '#ffe2ca',
  ],
  [
    '#0f2444',
    '#627fac',
    '#456baa',
    '#192e57',
    '#ffe1a3',
    '#45608c',
    '#2a4c77',
    '#243e66',
    '#142948',
    '#08172f',
    '#c25644',
    '#9ddae7',
  ],
  [
    '#a4bcb2',
    '#f5efda',
    '#b7c9bd',
    '#6d9689',
    '#de8666',
    '#9eafa0',
    '#73978c',
    '#46766e',
    '#355953',
    '#213e3d',
    '#9e5140',
    '#e1e9dc',
  ],
]
const rand = (seed: number) => Math.abs(Math.sin(12.9898 * seed + 3.7) * 43758.5453) % 1
function Coast({ n, small = false }: { n: number; small?: boolean }) {
  const [sky, haze, foam, water, sun, far, mid, ridge, deep, ink, red, shine] = colors[n]
  const id = useId().replace(/[^a-z0-9]/gi, '')
  const fill = (s: string) => 'url(#' + id + s + ')'
  const dusk = n === 1,
    night = n === 2,
    mist = n === 3
  const light = night ? '#f7e3a8' : '#fff8dc'
  const sunX = mist ? 700 : dusk ? 750 : 716,
    sunY = night ? 64 : 87
  const tree = (x: number, y: number, h: number, k: number, col: string) => (
    <g key={k} transform={'translate(' + x + ' ' + y + ') scale(' + h / 50 + ')'} fill={col}>
      <path d="M-1 2v-42h2L2 2z" />
      <path d="m0-50-4 12 2-1-6 10 4-1-6 10 5-2-9 14 8-2-8 7 14-3 14 3-7-9 5 2-6-12 5 2-6-11 3 2-5-11 2 2z" />
    </g>
  )
  return (
    <svg
      className="art"
      viewBox={small ? '580 0 470 251' : '0 0 1200 251'}
      preserveAspectRatio={small ? 'xMidYMid slice' : 'xMaxYMid slice'}
      aria-hidden
    >
      <defs>
        <linearGradient id={id + 'sky'} x2="0" y2="1">
          <stop stopColor={sky} />
          <stop offset="1" stopColor={haze} />
        </linearGradient>
        <linearGradient id={id + 'sea'} x2=".1" y2="1">
          <stop stopColor={foam} />
          <stop offset="1" stopColor={water} />
        </linearGradient>
        <linearGradient id={id + 'fade'}>
          <stop stopColor="var(--paper)" />
          <stop offset=".23" stopColor="var(--paper)" stopOpacity=".96" />
          <stop offset=".43" stopColor="var(--paper)" stopOpacity=".72" />
          <stop offset=".61" stopColor="var(--paper)" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={id + 'beam'}>
          <stop stopColor="#ffedb2" stopOpacity="0" />
          <stop offset="1" stopColor="#fff3be" stopOpacity=".63" />
        </linearGradient>
        <radialGradient id={id + 'halo'}>
          <stop stopColor={sun} stopOpacity=".86" />
          <stop offset="1" stopColor={sun} stopOpacity="0" />
        </radialGradient>
        <filter id={id + 'paper'}>
          <feTurbulence type="fractalNoise" baseFrequency=".58" numOctaves="3" stitchTiles="stitch" />
        </filter>
      </defs>
      <path fill={fill('sky')} d="M0 0H1200v157H0z" />
      {night && (
        <g fill="#fff8dc">
          {Array.from({ length: 95 }, (_, i) => (
            <circle
              key={i}
              cx={450 + rand(i) * 750}
              cy={rand(i + 133) * 120}
              r={0.3 + rand(i + 1) * 0.8}
              opacity={0.3 + rand(255 + i) * 0.7}
            />
          ))}
          <path d="M632 40h5l1-6 1 6h5l-5 1-1 6-1-6ZM994 27h5l1-6 1 6h5l-5 1-1 6-1-6Z" />
          <path className="shoot" d="M815 7 775 35 814 9Z" />
        </g>
      )}
      <circle cx={sunX} cy={sunY} r="144" fill={fill('halo')} opacity={night ? 0.23 : 0.87} />
      <circle cx={sunX} cy={sunY} r={mist ? 21 : night ? 27 : 34} fill={mist ? sun : light} />
      <g opacity={night ? 0.17 : 0.76} fill={night ? '#a1c4f3' : '#fffaec'}>
        <path d="M446 72q30-10 44-6 4-7 16-6 32-29 56 4 22-7 32 5l69 4-203 1zm125 10 96-1-31 3h-48zM924 46l36-6q14-11 26-4 7-14 24-12 23-9 37 14 18-4 35 5l49 4zM752 103l22-3q7-7 18-5 19-20 45 0l59 6zM592 108l112-2 55 3-106 1zM475 86h91l-35 2zM1012 54l62-2-23 4z" />
      </g>
      <path
        fill={far}
        opacity=".67"
        d="M0 150V83l256-7 68 8 92-14 38 22 51-7 56 19 37-6 28 11 26 2 50 21 25-3 41-16 18 4 50-30 25-5 71 38 33-7 105-44 62 13 68-20v115z"
      />
      {mist && (
        <path
          fill={mid}
          opacity=".54"
          d="M485 145l97-51 13-25 11-4 6-26 13-4 29 76 21 5 34 28 59-38 25-60 11 8 8 33 13 3 19 31 198 10v20H485z"
        />
      )}
      <path
        fill={mid}
        opacity=".82"
        d="M0 125l416-21 35 5 29-13 38 24 55-9 55 13 28 1 28 18 47-6 34-13 24-2 58-14 48 1 77-13 26 6 60-25 34 19 108-37v110H0z"
      />
      <path
        fill={ridge}
        d="M0 119l348-11 130 25 41-10 23 6 73 8 41 11 144-7 57-26 65 16 81-27 37 13 77-30 50 8 33-15v82H0z"
      />
      <path fill={fill('sea')} d="M0 146h1200v105H0z" />
      <g className="reflection" fill={light}>
        {Array.from({ length: 68 }, (_, i) => {
          const y = 149 + rand(i + 80) * 96,
            w = rand(i + 41) * (y - 43) * 0.28
          return (
            <rect
              key={i}
              x={sunX + (rand(i) - 0.5) * (y - 110) - w / 2}
              y={y}
              width={w}
              height={0.35 + rand(i + 20) * 1.45}
              rx="1"
              opacity={0.23 + rand(i + 5) * 0.66}
            />
          )
        })}
      </g>
      <g fill={shine}>
        {Array.from({ length: 53 }, (_, i) => (
          <rect
            key={i}
            x={340 + rand(i + 20) * 645}
            y={149 + rand(i + 425) * 102}
            height={0.4 + rand(i) * 1.1}
            width={6 + rand(i + 20) * 57}
            opacity={0.12 + rand(i) * 0.55}
          />
        ))}
      </g>
      <path d="M0 130l380-21 94 13 44 19 61 9 26 5-115 2 55 9-24 5 42 15 39 3 26 8-621 13Z" fill={deep} />
      <g transform="translate(667 184)" className="sail">
        <path d="M-17 0h33l-6 4H-11Z" fill={ink} />
        <path d="M0-30V-2h-14Q-5-12 0-30M2-25l10 23H2Z" fill={light} />
        <path d="M-13 6h25l-6 2h-13ZM-6 10H6l-2 1h-7Z" fill={shine} />
      </g>
      <path
        d="M1200 116l-43-19-50 32-42-3-57 26-68-10-67 4-28 11-9 8-44 14 38 7 11 12 31 8 20 15-14 15-60 3-45 12h427Z"
        fill={ridge}
      />
      <path d="M1200 155l-119-41-121 62-95 7 66 12-10 37-43 4-60 4-39 12h421Z" fill={deep} />
      {Array.from({ length: 24 }, (_, i) =>
        tree(985 + rand(i) * 213, 152 - rand(i) * 24, 22 + rand(i + 40) * 55, i, deep),
      )}
      <g transform="translate(902 149)">
        {night && <path d="M-2-90-310-126v74L-2-85z" fill={fill('beam')} />}
        <path d="M-16 1-8-73H8L16 1Z" fill={night ? '#c5cadd' : '#fff6dd'} />
        <path d="M2-73H8L16 1H5Z" fill={night ? '#79889e' : '#e4c6a1'} />
        <path d="M-12-46h24l2 13h-28ZM-9-70H9l2 12h-22Z" fill={red} />
        <path d="M-13-74h26v4h-26zM-8-93H8v18H-8zM-3-12h6V2h-6zM-1-55h3v6h-3zM-2-28h4v6h-4z" fill={ink} />
        <path d="M-6-91H6v11H-6Z" fill="#ffe494" />
        <path d="M-12-93 0-102 12-93Z" fill={red} />
        <path
          d="M0-108v6m-14 28v-6h28v6M0-92v12m-9 0v6m18-6v6"
          fill="none"
          stroke={ink}
          strokeWidth="1.5"
        />
        <path d="M15-15h47V6H15zM-47-10h28V4h-28z" fill={light} />
        <path d="m10-15 10-10h36l11 10Zm-61 5 7-7h20l8 7z" fill={red} />
        <path d="M22-10h5v6h-5zm13 0h5V4h-5zm13 0h5v6h-5zm-86 3h4v5h-4z" fill={ink} />
      </g>
      <path
        d="M842 154q38-15 90-5l36-4 79-18 89-6 64-29v69l-172 19-95-10-47 5-38-9-32 4Z"
        fill={night ? '#334d70' : dusk ? '#cc805d' : mist ? '#7b977b' : '#699869'}
      />
      <path d="M1200 131l-74-12-57 15-44 6-59 41-47 9-23 48-88 14h392Z" fill={ink} />
      <path
        d="M945 154q95-14 45 17-42 18-19 47l31-6q-48-17 18-48 33-19-75-10"
        fill={night ? '#547296' : '#dfb379'}
        opacity=".74"
      />
      {Array.from({ length: 16 }, (_, i) =>
        tree(1002 + rand(i) * 200, 217 - rand(i) * 49, 60 + rand(i + 157) * 124, i, ink),
      )}
      {Array.from({ length: 12 }, (_, i) =>
        tree(450 + rand(i) * 121, 260, 20 + rand(i + 40) * 58, i, deep),
      )}
      <g
        className="flock"
        fill="none"
        stroke={night ? shine : deep}
        strokeLinecap="round"
        strokeWidth="1.8"
      >
        <path d="M638 45q6-1 9 4 2-6 9-7m-59-12q9 1 12 7 3-8 12-8m146 29q5-1 7 4 2-6 7-6M661 65q4-1 6 3 3-4 6-4" />
      </g>
      <path
        d="M0 0H1200V251H0Z"
        filter={fill('paper')}
        opacity=".106"
        style={{ mixBlendMode: 'multiply' }}
      />
      {!small && <path fill={fill('fade')} d="M0 0H1200V251H0Z" />}
    </svg>
  )
}
export const Scenery = memo(Coast)
