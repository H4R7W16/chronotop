import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { useChronotopStore } from '../../store/useChronotopStore.js';
import { useAuthStore } from '../../store/useAuthStore.js';
import { api } from '../../api/client.js';
import { useLocalized } from '../../i18n/useLocalized.js';

import { appBasePath, isStaticDemo } from '../../config.js';
import { regionIds } from '../../content/railRegion.js';
import { investigations } from '../../investigations/catalog.js';
import { levels, resumePoint } from '../../investigations/model.js';
import { LoadingState } from '../layout/LoadingState.js';
import { AtlasIcon } from '../layout/AtlasIcon.js';
import './library.css';

const esslingen = '00000000-0000-0000-0000-000000000003';
const previews: Record<string, string[]> = {
  [regionIds.eb]: ['burg/ebersbach'],
  [regionIds.es]: ['rail/es-plan', 'rail/es-river', 'rail/es-track'],
  [esslingen]: ['rail/es-plan', 'rail/es-river'],
};

interface ModuleStats {
  events: number;
  places: number;
  sources: number;
}

export function ModulePicker() {
  const { t } = useTranslation();
  const loc = useLocalized();
  const navigate = useNavigate();
  const { modules, loadModules, createModule, deleteModule } = useChronotopStore();
  const user = useAuthStore(s => s.user);
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [authorName, setAuthorName] = useState('');
  const [stats, setStats] = useState<Record<string, ModuleStats>>({});

  const [loading, setLoading] = useState<'pending' | 'ready' | 'failed'>('pending');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading('pending');
    loadModules().then(
      () => { if (active) setLoading('ready'); },
      () => { if (active) setLoading('failed'); },
    );
    return () => { active = false; };
  }, [loadModules, attempt]);

  useEffect(() => {
    if (modules.length === 0) return;
    let active = true;
    Promise.all(
      modules.map(async m => {
        const [events, places, sources] = await Promise.all([
          api.getEvents(m.id), api.getPlaces(m.id), api.getSources(m.id),
        ]);
        return [m.id, { events: events.length, places: places.length, sources: sources.length }] as const;
      }),
    ).then(entries => { if (active) setStats(Object.fromEntries(entries)); })
      .catch(() => { /* Keep module links available when counts cannot load. */ });
    return () => { active = false; };
  }, [modules]);

  const handleCreate = async () => {
    if (!title || !authorName) return;
    const mod = await createModule({ title, description, authorName });
    setShowForm(false);
    setTitle('');
    setDescription('');
    setAuthorName('');
    navigate(`/author/${mod.id}`);
  };

  const handleDelete = async (id: string) => {
    if (confirm(t('module.confirmDelete'))) await deleteModule(id);
  };

  if (modules.length === 0 && loading !== 'ready') {
    return <LoadingState retry={loading === 'failed' ? () => setAttempt(n => n + 1) : undefined}/>;
  }

  const cases = investigations.flatMap(item => {
    const moduleId = item.modules.find(id => modules.some(m => m.id === id));
    if (!moduleId) return [];
    const resume = resumePoint(item, level =>
      localStorage.getItem(item.key(isStaticDemo ? 'demo' : 'server', user?.id, level)));
    return [{ item, moduleId, resume }];
  });

  return (
    <div className="ct-library">
      <div className="ct-library-inner">
        <div className="ct-library-heading">
          <div>
            <h1>Module erkunden</h1>
            <p>Wähle eine Karte und folge den Ereignissen auf der Zeitleiste.</p>
          </div>
          {user && (
            <button onClick={() => setShowForm(true)} className="ct-start">+ {t('module.create')}</button>
          )}
        </div>

        {showForm && user && (
          <div className="bg-white rounded-md shadow-md border border-parchment-200 p-6 mb-6">
            <h3 className="font-serif text-xl text-ink-700 mb-4">{t('module.create')}</h3>
            <div className="space-y-3">
              <FormField label={t('module.title')}>
                <input type="text" value={title} onChange={e => setTitle(e.target.value)}
                  className="w-full input" autoFocus />
              </FormField>
              <FormField label={t('module.description')}>
                <textarea value={description} onChange={e => setDescription(e.target.value)}
                  className="w-full input h-20 resize-none" />
              </FormField>
              <FormField label={t('module.authorName')}>
                <input type="text" value={authorName} onChange={e => setAuthorName(e.target.value)}
                  className="w-full input" />
              </FormField>
              <div className="flex gap-2 pt-2">
                <button onClick={handleCreate} disabled={!title || !authorName}
                  className="bg-burgundy-500 hover:bg-burgundy-600 disabled:opacity-40 disabled:cursor-not-allowed text-white px-5 py-2 rounded font-medium transition-colors">
                  {t('common.save')}
                </button>
                <button onClick={() => setShowForm(false)}
                  className="border border-ink-200 px-5 py-2 rounded text-ink-500 hover:bg-parchment-100 transition-colors">
                  {t('common.cancel')}
                </button>
              </div>
            </div>
          </div>
        )}

        {modules.length === 0 && !showForm ? (
          <p className="py-12">{t('module.noModules')}</p>
        ) : (
          <div className="ct-maps">
            {modules.map(mod => {
              const s = stats[mod.id];
              const title = loc(mod.title);
              const preview = previews[mod.id];
              return (
                <article key={mod.id} className="ct-postcard">
                  <div className="ct-preview" data-town={mod.id === esslingen ? 'es' : mod.id === regionIds.eb ? 'eb' : 'region'} aria-hidden="true">
                    {preview?.map(layer => <img key={layer} alt="" src={appBasePath + layer + '.svg'}/>) ?? <AtlasIcon name="map" size={40}/>}
                  </div>
                  <div className="ct-map-copy">
                    <h2>{title}</h2>
                    <p className="ct-counts">
                      <span><b>{s?.events ?? '–'}</b> Ereignisse</span>
                      <span><b>{s?.places ?? '–'}</b> Orte</span>
                      <span><b>{s?.sources ?? '–'}</b> Quellen</span>
                    </p>
                    <div className="ct-map-links">
                      <button className="ct-start" type="button" aria-label={'Karte erkunden · ' + title}
                        onClick={() => navigate('/learn/' + mod.id)}>
                        Karte erkunden <AtlasIcon name="arrow" size={17}/>
                      </button>
                      <Link className="ct-edit" to={'/author/' + mod.id} aria-label={'Autorentool · ' + title}
                        title="Im Autorentool öffnen"><AtlasIcon name="edit" size={16}/><span>Autorentool</span></Link>
                    </div>
                  </div>
                  <details className="ct-info">
                    <summary aria-label={'Modulinfo · ' + title} title="Modulinfo">i</summary>
                    <div>
                      <p>{loc(mod.description)}</p>
                      <p>{mod.authorName} · v{mod.version}</p>
                      {user && <button className="text-burgundy-700 underline" type="button"
                        onClick={() => handleDelete(mod.id)}>{t('common.delete')}</button>}
                    </div>
                  </details>
                </article>
              );
            })}
          </div>
        )}
        {cases.length > 0 && <section className="ct-investigations" aria-labelledby="ct-investigations-title">
          <h2 id="ct-investigations-title">Untersuchungen</h2>
          <div className="ct-case-grid">
            {cases.map(({ item, moduleId, resume }) => (
              <Link key={item.id} to={'/learn/' + moduleId + '?fall=' + item.id}
                className="ct-case-link" data-investigation={item.id}>
                <div className="ct-case-source"><img src={appBasePath + item.image} alt="" loading="lazy" decoding="async" /></div>
                <div className="ct-case-text">
                  <small>{resume ? levels[resume.level] + ' · Schritt ' + (resume.step + 1) + ' von ' + item.steps.length
                    : item.steps.length + ' Schritte · ' + item.duration}</small>
                  <h3>{item.title}</h3>
                  <p>{item.question}</p>
                  <span>{resume ? 'Fortsetzen · ' + item.steps[resume.step].title : 'Untersuchung öffnen'} <AtlasIcon name="arrow" size={17}/></span>
                </div>
              </Link>
            ))}
          </div>
        </section>}
        <footer className="ct-library-footer">
          <span>Chronotop · Code AGPL-3.0 · Inhalte CC BY-SA 4.0</span>
          <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">Kartendaten © OpenStreetMap-Mitwirkende</a>
        </footer>
      </div>
    </div>
  );
}

function FormField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-sm font-medium text-ink-600 mb-1">{label}</span>
      {children}
    </label>
  );
}
