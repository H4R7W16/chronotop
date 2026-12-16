import type { ReactNode } from 'react';
import { TimelineDock, type TimelineDockMode } from './TimelineDock.js';
import './workbench.css';

interface WorkbenchLayoutProps {
  fullscreen: boolean;
  tools: ReactNode;
  map: ReactNode;
  panel?: ReactNode;
  timelineKey: string;
  timeline: (mode: TimelineDockMode) => ReactNode;
  navigation: ReactNode;
  timelineContentHeight?: number;
}

export function WorkbenchLayout({
  fullscreen, tools, map, panel, timelineKey, timeline, navigation, timelineContentHeight,
}: WorkbenchLayoutProps) {
  return (
    <div className="ct-atlas" data-fullscreen={fullscreen}>
      {!fullscreen && tools}
      <div className="ct-workspace" data-panel={!fullscreen && !!panel}>
        <div className="ct-stage">{map}</div>
        {!fullscreen && panel}
      </div>
      {!fullscreen && (
        <TimelineDock key={timelineKey} navigation={navigation} contentMaxHeight={timelineContentHeight}>
          {timeline}
        </TimelineDock>
      )}
    </div>
  );
}
