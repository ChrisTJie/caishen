import { lazy, Suspense } from 'react';
import { useFortune } from '../../context/FortuneContext';
import { readingFor } from '../../lib/dailyFortune';
import { ChunkBoundary } from '../ui/ChunkBoundary';
import { ShareButton } from '../ui/ShareButton';

const DailyAlmanac = lazy(() => import('./DailyAlmanac'));

interface Props {
  onOpen: () => void;
  onShichen: () => void;
}

function FortuneSticks() {
  return (
    <svg aria-hidden="true" viewBox="0 0 100 112" className="w-20 shrink-0 sm:w-24">
      <circle
        cx="50"
        cy="55"
        r="44"
        fill="#ffd672"
        fillOpacity=".08"
        stroke="#dca65b"
        strokeOpacity=".45"
      />
      <circle cx="50" cy="55" r="40" fill="none" stroke="#dca65b" strokeDasharray="1 5" />
      {[-26, -14, -2, 12, 25].map((angle, i) => (
        <g key={angle} transform={'rotate(' + angle + ' 50 74)'}>
          <rect
            x="46"
            y={5 + (i % 3) * 6}
            width="8"
            height="72"
            rx="3"
            fill={i % 2 ? '#e6a247' : '#ffe29c'}
            stroke="#7e370c"
          />
          <path d={'M48 ' + (12 + (i % 3) * 6) + 'h4m-4 4h4'} stroke="#991b1b" strokeWidth="2" />
        </g>
      ))}
      <path
        d="M23 46 Q50 53 77 46 L71 99 Q50 108 29 99Z"
        fill="#ac231d"
        stroke="#ffda81"
        strokeWidth="2"
      />
      <path
        d="M24 52 Q50 59 76 52 M28 94 Q50 101 72 94"
        fill="none"
        stroke="#ffda81"
        strokeWidth="2"
      />
      <path d="M50 58 L68 76 50 94 32 76Z" fill="#ffe29c" />
      <text x="50" y="83" textAnchor="middle" fill="#8c1411" fontSize="19" fontWeight="900">
        福
      </text>
    </svg>
  );
}

export function DailyFortune({ onOpen, onShichen }: Props) {
  const { today, entries, poem, temporary } = useFortune();
  const reading = readingFor(today);
  const past = entries.filter((entry) => entry.date < today);
  return (
    <section
      aria-labelledby="daily-heading"
      className="mb-6 overflow-hidden rounded-3xl border border-amber-300/60 bg-gradient-to-br from-[#641411] via-[#4c0909] to-[#2f0606] text-amber-50 shadow-xl md:mb-10"
    >
      <div className="grid items-center gap-5 p-5 sm:p-7 md:grid-cols-[1.3fr_1fr] md:gap-8">
        <div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-amber-200">
            <h2 id="daily-heading" className="font-bold tracking-[.22em]">
              今日運勢
            </h2>
            <time dateTime={today} className="tabular-nums">
              {today.replaceAll('-', ' / ')} · 台灣
            </time>
          </div>
          <ChunkBoundary
            key={today}
            fallback={
              <p role="alert" className="py-3 text-sm">
                今日農曆暫時無法載入，請重新整理。
              </p>
            }
          >
            <Suspense
              fallback={
                <p className="min-h-28 py-3 text-sm" role="status">
                  載入今日農曆與宜忌…
                </p>
              }
            >
              <DailyAlmanac today={today} />
            </Suspense>
          </ChunkBoundary>
          <p className="my-2 font-serif text-3xl font-black tracking-[.16em] text-amber-100">
            {reading.theme}
          </p>
          <p className="text-sm leading-6 sm:text-base">{reading.message}</p>
          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
            <span className="flex items-center gap-2">
              幸運色{' '}
              <span
                className="size-3 rounded-full ring-2 ring-white/20"
                style={{ background: reading.swatch }}
              />
              {reading.color}
            </span>
            <span>
              幸運數字 <strong className="text-lg text-amber-200">{reading.number}</strong>
            </span>
            <button
              type="button"
              onClick={onShichen}
              className="min-h-10 font-bold text-amber-200 underline underline-offset-4"
            >
              查看時辰表
            </button>
          </div>
        </div>
        <div className="flex items-center gap-4 border-t border-amber-200/25 pt-4 md:border-t-0 md:border-l md:pt-0 md:pl-6">
          <FortuneSticks />
          <div className="flex-1">
            <h3 className="font-serif text-xl font-bold tracking-widest text-amber-100">
              每日一籤
            </h3>
            <p role="status" className="my-2 text-sm leading-6">
              {poem
                ? poem.level + ' · ' + poem.title + '｜' + poem.blessing
                : '靜心許個願，長按籤筒求得今日靈籤。'}
            </p>
            <button
              type="button"
              onClick={onOpen}
              className="min-h-11 w-full rounded-xl bg-gradient-to-b from-amber-100 to-amber-400 px-3 font-black tracking-wider text-red-950 shadow-lg hover:brightness-110"
            >
              {poem ? '重看今日籤詩' : '求今日一籤'}
            </button>
          </div>
        </div>
      </div>
      <div className="border-t border-amber-300/20 bg-black/15 px-5 py-3 text-xs leading-5 text-amber-100/85 sm:px-7">
        每日台灣時間午夜更新。運勢與籤詩僅供娛樂，不影響選號與中獎機率。
        {temporary && <p role="alert">本機無法儲存籤詩，目前僅在此分頁保留。</p>}
        {past.length > 0 && (
          <details className="mt-2 text-sm">
            <summary className="cursor-pointer py-2 font-bold text-amber-200">
              籤詩回顧（{past.length}）
            </summary>
            <p className="mb-2 text-xs">本機保留最近 30 個求籤日，含今天。</p>
            <div className="max-h-64 overflow-y-auto">
              {past.map(({ date, poem: p }) => (
                <details key={date} className="border-t border-amber-200/20">
                  <summary className="cursor-pointer py-3">
                    <time className="mr-3">{date}</time>
                    {p.level} · {p.title}
                  </summary>
                  <div className="pb-4 text-center font-serif text-base leading-7">
                    {p.poem.map((line) => (
                      <p key={line}>{line}</p>
                    ))}
                    <p className="mt-2 text-amber-200">{p.blessing}</p>
                    <ShareButton content={{ poem: p, date }} label="分享籤詩" />
                  </div>
                </details>
              ))}
            </div>
          </details>
        )}
      </div>
    </section>
  );
}
