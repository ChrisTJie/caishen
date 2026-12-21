import { lazy, Suspense, useState } from 'react';
import { Icon } from '../layout/Icon';
import { FortuneArt } from './FortuneArt';
import { useFortune } from '../../context/FortuneContext';
import { readingFor } from '../../lib/dailyFortune';
import { ChunkBoundary } from '../ui/ChunkBoundary';
import { ShareButton } from '../ui/ShareButton';

const DailyAlmanac = lazy(() => import('./DailyAlmanac'));

interface Props {
  onOpen: () => void;
  onShichen: () => void;
}

export function DailyFortune({ onOpen, onShichen }: Props) {
  const { today, entries, poem, temporary } = useFortune();
  const reading = readingFor(today);
  const past = entries.filter((entry) => entry.date < today);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const weekday = new Date(today + 'T12:00:00+08:00').toLocaleDateString('zh-TW', {
    weekday: 'long',
    timeZone: 'Asia/Taipei',
  });
  return (
    <section className="daily-hero" aria-labelledby="daily-heading">
      <div className="daily-top">
        <FortuneArt />
        <div className="reading">
          <time dateTime={today}>
            <Icon name="calendar" size={17} />
            {today.replaceAll('-', ' . ')} <span>{weekday}</span>
          </time>
          <h2 id="daily-heading">
            今日運勢<span>{reading.theme}</span>
          </h2>
          <p>{reading.message}</p>
          <div className="daily-luck">
            <span>
              幸運色 <i style={{ background: reading.swatch }} />
              {reading.color}
            </span>
            <span>
              幸運數字 <strong>{reading.number}</strong>
            </span>
          </div>
          <button className="daily-cta" onClick={onOpen}>
            <Icon name="fortune" />
            {poem ? '重看今日籤詩' : '求今日一籤'} <Icon name="arrow" size={18} />
          </button>
          {poem && (
            <p className="poem-note" role="status">
              {poem.level} · {poem.title} {poem.blessing}
            </p>
          )}
        </div>
        <button
          className="calendar-toggle"
          aria-controls="daily-calendar"
          aria-expanded={calendarOpen}
          onClick={() => setCalendarOpen(!calendarOpen)}
        >
          <Icon name="calendar" size={17} />
          今日黃曆與宜忌 <Icon name="chevron" size={16} />
        </button>
        <div className={'calendar-panel' + (calendarOpen ? ' is-open' : '')} id="daily-calendar">
          <div className="calendar-title">
            <h3>
              <Icon name="calendar" size={18} />
              今日黃曆
            </h3>
            <button onClick={onShichen}>
              查看時辰表 <Icon name="arrow" size={15} />
            </button>
          </div>
          <ChunkBoundary
            key={today}
            fallback={<p role="alert">今日農曆暫時無法載入，請重新整理。</p>}
          >
            <Suspense
              fallback={
                <p role="status" className="min-h-36 pt-3 text-sm">
                  載入今日農曆與宜忌…
                </p>
              }
            >
              <DailyAlmanac today={today} />
            </Suspense>
          </ChunkBoundary>
        </div>
      </div>
      {(temporary || past.length > 0) && (
        <div className="border-t border-amber-300/20 bg-black/15 px-5 py-2 text-xs leading-5 text-amber-100/90 sm:px-7">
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
      )}
    </section>
  );
}
