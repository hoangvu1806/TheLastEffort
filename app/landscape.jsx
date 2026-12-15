const pine =
  "M-1 0H1V-7L10-5 5-12 9-11 4-19 7-17 3-25 5-24 2-31 3-30 0-41 -3-29 -2-30 -5-23 -3-24 -7-16 -4-18 -9-10 -5-12 -10-5 -1-7Z";
function forest(x, y, w, n, scale, color, slope) {
  return (
    <g fill={color}>
      {Array.from({ length: n }, (_, i) => {
        const t = i / n,
          k = scale * (0.22 + 0.77 * Math.sin(i * 123.43 + 5) ** 2);
        return (
          <path
            key={i}
            d={pine}
            transform={`translate(${x + t * w} ${y + t * slope + 4 * Math.cos(i)}) scale(${k.toFixed(3)})`}
          />
        );
      })}
    </g>
  );
}
export default function Landscape() {
  return (
    <svg
      aria-hidden="true"
      className="scene"
      viewBox="0 0 820 280"
      fill="none"
      preserveAspectRatio="none"
    >
      <defs>
        <linearGradient id="sky" x2="0" y2="1">
          <stop stopColor="#c2beff" />
          <stop offset=".59" stopColor="#f4eaff" />
          <stop offset="1" stopColor="#f9e1ee" />
        </linearGradient>
        <linearGradient id="fade">
          <stop stopColor="#efedff" />
          <stop offset=".34" stopColor="#efedff" stopOpacity=".6" />
          <stop offset=".64" stopColor="#efedff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="peak" x2="0" y2="1">
          <stop stopColor="#8374df" />
          <stop offset="1" stopColor="#c6bcfa" />
        </linearGradient>
        <linearGradient id="ridge" x2="0" y2="1">
          <stop stopColor="#6756cf" />
          <stop offset="1" stopColor="#9283eb" />
        </linearGradient>
        <filter id="grain">
          <feTurbulence
            type="fractalNoise"
            baseFrequency=".58"
            numOctaves="3"
            stitchTiles="stitch"
          />
        </filter>
      </defs>
      <path fill="url(#sky)" d="M0 0H820V280H0Z" />
      <circle cx="625" cy="91" r="57" fill="#fff9e9" />
      <g fill="#fff" opacity=".65">
        <path d="M205 96q15-9 52-8 26-29 59-13 35-7 57 13l54 7Z" />
        <path d="M641 69q13-6 37-6 19-19 44-10 27-31 65-2l33 2v16Z" />
        <path d="M324 116q36-12 91-4l36 4Z" />
      </g>
      <path
        fill="#d3c9fc"
        d="M0 172 132 104l35 11 73-28 61 43 25-3 40 11 88-32 65 36 91-20 36-19 35 5 64-21 75 25v168H0Z"
      />
      <path
        fill="url(#peak)"
        d="M155 205 308 140l40 4 59-35 25 4 35-23 24-5 51-31 28 19 12 3 29 27 12 4 36 28 24 6 48 43 89 29v67H155Z"
      />
      <path
        fill="#f6f3ff"
        d="m345 146 62-37 25 4 35-23 24-5 51-31-21 36-17 6-6 13-6-7-47 42 16-27-13 7 7-10-31 9-14-5Z"
      />
      <path
        fill="#afa4f4"
        d="m542 54 28 19 12 3 29 27 12 4 36 28-48-15-38-30 8 19-28-26-2 22-13-18-29 33 12-30Z"
      />
      <path
        fill="#fff"
        opacity=".85"
        d="m542 54 28 19 12 3 29 27-38-22-5 4-15-15 2 13Z"
      />
      <path stroke="#584395" strokeWidth="2" d="M542 55V22" />
      <path fill="#ff704e" d="M543 22q10 5 26 2-9 9-26 10Z" />
      <path
        fill="#a89bed"
        d="M0 109 170 119l53 33 43-8 33 10 53 26 58 14 138-31 95-20 56-28 29-5 57-23 35 1v192H0Z"
      />
      <path
        fill="#8173df"
        d="M820 114 724 143l-70 12-57 15-58 10-93 31 86 16 288-13Z"
      />
      <path
        fill="url(#ridge)"
        d="M0 122 170 144l109 18 64 25 63 6 82 18 160 37 172 32H0Z"
      />
      <path
        fill="#5545b9"
        d="M820 144 741 176l-57 10-81 25-96 13-71 24-91 32h475Z"
      />
      {forest(640, 203, 180, 87, 0.52, "#5545b9", -53)}
      {forest(248, 166, 111, 42, 0.42, "#786ada", 30)}
      <path fill="#41349a" d="M0 213 Q210 183 435 228t188 22l197-32v62H0Z" />
      <path
        fill="#ded6ff"
        d="M385 280q42-24 120-34t62-18q-6-4-59-10t-12-16l60-15-48 15q-21 8 27 11 92 8 62 25-6 5-61 18t-63 24Z"
      />
      {forest(655, 267, 175, 43, 1.5, "#3e3295", -52)}
      <path fill="#302577" d="M573 280q116-16 247-88v88Z" />
      {forest(696, 252, 130, 21, 2.35, "#302577", -54)}
      {forest(755, 240, 82, 8, 3.15, "#302577", -32)}
      {forest(215, 256, 156, 24, 1.31, "#41349a", -14)}
      <path
        d="M363 61q6-1 10 5 2-7 11-9m-1-15q6-1 9 4 3-6 9-6m-65 36q5-1 8 3 2-5 7-6"
        stroke="#534798"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path filter="url(#grain)" opacity=".1" d="M0 0H820V280H0Z" />
      <path fill="url(#fade)" d="M0 0H820V280H0Z" />
    </svg>
  );
}
