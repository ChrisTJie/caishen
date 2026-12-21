// Decorative lacquer cup, bamboo slips and auspicious clouds.
export function FortuneArt() {
  return (
    <svg className="fortune-art" aria-hidden="true" viewBox="0 0 440 340" fill="none">
      <defs>
        <linearGradient id="cup" x2="1" y2="0">
          <stop stopColor="#6d100c" />
          <stop offset=".15" stopColor="#c82917" />
          <stop offset=".38" stopColor="#fc5630" />
          <stop offset=".68" stopColor="#bc2117" />
          <stop offset="1" stopColor="#630b12" />
        </linearGradient>
        <linearGradient id="leaf">
          <stop stopColor="#b7651b" />
          <stop offset=".26" stopColor="#fff1ab" />
          <stop offset=".58" stopColor="#ecad4a" />
          <stop offset=".85" stopColor="#ffe29a" />
          <stop offset="1" stopColor="#a45614" />
        </linearGradient>
        <linearGradient id="disc" x2="0" y2="1">
          <stop stopColor="#ffdc86" />
          <stop offset="1" stopColor="#e87821" stopOpacity=".18" />
        </linearGradient>
        <path
          id="luck-cloud"
          d="M0 28h105a7 7 0 0 0 0-14H88a14 14 0 0 0-26-6 20 20 0 0 0-35 9H0a5.5 5.5 0 0 0 0 11Z"
        />
        <path id="glint" d="M0-14 Q2-1 10 0 Q2 1 0 14Q-2 1-10 0Q-2-1 0-14" fill="#ffe693" />
        <g id="coin">
          <circle r="24" fill="#b4621b" cy="4" />
          <circle r="24" fill="url(#leaf)" stroke="#ffe5a1" strokeWidth="2" />
          <circle r="18" stroke="#b87229" strokeWidth="2" />
          <path d="M-7-7H7V7H-7Z" fill="#822216" stroke="#fff0a7" strokeWidth="2" />
        </g>
      </defs>
      <circle cx="220" cy="168" r="139" stroke="#fed17c" strokeOpacity=".52" />
      <circle cx="220" cy="168" r="130" fill="url(#disc)" />
      <circle
        cx="220"
        cy="168"
        r="149"
        stroke="#ffdd95"
        strokeWidth="5"
        strokeDasharray="1 7"
        opacity=".4"
      />
      {Array.from({ length: 40 }, (_, i) => (
        <path
          key={i}
          d="M220 45v30"
          transform={'rotate(' + i * 9 + ' 220 168)'}
          stroke="#fff3bc"
          opacity=".32"
        />
      ))}
      <g fill="#fbca79" stroke="#ffe5a2" strokeWidth="1.5">
        <use href="#luck-cloud" transform="translate(18 102) scale(1.1)" />
        <use href="#luck-cloud" transform="translate(312 60) scale(.82)" />
        <path d="M7 143h65m-31 7h52m231-57h99m-82 7h48" />
      </g>
      <path
        d="M-40 272 70 185l42 28 69-63 112 67 44-39 32 16 59-45 50 135Z"
        fill="#9a2516"
        opacity=".65"
      />
      <path
        d="M-40 272 70 185l42 28 69-63 112 67 44-39 32 16 59-45"
        stroke="#f3b758"
        opacity=".62"
      />
      <ellipse cx="221" cy="298" rx="148" ry="15" fill="#4a0809" opacity=".42" />
      <g transform="rotate(9 219 233)">
        <ellipse
          cx="219"
          cy="152"
          rx="86"
          ry="21"
          fill="#5d0b0e"
          stroke="url(#leaf)"
          strokeWidth="7"
        />
        {[-30, 30, -20, 19, -10, 10, 0].map((angle, i) => {
          const y = [45, 51, 29, 32, 43, 48, 13][i];
          return (
            <g key={i} transform={'rotate(' + angle + ' 219 204)'}>
              <rect x="209" y={y + 2} width="24" height="150" rx="6" fill="#9d4918" />
              <rect
                x="207"
                y={y}
                width="23"
                height="150"
                rx="6"
                fill={i === 6 ? '#ffe6a5' : 'url(#leaf)'}
                stroke="#b76d25"
              />
              <rect x="207" y={y} width="23" height="22" rx="5" fill="#bf2116" stroke="#ffce6f" />
              <path d={'M207 ' + (y + 18) + 'h23m-23 7h23'} stroke="#ffde8d" strokeWidth="3" />
              <text
                x="218.5"
                y={y + 46}
                fill="#9f2715"
                fontSize="15"
                fontWeight="bold"
                textAnchor="middle"
              >
                {['安', '喜', '財', '祥', '順', '吉', '福'][i]}
              </text>
              <path d={'M218 ' + (y + 55) + 'v44'} stroke="#bc6020" />
            </g>
          );
        })}
        <path
          d="M133 152q86 35 172 0l-17 130q-69 32-138 0Z"
          fill="url(#cup)"
          stroke="#f7b74e"
          strokeWidth="2"
        />
        <path d="M133 154q86 35 172 0M149 281q70 32 140 0" stroke="url(#leaf)" strokeWidth="11" />
        <path d="M135 167q84 34 168 0M148 268q71 32 142 0" stroke="#ffd47a" strokeWidth="2" />
        <g transform="translate(219 228)">
          <rect
            x="-35"
            y="-35"
            width="70"
            height="70"
            rx="6"
            transform="rotate(45)"
            fill="#9f1611"
            stroke="url(#leaf)"
            strokeWidth="4"
          />
          <text
            x="0"
            y="17"
            fontSize="47"
            textAnchor="middle"
            fontFamily="serif"
            fontWeight="bold"
            fill="#ffe49b"
          >
            福
          </text>
        </g>
      </g>
      <use href="#coin" transform="translate(88 220) rotate(-28) scale(.96 .8)" />
      <use href="#coin" transform="translate(348 138) rotate(35) scale(.78 .63)" />
      <use href="#coin" transform="translate(289 287) rotate(23) scale(1.05 .72)" />
      <use href="#coin" transform="translate(327 294) rotate(-20) scale(.8 .44)" />
      <g fill="#e9a347" stroke="#ffdc86" strokeWidth="2">
        <use href="#luck-cloud" transform="translate(15 254) scale(1.22)" />
        <use href="#luck-cloud" transform="translate(301 218) scale(1.18)" />
        <path d="M20 297h95m-43 10h66m170-47h93m-63 8h52" />
      </g>
      <use href="#glint" x="91" y="63" />
      <use href="#glint" x="314" y="191" />
      <use href="#glint" x="46" y="179" />
      <use href="#glint" x="388" y="172" />
      <use href="#glint" x="129" y="233" />
    </svg>
  );
}
