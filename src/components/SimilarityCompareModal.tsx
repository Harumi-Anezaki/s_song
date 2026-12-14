import React from 'react';
import type { SimilarityCandidate } from '../types';

interface SimilarityCompareModalProps {
  compareGroup: SimilarityCandidate[];
  selectedForMerge: Set<string>;
  onToggleSelect: (id: string) => void;
  onCommitMerge: () => void;
  onClose: () => void;
}

const SimilarityCompareModal: React.FC<SimilarityCompareModalProps> = ({
  compareGroup,
  selectedForMerge,
  onToggleSelect,
  onCommitMerge,
  onClose,
}) => {
  return (
    <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.7)', zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ backgroundColor: 'var(--bg-base)', width: '90%', maxWidth: '1000px', maxHeight: '90vh', overflowY: 'auto', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
        <div style={{ padding: '20px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between' }}>
          <h3>類似候補の比較・統合</h3>
          <button className="btn btn-primary" disabled={selectedForMerge.size < 2} onClick={onCommitMerge}>
            選択した動画を統合
          </button>
        </div>
        <div style={{ padding: '20px' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-color)' }}>
                <th>対象</th>
                <th>タイトル</th>
                <th>再生数</th>
                <th>時間</th>
                <th>類似度</th>
                <th>注意事項</th>
              </tr>
            </thead>
            <tbody>
              {compareGroup.map(c => (
                <tr key={c.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                  <td style={{ padding: '12px', textAlign: 'center' }}>
                    <input type="checkbox" checked={selectedForMerge.has(c.id)} onChange={() => onToggleSelect(c.id)} />
                  </td>
                  <td style={{ padding: '12px' }}><a href={c.url} target="_blank" rel="noreferrer">{c.title}</a><br/><small>{c.channelTitle}</small></td>
                  <td style={{ padding: '12px' }}>{c.views.toLocaleString()}</td>
                  <td style={{ padding: '12px' }}>{c.durationFormatted}</td>
                  <td style={{ padding: '12px' }}>
                    {c.similarityScore}点<br/>
                    <small style={{ color: 'var(--text-muted)' }}>{c.similarityReasons.join(', ')}</small>
                  </td>
                  <td style={{ padding: '12px', color: 'var(--danger-color)' }}>
                    {c.isCover && <div>Cover</div>}
                    {c.isLive && <div>Live</div>}
                    {c.isRemix && <div>Remix</div>}
                    {c.isAlreadyMerged && <div>統合済</div>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div style={{ padding: '20px', borderTop: '1px solid var(--border-color)', textAlign: 'right' }}>
          <button className="btn btn-secondary" onClick={onClose}>閉じる</button>
        </div>
      </div>
    </div>
  );
};

export default SimilarityCompareModal;
