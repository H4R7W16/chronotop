import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { useVisibleAtlas } from '../../hooks/useVisibleAtlas.js';
import { useSearchParams } from 'react-router-dom';
import { useModuleRequest } from '../../hooks/useModuleData.js';
import { LoadingState } from './LoadingState.js';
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
import { getTimelineConfig } from '../../lib/timelineConfig.js';
import { getEventDate } from '../../lib/timelineUtils.js';
import { EventIndex } from './EventIndex.js';
import { ContextSheet } from './ContextSheet.js';
import { AtlasIcon } from './AtlasIcon.js';

const tabs = [
  ['overview', 'Details'], ['context', 'Bezüge'], ['sources', 'Quellen'], ['notes', 'Notizen'], ['tasks', 'Aufgaben'],
] as const;
type ContextTab = (typeof tabs)[number][0];
const RailCase = lazy(() => import('../rail/RailCase.js'));

export function LearningLayout() {
  const { ready, failed, retry } = useModuleRequest();
  useUrlSync();
  if (!ready) return <LoadingState retry={failed ? retry : undefined}/>;
  return <LearningWorkspace/>;
}

function LearningWorkspace() {
  const loc = useLocalized();
  const { visibleEvents } = useVisibleAtlas();
  const selectedEventId = useChronotopStore(s => s.selectedEventId);
  const selectionRevision = useChronotopStore(s => s.selectionRevision);
  const selectEvent = useChronotopStore(s => s.selectEvent);
  const events = useChronotopStore(s => s.events);
  const tasks = useChronotopStore(s => s.tasks);
  const searchQuery = useChronotopStore(s => s.searchQuery);
  const timeFilter = useChronotopStore(s => s.timeFilter);
  const themeFilter = useChronotopStore(s => s.themeFilter);
  const fullscreen = useChronotopStore(s => s.fullscreen);
  const mapInstance = useChronotopStore(s => s.mapInstance);
  const moduleId = useChronotopStore(s => s.currentModuleId);
  const selectedEvent = selectedEventId ? events.find(e => e.id === selectedEventId) : null;
  const activeFilterCount = themeFilter.length + (timeFilter.from || timeFilter.to ? 1 : 0) + (searchQuery.trim() ? 1 : 0);
  const selectedEventVisible = !selectedEvent || visibleEvents.includes(selectedEvent);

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
  const [contextTab, setContextTab] = useState<ContextTab>('overview');
  const [overlay, setOverlay] = useState<'filter' | 'events' | string[] | null>(null);
  const [timelineContentHeight, setTimelineContentHeight] = useState<number>();
  const showContext = !showPreview && contextOpen && (contextTab === 'tasks' || !!selectedEvent);
  const tasksOpen = showContext && contextTab === 'tasks' && !overlay;

  useEffect(() => {
    setOverlay(null);
    setContextOpen(false);
  }, [moduleId]);

  useEffect(() => {
    if (!selectedEventId) return;
    setOverlay(null);
    setContextTab('overview');
    setContextOpen(true);
  }, [selectedEventId, selectionRevision, moduleId]);

  useEffect(() => {
    if (!selectedEvent || contextTab === 'tasks') return;
    if (!selectedEventVisible) setContextOpen(false);
  }, [contextTab, selectedEvent, selectedEventVisible]);

  function closeContext() {
    if (contextTab !== 'tasks') selectEvent(null, { origin: 'detail' });
    setContextOpen(false);
  }

  useEffect(() => {
    if (fullscreen || pilotOpen || directEntry || railOpen) return;
    function handleKey(e: KeyboardEvent) {
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      if (overlay) setOverlay(null);
      else if (showContext) closeContext();
      else if (showPreview) setPreview(null);
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [overlay, showContext, contextTab, showPreview, fullscreen, pilotOpen, directEntry, railOpen]);

  function resetFilters() {
    const store = useChronotopStore.getState();
    store.setTimeFilter({});
    store.setThemeFilter([]);
    store.setSearchQuery('');
  }

  function goToEvent(id: string) {
    useChronotopStore.getState().resumeMapFollow();
    selectEvent(id, { origin: 'timeline' });
  }

  function toggleOverlay(name: 'filter' | 'events') {
    setPreview(null);
    setOverlay(current => current === name || (name === 'events' && Array.isArray(current)) ? null : name);
  }

  function toggleTasks() {
    setPreview(null);
    setOverlay(null);
    setContextOpen(!tasksOpen || !!selectedEvent);
    setContextTab(tasksOpen ? 'overview' : 'tasks');
  }

  const hits = Array.isArray(overlay) ? overlay : null;

  function chooseMapEvents(ids: string[]) {
    const matches = ids.filter(id => visibleEvents.some(event => event.id === id));
    if (matches.length === 0) return;
    if (fullscreen) useChronotopStore.getState().setFullscreen(false);
    if (matches.length === 1) return goToEvent(matches[0]);
    setPreview(null);
    setOverlay(matches);
  }

  const panel = overlay === 'filter' ? (
    <aside className="ct-panel ct-filters" data-chronotop-filter-sheet aria-label="Filter und Kartensteuerung">
      <ModulePanel embedded onDone={() => setOverlay(null)}/>
    </aside>
  ) : overlay === 'events' || hits ? (
    <ContextSheet title={hits ? 'Ereignisse an dieser Stelle' : 'Ereignisse'} onClose={() => setOverlay(null)}>
      <EventIndex key={hits?.join(',') ?? 'all'} selected={selectedEventId} onSelect={goToEvent}
        events={hits ? visibleEvents.filter(event => hits.includes(event.id)) : visibleEvents}
        onShowAll={hits ? () => setOverlay('events') : undefined}
        onReset={!hits && activeFilterCount ? resetFilters : undefined}/>
    </ContextSheet>
  ) : showContext ? (
    <ContextSheet title={contextTab === 'tasks' ? 'Aufgaben' : selectedEvent ? loc(selectedEvent.title) : 'Details'} onClose={closeContext}
      navigation={selectedEvent && (
        <nav className="ct-tabs" aria-label="Kontextbereich">
          {tabs.map(([id, label]) => (
            <button type="button" key={id} onClick={() => setContextTab(id)} aria-pressed={contextTab === id}>
              {label}
            </button>
          ))}
        </nav>
      )}>
      {contextTab === 'tasks' ? (
        <TaskPanel onOpenPilot={openPilot} onOpenRail={() => setRailOpen(true)}/>
      ) : (
        <DetailPanel key={selectedEventId} preferredTab={contextTab} showInlineClose={false}/>
      )}
    </ContextSheet>
  ) : null;

  const dated = visibleEvents.filter(event => getEventDate(event));
  const index = dated.findIndex(event => event.id === selectedEventId);
  const segmented = getTimelineConfig(moduleId, 0, 0).scaleMode === 'segmented';
  const previous = dated[index - 1];
  const next = dated[index + 1];

  return (
    <>
    {railOpen && <Suspense fallback={<div role="status" className="fixed inset-0 z-[2000] grid place-items-center bg-parchment-50">Karten und Belege werden geladen …</div>}>
      <RailCase onClose={() => setRailOpen(false)} />
    </Suspense>}
    {(pilotOpen || directEntry) && moduleId === BURG_MODULE && <BurgPilot onClose={() => closePilot()} onMap={overlay => {
      const store = useChronotopStore.getState();
      store.setTimeFilter({}); store.setThemeFilter([]); store.setSearchQuery(''); store.setAnalysisFocus(null);
      store.setMapLayerVisibility({ markers: true, shapes: true }); store.selectEvent('eb-e02', { origin: 'programmatic' }); store.resumeMapFollow(); store.requestMapFocus();
      setOverlay(null);
      setPreview({ ...overlay, selection: useChronotopStore.getState().selectionRevision });
      closePilot(true);
    }} />}
    <WorkbenchLayout
      fullscreen={fullscreen}
      map={<MapView key={mapInstance} notes={notes} onEventChoices={chooseMapEvents}/>}
      panel={panel}
      timelineKey={moduleId ?? 'module'}
      timeline={mode => (
        <TimelineView density={mode === 'mini' ? 'mini' : 'full'} onContentHeightChange={setTimelineContentHeight}/>
      )}
      timelineContentHeight={timelineContentHeight}
      navigation={(
        <>
        <span className="ct-time-hint">
          {selectedEvent && index !== -1 ? loc(selectedEvent.title)
            : segmented ? 'Die Zeitabschnitte sind unterschiedlich lang.' : 'Wähle ein Ereignis auf der Karte oder der Zeitleiste.'}
        </span>
        <div className="ct-stepper">
          <button type="button" aria-label="Vorheriges Ereignis" title="Vorheriges Ereignis"
            disabled={!previous} onClick={() => previous && goToEvent(previous.id)}>
            <AtlasIcon name="previous"/>
          </button>
          <span aria-live="polite">
            {index === -1
              ? dated.length + (dated.length === 1 ? ' Ereignis' : ' Ereignisse')
              : (index + 1) + ' / ' + dated.length}
          </span>
          <button type="button" aria-label="Nächstes Ereignis" title="Nächstes Ereignis"
            disabled={!next} onClick={() => next && goToEvent(next.id)}>
            <AtlasIcon name="next"/>
          </button>
        </div>
        </>
      )}
      tools={(
        <nav className="ct-atlas-tools" aria-label="Kartenwerkzeuge">
          <button type="button" onClick={() => toggleOverlay('filter')} aria-expanded={overlay === 'filter'}>
            <AtlasIcon name="filter"/> Filter
            {activeFilterCount > 0 && <b className="ct-filter-count">{activeFilterCount}</b>}
          </button>
          <button type="button" onClick={() => toggleOverlay('events')} aria-expanded={overlay === 'events' || !!hits}>
            <AtlasIcon name="events"/> Ereignisse <b>{visibleEvents.length}</b>
          </button>
          <button type="button" onClick={toggleTasks} aria-expanded={tasksOpen}>
            <AtlasIcon name="tasks"/> Aufgaben <b>{tasks.length}</b>
          </button>
          {isRailModule(moduleId) && (
            <div className="ct-cases">
              <span>Untersuchungen</span>
              {moduleId === BURG_MODULE && (
                <button type="button" className="ct-burg" onClick={openPilot}
                  title="Burg oder Burggarten?" aria-label="Burg-Pilot öffnen">
                  <AtlasIcon name="castle"/> Burg
                </button>
              )}
              <button type="button" onClick={() => setRailOpen(true)}
                aria-label="Eisenbahn untersuchen" title="Eine Eisenbahn, zwei Geschichten">
                <AtlasIcon name="train"/> Eisenbahn
              </button>
            </div>
          )}
          {showPreview && <button type="button" className="ct-hide-preview" onClick={() => setPreview(null)}>
            {preview?.revised ? 'Überarbeitete Karte' : 'Erste Karte'} ausblenden <AtlasIcon name="close" size={16}/>
          </button>}
        </nav>
      )}
    />
    </>
  );
}
