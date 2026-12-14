// A layered alpine panorama. The fixed seed keeps the tree line stable across renders.
function ridge(x0: number, x1: number, y: (x: number) => number, height: number, color: string) {
  const count = Math.ceil((x1 - x0) / 4)
  return (
    <g fill={color}>
      {Array.from({ length: count }, (_, i) => {
        const x = x0 + i * 4
        const random = Math.sin(i * 148.1 + x0) * 0.5 + 0.5
        const size = height * (0.28 + random * 0.72)
        return (
          <use
            href="#fir"
            key={i}
            transform={`translate(${x} ${y(x) + 4}) scale(${size / 110} ${size / 100})`}
          />
        )
      })}
    </g>
  )
}

export function Landscape() {
  return (
    <svg
      aria-hidden="true"
      className="absolute inset-0 size-full"
      viewBox="0 0 660 180"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <linearGradient id="sky" x2="0.25" y2="1">
          <stop stopColor="#4546a6" />
          <stop offset=".35" stopColor="#8a76dc" />
          <stop offset=".65" stopColor="#fc9e9d" />
          <stop offset=".87" stopColor="#ffcb84" />
        </linearGradient>
        <radialGradient id="haze">
          <stop stopColor="#ffce8d" />
          <stop offset="1" stopColor="#ff9c87" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="shade">
          <stop stopColor="#181e57" stopOpacity=".89" />
          <stop offset=".37" stopColor="#22205d" stopOpacity=".56" />
          <stop offset=".7" stopColor="#2b2465" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="lake" x2="1" y2="0">
          <stop stopColor="#504aa7" />
          <stop offset=".68" stopColor="#ce99d2" />
          <stop offset=".75" stopColor="#ffbc97" />
          <stop offset="1" stopColor="#836bcb" />
        </linearGradient>
        <path
          id="fir"
          d="M0-100 -5-79 -3-81 -9-67 -6-68 -13-55 -8-57 -16-43 -10-46 -20-30 -12-32 -23-15 -14-18 -24-3 -2-7 -2 0H2V-7L24-3 14-18 23-15 12-32 20-30 10-46 16-43 8-57 13-55 6-68 9-67 3-81 5-79Z"
        />
      </defs>
      <path fill="url(#sky)" d="M0 0h660v180H0z" />
      <ellipse cx="477" cy="91" rx="166" ry="99" fill="url(#haze)" />
      {Array.from({ length: 64 }, (_, i) => (
        <circle
          key={i}
          r={i % 5 === 0 ? 1 : 0.55}
          fill="#fff"
          opacity=".65"
          cx={(i * 197) % 660}
          cy={(i * i * 113) % 68}
        />
      ))}
      <circle cx="486" cy="80" r="30" fill="#fff0bd" />
      <path
        fill="#ffcebf"
        opacity=".6"
        d="m302 51 58-4 18 1 30-7 22 1 23 3-25 1-9 3ZM502 66l40-6 17 1 26-4 22 6ZM342 70l59-5 28 2 24-1 18 4Z"
      />
      <path
        fill="#9e72ba"
        d="M0 80 280 58 325 82 348 78 397 99 422 94 447 105 480 89 486 90 514 79 532 94 553 66 612 50 660 85V162H0Z"
      />
      <path
        fill="#6e5bb2"
        d="M0 89 228 62 272 91 289 85 330 67 349 76 363 74 411 98 420 97 472 122 543 97 598 70 621 76 660 55V166H0Z"
      />
      <path
        fill="#51479b"
        d="M0 65 192 81 239 68 282 92 310 85 354 106 375 102 439 125 467 132 496 115 521 112 551 89 565 91 601 64 618 65 660 43V166H0Z"
      />
      <path
        fill="#393986"
        d="M0 105 276 99 310 115 347 112 410 131 455 138 520 125 593 95 660 88V161H0Z"
      />
      <path fill="url(#lake)" d="M310 137H660V180H310Z" />
      <path stroke="#ffd5af" strokeWidth="1.3" d="M469 140h33m-49 5h61m-36 6h26m-28 9h40m-53-6h26" />
      <path fill="#302e72" d="M0 81 310 111 416 142 472 148H0ZM512 144 660 91v58Z" />
      {ridge(230, 425, (x) => 109 + (x - 300) * 0.38, 23, '#302e72')}
      {ridge(510, 665, (x) => 145 - (x - 510) * 0.34, 26, '#302e72')}
      <path fill="#1d245d" d="M0 89 225 107 348 144 460 165H0ZM496 157 660 109V180Z" />
      {ridge(150, 392, (x) => 102 + (x - 215) * 0.33, 35, '#1d245d')}
      {ridge(531, 670, (x) => 153 - (x - 530) * 0.35, 45, '#1d245d')}
      <path fill="#12183e" d="M0 120 253 139 393 180H0ZM459 180 660 137V180Z" />
      {ridge(0, 370, (x) => 137 + (x - 220) * 0.26, 48, '#12183e')}
      {ridge(530, 670, (x) => 170 - (x - 530) * 0.25, 61, '#12183e')}
      <g fill="#101638">
        <use href="#fir" transform="translate(625 165) scale(1.1 1.24)" />
        <use href="#fir" transform="translate(592 165) scale(.65 .86)" />
        <use href="#fir" transform="translate(655 163) scale(1.1 1.5)" />
        <use href="#fir" transform="translate(35 148) scale(.9 1)" />
      </g>
      <path
        d="M374 36q5-1 9 4 3-6 10-7m9-10q4 0 6 3 3-4 7-5m-9 17q4-1 6 2 2-4 6-5"
        fill="none"
        stroke="#353267"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <path fill="url(#shade)" d="M0 0h660v180H0z" />
    </svg>
  )
}
