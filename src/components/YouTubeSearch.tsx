import React, { useState } from 'react';
import { useAppStore } from '../store/appStore';
import { useDataStore } from '../store/dataStore';
import { fetchYouTubeVideos, buildSimilarityCandidates, hasMergeWarning } from '../utils/youtubeSearchUtils';
import type { SimilarityCandidate } from '../types';
import SimilarityCompareModal from './SimilarityCompareModal';
import { Search, AlertTriangle } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';

const YouTubeSearch: React.FC = () => {
  const { youtubeApiKey, searchKeyword, setSearchKeyword } = useAppStore();
  const { songs, singers, addSinger, mergeToSong, excludedVideoIds, excludeYTVideos } = useDataStore();

  const [minViews, setMinViews] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(false);
  const [results, setResults] = useState<SimilarityCandidate[]>([]);

  // Compare Modal State
  const [compareGroup, setCompareGroup] = useState<SimilarityCandidate[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedForMerge, setSelectedForMerge] = useState<Set<string>>(new Set());

  // Modeless Dialog State for row operations
  const [activeDialogRowId, setActiveDialogRowId] = useState<string | null>(null);

  const searchYouTube = async () => {
    if (!youtubeApiKey) {
      alert('設定画面からYouTube APIキーを入力してください。');
      return;
    }
    if (!searchKeyword.trim()) return;

    setIsLoading(true);
    try {
      if (!singers.some(s => s.name === searchKeyword)) {
        addSinger({
          id: uuidv4(),
          name: searchKeyword,
          liking: '',
          singability: '',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        });
      }

      const fetchedResults = await fetchYouTubeVideos(youtubeApiKey, searchKeyword, minViews);
      setResults(buildSimilarityCandidates(fetchedResults, songs, searchKeyword));
    } catch (err: any) {
      alert(`検索エラー: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const openCompareModal = (groupId: string) => {
    const group = results.filter(r => r.groupId === groupId);
    setCompareGroup(group);
    setSelectedForMerge(new Set());
    setIsModalOpen(true);
  };

  const handleMergeSelection = (id: string) => {
    const next = new Set(selectedForMerge);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedForMerge(next);
  };

  const commitMerge = () => {
    if (selectedForMerge.size < 2) return;
    const itemsToMerge = compareGroup.filter(c => selectedForMerge.has(c.id));

    if (hasMergeWarning(itemsToMerge)) {
      if (!window.confirm('誤統合の可能性を示す警告があります。本当に統合しますか？')) {
        return;
      }
    }

    mergeToSong(null, itemsToMerge);
    setIsModalOpen(false);
    alert('曲DBに新規統合データとして登録しました。タイトルを入力してください。');
  };

  const handleRowExclude = (id: string) => {
    excludeYTVideos([id], searchKeyword);
    setActiveDialogRowId(null);
  };

  const handleRowUpdate = (vid: SimilarityCandidate) => {
    mergeToSong(null, [vid]);
    setActiveDialogRowId(null);
    alert('曲DBに登録しました。');
  };

  const isExcluded = (id: string) => {
    const excludedList = excludedVideoIds[searchKeyword] || [];
    return excludedList.includes(id);
  };

  return (
    <div className="youtube-search-container">
      <header className="content-header">
        <h2 className="content-title">YouTube検索</h2>
        <div className="flex-row">
          <input 
            type="text" 
            placeholder="検索キーワード（歌手名など）" 
            value={searchKeyword}
            onChange={(e) => setSearchKeyword(e.target.value)}
            style={{ width: '250px' }}
          />
          <select value={minViews} onChange={(e) => setMinViews(Number(e.target.value))}>
            <option value={0}>最低再生回数: 制限なし</option>
            <option value={10000000}>最低再生回数: 1000万回</option>
            <option value={100000000}>最低再生回数: 1億回</option>
          </select>
          <button className="btn btn-primary" onClick={searchYouTube} disabled={isLoading}>
            <Search size={16} /> 検索
          </button>
        </div>
      </header>

      <div className="content-body" style={{ padding: '0' }}>
        {isLoading ? (
          <div style={{ padding: '20px', textAlign: 'center' }}>検索中...</div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
            <thead style={{ backgroundColor: 'var(--bg-surface)', borderBottom: '1px solid var(--border-color)', textAlign: 'left' }}>
              <tr>
                <th style={{ padding: '12px' }}>操作</th>
                <th style={{ padding: '12px' }}>タイトル</th>
                <th style={{ padding: '12px' }}>再生数</th>
                <th style={{ padding: '12px' }}>投稿日</th>
                <th style={{ padding: '12px' }}>アカウント</th>
                <th style={{ padding: '12px' }}>時間</th>
                <th style={{ padding: '12px' }}>類似</th>
              </tr>
            </thead>
            <tbody>
              {results.map((res) => {
                const excluded = isExcluded(res.id);
                const merged = res.isAlreadyMerged;
                let bgStyle = {};
                if (excluded) bgStyle = { backgroundColor: 'rgba(255,255,255,0.05)', color: 'var(--text-muted)' };
                else if (merged) bgStyle = { backgroundColor: 'var(--bg-surface-highlight)' };
                else if (res.groupId === 'g1') bgStyle = { backgroundColor: 'var(--group-1)' };
                else if (res.groupId === 'g2') bgStyle = { backgroundColor: 'var(--group-2)' };
                else if (res.groupId === 'g3') bgStyle = { backgroundColor: 'var(--group-3)' };

                return (
                  <tr key={res.id} style={{ borderBottom: '1px solid var(--border-color)', position: 'relative', ...bgStyle }}>
                    <td style={{ padding: '12px' }}>
                      <button className="btn btn-sm btn-secondary" onClick={() => setActiveDialogRowId(res.id)}>操作</button>
                      
                      {activeDialogRowId === res.id && (
                        <div style={{ position: 'absolute', zIndex: 10, backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-color)', padding: '10px', borderRadius: '4px', boxShadow: 'var(--shadow-md)', display: 'flex', gap: '8px', top: '100%' }}>
                          <button className="btn btn-sm btn-primary" onClick={() => handleRowUpdate(res)} disabled={excluded}>登録・更新</button>
                          <button className="btn btn-sm btn-danger" onClick={() => handleRowExclude(res.id)}>除外</button>
                          <button className="btn btn-sm btn-secondary" onClick={() => setActiveDialogRowId(null)}>閉じる</button>
                        </div>
                      )}
                    </td>
                    <td style={{ padding: '12px' }}>
                      <a href={res.url} target="_blank" rel="noreferrer" style={{ color: 'var(--primary-color)', textDecoration: 'none' }}>
                        {res.title}
                      </a>
                    </td>
                    <td style={{ padding: '12px' }}>{res.views.toLocaleString()}</td>
                    <td style={{ padding: '12px' }}>{res.publishedAt}</td>
                    <td style={{ padding: '12px' }}>{res.channelTitle}</td>
                    <td style={{ padding: '12px' }}>{res.durationFormatted}</td>
                    <td style={{ padding: '12px' }}>
                      {res.groupId ? (
                        <div style={{ cursor: 'pointer', color: 'var(--primary-hover)' }} onClick={() => openCompareModal(res.groupId)}>
                          {res.similarityScore >= 85 ? '可能性高' : '可能性あり'} ({res.similarityScore}点)
                          {res.isWarning && <AlertTriangle size={14} style={{ color: 'var(--danger-color)', marginLeft: '4px' }} />}
                        </div>
                      ) : '候補なし'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {isModalOpen && (
        <SimilarityCompareModal
          compareGroup={compareGroup}
          selectedForMerge={selectedForMerge}
          onToggleSelect={handleMergeSelection}
          onCommitMerge={commitMerge}
          onClose={() => setIsModalOpen(false)}
        />
      )}
    </div>
  );
};

export default YouTubeSearch;
