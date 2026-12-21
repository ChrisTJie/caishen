import type { ReactNode } from 'react';

export function PageBanner({ title, children }: { title: string; children: ReactNode }) {
  return (
    <header className="page-banner">
      <div>
        <h2>{title}</h2>
        <p>{children}</p>
      </div>
      <svg aria-hidden="true" viewBox="0 0 420 150" fill="none" preserveAspectRatio="xMaxYMax meet">
        <defs>
          <linearGradient id="dawn" x2="0" y2="1">
            <stop stopColor="#ffe3a0" />
            <stop offset="1" stopColor="#e4852e" />
          </linearGradient>
        </defs>
        <circle cx="265" cy="88" r="62" stroke="#ffd587" opacity=".5" />
        <circle
          cx="265"
          cy="88"
          r="69"
          stroke="#ffd587"
          strokeWidth="4"
          strokeDasharray="1 6"
          opacity=".55"
        />
        <circle cx="265" cy="88" r="55" fill="url(#dawn)" />
        <path d="M42 150 157 72l30 16 32-23 55 35 68-55 84 52v58" fill="#bf4926" stroke="#e99e50" />
        <path
          d="M0 154 95 105l25 8 55-30 50 32 47-34 36 20 81-47 37 33v67"
          fill="#96241c"
          stroke="#f1ae59"
        />
        <path d="M94 154 215 99l40 19 43-21 32 10 72-29 30 12v66" fill="#66101a" stroke="#eda94b" />
        <g stroke="#ffda88" strokeLinecap="round">
          <path d="M80 61h139m-102 7h49m140-13h88m-72 7h29" />
          <path
            d="M111 54q-10-10 15-10a16 16 0 0 1 29-8q16-7 19 7h18q11 0 9 11Z M299 48q-4-7 10-7a11 11 0 0 1 20-6q13-3 14 6h21q8 0 7 7Z"
            fill="#ffd990"
          />
          <path d="M190 24v13m-5-6h10m167 94h10m-5-7v14M54 85h9m-4-5v10" />
        </g>
      </svg>
    </header>
  );
}
