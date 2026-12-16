import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AtlasIcon } from './AtlasIcon.js';

export type TimelineDockMode = 'mini' | 'full' | 'custom';

interface TimelineDockProps {
  navigation: ReactNode;
  contentMaxHeight?: number;
  children: (mode: TimelineDockMode) => ReactNode;
}

const MINI_HEIGHT = 100;
const BAR_HEIGHT = 48;

export function TimelineDock({ navigation, contentMaxHeight, children }: TimelineDockProps) {
  const [viewportHeight, setViewportHeight] = useState(window.innerHeight);
  const [size, setSize] = useState<'mini' | 'full' | number>('mini');
  const drag = useRef<{ id: number; y: number; height: number } | null>(null);
  const maxHeight = Math.max(MINI_HEIGHT + 32, Math.min(
    Math.ceil((contentMaxHeight ?? 390) + BAR_HEIGHT + 12),
    Math.round(viewportHeight * .44),
    460,
  ));
  const height = size === 'mini' ? MINI_HEIGHT : size === 'full' ? maxHeight : Math.min(size, maxHeight);
  const mode = height === MINI_HEIGHT ? 'mini' : height === maxHeight ? 'full' : 'custom';

  useEffect(() => {
    const onResize = () => setViewportHeight(window.innerHeight);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  function resize(value: number) {
    setSize(value <= MINI_HEIGHT + 10 ? 'mini' : value >= maxHeight - 10 ? 'full' : Math.round(value));
  }

  return (
    <section data-chronotop-timeline-dock className="ct-dock" aria-label="Zeitleiste"
      style={{ height }} data-short={height < 240}>
      <div className="ct-dock-bar">
        <div className="ct-grip" role="slider" aria-orientation="vertical" tabIndex={0}
          aria-label="Höhe der Zeitleiste" aria-valuenow={height} aria-valuemin={MINI_HEIGHT} aria-valuemax={maxHeight}
          aria-valuetext={mode === 'mini' ? 'Mini' : mode === 'full' ? 'Groß' : height + ' Pixel'}
          title="Zeitleiste ziehen oder mit den Pfeiltasten vergrößern und verkleinern"
          onKeyDown={e => {
            if (e.key === 'Home') setSize('mini');
            else if (e.key === 'End') setSize('full');
            else if (e.key === 'ArrowUp' || e.key === 'ArrowRight') resize(height + 40);
            else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') resize(height - 40);
            else return;
            e.preventDefault();
          }}
          onPointerDown={e => {
            if (e.button !== 0 || !e.isPrimary) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            drag.current = { id: e.pointerId, y: e.clientY, height };
          }}
          onPointerMove={e => {
            const start = drag.current;
            if (start?.id === e.pointerId) resize(start.height + start.y - e.clientY);
          }}
          onLostPointerCapture={() => { drag.current = null; }}>
          <AtlasIcon name="clock" size={18}/><span>Zeitleiste</span>
          <i aria-hidden="true"/>
        </div>
        {navigation}
        <div className="ct-size">
          <button type="button" onClick={() => setSize('mini')} aria-pressed={mode === 'mini'}>Mini</button>
          <button type="button" onClick={() => setSize('full')} aria-pressed={mode === 'full'}>Groß</button>
        </div>
      </div>
      <div className="ct-time-body">{children(mode)}</div>
    </section>
  );
}
