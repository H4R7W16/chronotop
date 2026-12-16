import type { ReactNode } from 'react';
import { AtlasIcon } from './AtlasIcon.js';

interface ContextSheetProps {
  title: string;
  navigation?: ReactNode;
  onClose: () => void;
  children: ReactNode;
}

export function ContextSheet({ title, navigation, onClose, children }: ContextSheetProps) {
  return (
    <aside data-chronotop-context-sheet className="ct-panel" aria-label={title}>
      <div className="ct-panel-bar">
        {navigation ?? <h2>{title}</h2>}
        <button type="button" aria-label="Schließen" title="Schließen" className="ct-dismiss" onClick={onClose}>
          <AtlasIcon name="close"/>
        </button>
      </div>
      <div className="ct-panel-body">{children}</div>
    </aside>
  );
}
