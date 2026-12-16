import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useChronotopStore } from '../../store/useChronotopStore.js';
import { useAuthStore } from '../../store/useAuthStore.js';
import { useLocalized } from '../../i18n/useLocalized.js';
import { isStaticDemo } from '../../config.js';
import { AtlasIcon, AtlasMark } from './AtlasIcon.js';
import './atlas.css';

export function Header() {
  const { t } = useTranslation();
  const loc = useLocalized();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const current = useChronotopStore(s => s.currentModule);
  const reloadMap = useChronotopStore(s => s.reloadMap);
  const user = useAuthStore(s => s.user);
  const logout = useAuthStore(s => s.logout);
  const [, view, id] = pathname.split('/');
  const title = current?.id === id && current ? loc(current.title) : '';
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => {
    if (!open) return;
    const dismiss = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, [open]);

  async function handleLogout() {
    await logout();
    navigate('/login');
  }

  return <header className="ct-shell" data-page={view || 'home'}>
    <div className="ct-mast">
      <Link to="/" className="ct-home" aria-label="Alle Module" title="Alle Module">
        <AtlasMark/><span>Chronotop</span>
      </Link>
      {id && <>
        <Link className="ct-all" to="/"><AtlasIcon name="grid" size={16}/>Module</Link>
        <span className="ct-current" title={title}>{title}</span>
        <nav className="ct-nav" aria-label="Hauptnavigation">
          <Link to={'/learn/' + id} aria-current={view === 'learn' ? 'page' : undefined}>
            <AtlasIcon name="map"/>Karte
          </Link>
          <Link to={'/concepts/' + id} aria-current={view === 'concepts' ? 'page' : undefined}>
            <AtlasIcon name="sources"/>Begriffe
          </Link>
          <div className="ct-more-wrap" ref={wrap}
            onBlur={e => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}
            onKeyDown={e => {
              if (e.key === 'Escape' && open) { e.stopPropagation(); setOpen(false); trigger.current?.focus(); }
            }}>
            <button type="button" aria-expanded={open} aria-label="Weitere Werkzeuge" ref={trigger}
              className="ct-more" data-current={view === 'author' || view === 'export'}
              onClick={() => setOpen(v => !v)}>
              <AtlasIcon name="more"/><span>Mehr</span>
            </button>
            {open && <div className="ct-popover" onClick={() => setOpen(false)}>
              {view === 'learn' && (
                <button type="button" onClick={reloadMap}><AtlasIcon name="refresh"/>Karte neu laden</button>
              )}
              <Link to={'/print/' + id}><AtlasIcon name="print"/>Drucken / PDF</Link>
              <Link to={'/author/' + id}><AtlasIcon name="edit"/>Autorentool</Link>
              <Link to={'/export/' + id}><AtlasIcon name="share"/>{t('nav.export')}</Link>
            </div>}
          </div>
        </nav>
      </>}
      {isStaticDemo ? <span className="ct-beta">Beta</span> : user ? (
        <button type="button" className="ct-session" onClick={handleLogout} title={user.displayName}>Abmelden</button>
      ) : <Link className="ct-session" to="/login">Anmelden</Link>}
    </div>
  </header>;
}
