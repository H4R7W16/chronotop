import { AtlasMark } from './AtlasIcon.js';

export function LoadingState({ retry }: { retry?: () => void }) {
  return (
    <div className="ct-loading" role={retry ? 'alert' : 'status'}>
      <AtlasMark/>
      {retry ? (
        <>
          <p>Die Inhalte konnten nicht geladen werden. Prüfe die Verbindung und versuche es noch einmal.</p>
          <button type="button" className="ct-start" onClick={retry}>Erneut versuchen</button>
        </>
      ) : <p>Chronotop wird geladen …</p>}
    </div>
  );
}
