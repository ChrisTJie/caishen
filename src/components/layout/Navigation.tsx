import { Icon } from './Icon';

export type Page = 'home' | 'custom' | 'shichen';
interface Props {
  page: Page;
  navigate: (page: Page) => void;
  onSettings: () => void;
  onHistory: () => void;
  onRitual: () => void;
  hasPoem: boolean;
}

export function Navigation({ page, navigate, onSettings, onHistory, onRitual, hasPoem }: Props) {
  return (
    <header className="site-header">
      <div className="shell header-row">
        <h1>
          <button className="brand" onClick={() => navigate('home')}>
            <span aria-hidden="true">福</span>發財靈籤
          </button>
        </h1>
        <nav className="main-links" aria-label="主要導覽">
          <button
            aria-current={page === 'home' ? 'page' : undefined}
            onClick={() => navigate('home')}
          >
            <Icon name="home" />
            首頁
          </button>
          <button
            aria-current={page === 'custom' ? 'page' : undefined}
            onClick={() => navigate('custom')}
          >
            <Icon name="custom" />
            自訂選號
          </button>
          <button className="ritual-link" onClick={onRitual} aria-haspopup="dialog">
            <Icon name="fortune" />
            {hasPoem ? '看籤' : '求籤'}
          </button>
          <button
            aria-current={page === 'shichen' ? 'page' : undefined}
            onClick={() => navigate('shichen')}
          >
            <Icon name="clock" />
            時辰表
          </button>
          <button onClick={onHistory} aria-haspopup="dialog">
            <Icon name="history" />
            歷史紀錄
          </button>
        </nav>
        <button className="settings-link" onClick={onSettings} aria-haspopup="dialog">
          <Icon name="sliders" />
          偏好設定
        </button>
      </div>
    </header>
  );
}
