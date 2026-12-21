import { useState } from 'react';
import { railEvidence, railMarkdown, railStore } from '../../store/railStudy.js';
import { studyState, type SourceId } from '../../content/railway.js';
import { railway } from '../../investigations/plans.js';
import { StudyFrame } from '../investigations/StudyFrame.js';
import { useDraft } from '../investigations/useDraft.js';
import { Train } from './Shared.js';
import { Compare } from './Compare.js';
import { Archive, Reader } from './Materials.js';
import { Connections, Judgment } from './Reasoning.js';
import { Sheet } from './Sheet.js';
import './rail.css';

const empty = studyState();

export default function RailCase({ onClose }: { onClose: () => void }) {
  const { level, work, saved, started, changeLevel, edit } = useDraft(railway, railStore, empty);
  const [reader, read] = useState<SourceId[] | null>(null);
  const props = { work, level, edit, read };
  return <StudyFrame item={railway} emblem={<Train/>} level={level} work={work} saved={saved} started={started}
    style={{ frame: 'rail-case', main: 'rail-main', print: 'rail-print' }}
    onLevel={changeLevel} onStep={step => edit(s => ({ ...s, step }))} onClose={onClose}
    sources={() => railEvidence(work)}
    exportText={() => railMarkdown(work,level)}
    result={<div className="rail-width"><Sheet work={work} level={level}/></div>}
    overlay={reader && <Reader {...props} ids={reader} onClose={() => read(null)} />}>
    <div className="rail-width" key={level}>
      {work.step === 0 && <Compare {...props} />}
      {work.step === 1 && <Archive {...props} />}
      {work.step === 2 && <Connections {...props} />}
      {work.step === 3 && <Judgment {...props} />}
    </div>
  </StudyFrame>;
}
