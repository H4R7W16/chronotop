import { lazy, Suspense, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import { useModuleData } from '../../hooks/useModuleData.js';
import { useUrlSync } from '../../hooks/useUrlSync.js';
import { MapView } from '../map/MapView.js';
import { TimelineView } from '../timeline/TimelineView.js';
import { DetailPanel } from '../detail/DetailPanel.js';
import { BurgPilot, type BurgOverlay } from '../tasks/BurgPilot.js';
import { MarkerContent, markerLabel } from '../tasks/BurgMap.js';
import { sites } from '../../content/burgMap.js';
import { BURG_MODULE } from '../../content/burgPilot.js';
import { isRailModule } from '../../content/railRegion.js';
import { TaskPanel } from '../tasks/TaskPanel.js';
import { WorkbenchLayout } from './WorkbenchLayout.js';
import { ModulePanel } from './ModulePanel.js';
import { useChronotopStore } from '../../store/useChronotopStore.js';
import { useLocalized } from '../../i18n/useLocalized.js';
import { eventMatchesSearch, isEventInTimeRange } from '../../lib/timelineUtils.js';
import { eventMatchesTheme } from '../../lib/themeFilters.js';
import type { TimelineDockMode } from './TimelineDock.js';

type ContextTab = 'details' | 'sources' | 'tasks';
const RailCase = lazy(() => import('../rail/RailCase.js'));

export function LearningLayout() {
  useModuleData();
  useUrlSync();
  const loc = useLocalized();
  const { i18n } = useTranslation();
  const selectedEventId = useChronotopStore(s => s.selectedEventId);
  const selectionRevision = useChronotopStore(s => s.selectionRevision);
  const selectEvent = useChronotopStore(s => s.selectEvent);
  const events = useChronotopStore(s => s.events);
  const tasks = useChronotopStore(s => s.tasks);
  const searchQuery = useChronotopStore(s => s.searchQuery);
  const timeFilter = useChronotopStore(s => s.timeFilter);
  const themeFilter = useChronotopStore(s => s.themeFilter);
  const fullscreen = useChronotopStore(s => s.fullscreen);
  const moduleId = useChronotopStore(s => s.currentModuleId);
  const selectedEvent = selectedEventId ? events.find(e => e.id === selectedEventId) : null;
  const taskCount = tasks.length;
  const activeFilterCount = themeFilter.length + (timeFilter.from || timeFilter.to ? 1 : 0) + (searchQuery.trim() ? 1 : 0);
  const selectedEventVisible = useMemo(() => {
    if (!selectedEvent) return true;
    return isEventInTimeRange(selectedEvent, timeFilter.from, timeFilter.to)
      && eventMatchesSearch(selectedEvent, searchQuery, i18n.language)
      && eventMatchesTheme(selectedEvent, themeFilter, i18n.language);
  }, [i18n.language, searchQuery, selectedEvent, themeFilter, timeFilter.from, timeFilter.to]);

  const [pilotOpen, setPilotOpen] = useState(false);
  const [params, setParams] = useSearchParams();
  const directEntry = params.get('fall') === 'burg';
  const railOpen = isRailModule(moduleId) && params.get('fall') === 'eisenbahn';
  function setRailOpen(open: boolean) {
    const next = new URLSearchParams(params);
    if (open) {
      setPreview(null);
      setPilotOpen(false);
      next.set('fall', 'eisenbahn');
    } else {
      next.delete('fall');
    }
    setParams(next, { replace: true });
  }
  const [preview, setPreview] = useState<(BurgOverlay & { selection: number }) | null>(null);
  const places = useChronotopStore(s => s.places);
  const showPreview = moduleId === BURG_MODULE && preview?.selection === selectionRevision && selectedEventId === 'eb-e02';
  useEffect(() => {
    setPilotOpen(false);
    setPreview(null);
  }, [moduleId]);

  function closePilot(toMap = false) {
    setPilotOpen(false);
    if (!directEntry) return;
    const next = new URLSearchParams(params);
    next.delete('fall');
    if (toMap) {
      next.set('event', 'eb-e02');
      next.delete('from');
      next.delete('to');
    }
    setParams(next, { replace: true });
  }
  function openPilot() {
    setPreview(null);
    setPilotOpen(true);
  }
  const notes = useMemo(() => {
    if (!showPreview || !preview) return;
    return sites.flatMap(site => {
      const place = places.find(p => p.id === (site === 'church' ? 'eb-p06' : 'eb-p03'));
      if (!place) return [];
      const decision = preview.map[site];
      return [{
        id: place.id, lat: place.lat, lng: place.lng,
        content: <button type="button" className="burg-point burg-atlas-point" data-site={site} data-mark={decision.mark}
          aria-label={'Meine Karte · ' + markerLabel(site, decision) + ' · bearbeiten'}
          onClick={event => {
            event.stopPropagation();
            preview.select(site);
            openPilot();
          }}>
          <MarkerContent site={site} decision={decision} />
        </button>,
      }];
    });
  }, [preview, showPreview, places]);
  const [contextOpen, setContextOpen] = useState(false);
  const [contextTab, setContextTab] = useState<ContextTab>('details');
  const [filterOpen, setFilterOpen] = useState(false);
  const [timelineContentHeight, setTimelineContentHeight] = useState<number | undefined>(undefined);

  useEffect(() => {
    if (!selectedEventId) return;
    setContextTab('details');
    setContextOpen(true);
  }, [selectedEventId, selectionRevision]);

  useEffect(() => {
    if (!selectedEventId || !selectedEvent || !contextOpen || contextTab === 'tasks') return;
    if (!selectedEventVisible) setContextOpen(false);
  }, [contextOpen, contextTab, selectedEvent, selectedEventId, selectedEventVisible]);

  const closeContext = () => {
    if (contextTab === 'tasks') {
      setContextOpen(false);
      return;
    }
    selectEvent(null, { origin: 'detail' });
    setContextOpen(false);
  };

  const showContext = !showPreview && !fullscreen && contextOpen && (contextTab === 'tasks' || !!selectedEventId);
  const inspectorLabel = contextTab === 'tasks'
    ? 'Aufgaben'
    : contextTab === 'sources'
      ? 'Quellen'
      : selectedEvent
        ? loc(selectedEvent.title)
        : 'Details';

  return (
    <>
    {railOpen && <Suspense fallback={<div role="status" className="fixed inset-0 z-[2000] grid place-items-center bg-parchment-50">Karten und Belege werden geladen …</div>}>
      <RailCase onClose={() => setRailOpen(false)} />
    </Suspense>}
    {(pilotOpen || directEntry) && moduleId === BURG_MODULE && <BurgPilot onClose={() => closePilot()} onMap={overlay => {
      const store = useChronotopStore.getState();
      store.setTimeFilter({}); store.setThemeFilter([]); store.setSearchQuery(''); store.setAnalysisFocus(null);
      store.setMapLayerVisibility({ markers: true, shapes: true }); store.selectEvent('eb-e02', { origin: 'programmatic' }); store.resumeMapFollow(); store.requestMapFocus();
      setFilterOpen(false);
      setPreview({ ...overlay, selection: useChronotopStore.getState().selectionRevision });
      closePilot(true);
    }} />}
    <WorkbenchLayout
      storageKey={`learn:${moduleId ?? 'module'}`}
      map={<MapView notes={notes} />}
      timeline={(mode: TimelineDockMode) => (
        <TimelineView
          density={mode === 'mini' ? 'mini' : 'full'}
          onContentHeightChange={setTimelineContentHeight}
        />
      )}
      timelineContentHeight={timelineContentHeight}
      inspectorVisible={showContext}
      inspectorLabel={inspectorLabel}
      onInspectorClose={closeContext}
      stageActions={(
        <div className="flex flex-col items-start gap-3">

        <button
          type="button"
          onClick={() => { setPreview(null); setFilterOpen(current => !current); }}
          aria-expanded={filterOpen}
          className={`pointer-events-auto inline-flex min-h-[42px] items-center gap-2 rounded-md border px-3 text-sm font-semibold shadow-xl backdrop-blur-md transition-colors ${
            filterOpen || activeFilterCount > 0
              ? 'border-burgundy-200 bg-burgundy-600 text-white'
              : 'border-white/60 bg-white/82 text-ink-700 hover:bg-white'
          }`}
        >
          <span
            className={`grid h-5 w-5 shrink-0 place-items-center rounded border ${
              filterOpen || activeFilterCount > 0
                ? 'border-white/35 bg-white/14'
                : 'border-ink-200 bg-white/56'
            }`}
            aria-hidden="true"
          >
            <span className="block h-2.5 w-3.5 border-y-2 border-current" />
          </span>
          <span>Filter</span>
          {activeFilterCount > 0 && (
            <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
              filterOpen ? 'bg-white/22 text-white' : 'bg-burgundy-600 text-white'
            }`}>
              {activeFilterCount}
            </span>
          )}
        </button>
        {moduleId === BURG_MODULE && !filterOpen && <button type="button" onClick={openPilot} className="pointer-events-auto min-h-[44px] rounded-md bg-burgundy-600 px-4 py-2 text-sm font-semibold text-white shadow-xl">Burg-Pilot öffnen</button>}
        {isRailModule(moduleId) && !filterOpen && <button type="button" onClick={() => setRailOpen(true)} className="pointer-events-auto min-h-[44px] rounded-md bg-verdigris-600 px-4 py-2 text-sm font-semibold text-white shadow-xl">Eisenbahn untersuchen</button>}
        {showPreview && <button type="button" className="burg-atlas-exit" onClick={() => setPreview(null)}>
          {preview?.revised ? 'Überarbeitete Karte' : 'Erste Karte'} ausblenden ×
        </button>}
      </div>
      )}
      sidePanelVisible={filterOpen}
      sidePanelLabel="Filter und Kartensteuerung"
      sidePanel={<ModulePanel embedded onDone={() => setFilterOpen(false)} />}
      inspector={(
        <div className="flex h-full min-h-0 flex-col overflow-hidden bg-white">
          <nav className="flex shrink-0 border-b border-parchment-200 bg-parchment-50 px-2" aria-label="Kontextbereich">
            <ContextTabButton
              active={contextTab === 'details'}
              disabled={!selectedEventId}
              onClick={() => selectedEventId && setContextTab('details')}
            >
              Details
            </ContextTabButton>
            <ContextTabButton
              active={contextTab === 'sources'}
              disabled={!selectedEventId}
              onClick={() => selectedEventId && setContextTab('sources')}
            >
              Quellen
            </ContextTabButton>
            <ContextTabButton
              active={contextTab === 'tasks'}
              onClick={() => setContextTab('tasks')}
            >
              Aufgaben
              {taskCount > 0 && (
                <span className="ml-1 rounded-full bg-parchment-200 px-1.5 py-0.5 text-[10px] text-ink-500">
                  {taskCount}
                </span>
              )}
            </ContextTabButton>
          </nav>

          <div className="min-h-0 flex-1 overflow-hidden">
            {contextTab === 'tasks'
              ? <TaskPanel onOpenPilot={openPilot} onOpenRail={() => setRailOpen(true)} />
              : <DetailPanel preferredTab={contextTab === 'sources' ? 'sources' : 'overview'} showInlineClose={false} />
            }
          </div>
        </div>
      )}
    />
    </>
  );
}

function ContextTabButton({
  active,
  disabled,
  onClick,
  children,
}: {
  active: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`min-h-[44px] min-w-0 flex-1 border-b-2 px-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
        active
          ? 'border-burgundy-600 bg-white text-burgundy-700'
          : 'border-transparent text-ink-500 hover:bg-white/70 hover:text-ink-800'
      }`}
    >
      <span className="truncate">{children}</span>
    </button>
  );
}
