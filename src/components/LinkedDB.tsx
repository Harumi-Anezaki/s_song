import React, { useState, useEffect } from 'react';
import { useViewStore } from '../store/viewStore';
import { useDataStore } from '../store/dataStore';
import DataTable from './DataTable';
import LinkedDBSettingsPanel from './LinkedDBSettingsPanel';
import type { ViewSetting } from '../types';
import { v4 as uuidv4 } from 'uuid';
import { Plus, Settings2, Trash2, Copy, Edit3, AlignLeft, Search as SearchIcon } from 'lucide-react';
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import type { DragEndEvent } from '@dnd-kit/core';
import { SortableContext, sortableKeyboardCoordinates, horizontalListSortingStrategy } from '@dnd-kit/sortable';
import { SortableItem } from './SortableItem';
import { processLinkedViewData } from '../utils/dataStoreUtils';

const LinkedDB: React.FC = () => {
  const { views, addView, updateView, deleteView, lastOpenedViewId, setLastOpenedViewId, reorderViews } = useViewStore();
  const { songs, singers } = useDataStore();
  
  const [activeViewId, setActiveViewId] = useState<string | null>(lastOpenedViewId);
  const [showSettings, setShowSettings] = useState(false);
  const [localSearch, setLocalSearch] = useState('');
  
  useEffect(() => {
    if (views.length > 0 && !activeViewId) {
      setActiveViewId(views[0].id);
    }
  }, [views, activeViewId]);

  useEffect(() => {
    if (activeViewId) {
      setLastOpenedViewId(activeViewId);
    }
  }, [activeViewId, setLastOpenedViewId]);

  const activeView = views.find(v => v.id === activeViewId);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleInitialSetup = (sourceDb: 'songs' | 'singers') => {
    const defaultCols = sourceDb === 'songs' 
      ? ['title', 'mainSingerId', 'views', 'urls', 'calcViewsPerDay']
      : ['name', 'liking', 'singability'];
      
    const newView: ViewSetting = {
      id: uuidv4(),
      name: `初期ビュー (${sourceDb === 'songs' ? '曲' : '歌手'})`,
      sourceDb,
      columns: defaultCols.map((c, i) => ({ id: c, visible: true, width: 150, order: i })),
      filters: [],
      filterOperator: 'AND',
      sorts: [],
      wrapText: false
    };
    addView(newView);
    setActiveViewId(newView.id);
  };

  const handleAddView = () => {
    if (!activeView) return;
    const newView: ViewSetting = {
      ...activeView,
      id: uuidv4(),
      name: `${activeView.name} (コピー)`,
    };
    addView(newView);
    setActiveViewId(newView.id);
  };

  const handleDeleteView = (id: string) => {
    if (views.length <= 1) {
      alert('最後の1つのビューは削除できません。');
      return;
    }
    if (window.confirm('このビューを削除しますか？')) {
      deleteView(id);
      if (activeViewId === id) {
        setActiveViewId(views.find(v => v.id !== id)?.id || null);
      }
    }
  };

  const handleRenameView = (id: string) => {
    const view = views.find(v => v.id === id);
    if (!view) return;
    const newName = window.prompt('新しいビュー名:', view.name);
    if (newName && newName.trim()) {
      updateView(id, { name: newName.trim() });
    }
  };

  const handleDragEndTabs = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      const oldIndex = views.findIndex((v) => v.id === active.id);
      const newIndex = views.findIndex((v) => v.id === over.id);
      reorderViews(oldIndex, newIndex);
    }
  };

  const toggleWrap = () => {
    if (activeView) {
      updateView(activeView.id, { wrapText: !activeView.wrapText });
    }
  };

  if (views.length === 0) {
    return (
      <div className="linked-db-container" style={{ padding: '40px', textAlign: 'center' }}>
        <h2>初回設定</h2>
        <p style={{ margin: '20px 0', color: 'var(--text-muted)' }}>参照元DBを選択してください</p>
        <div style={{ display: 'flex', gap: '20px', justifyContent: 'center' }}>
          <button className="btn btn-primary" onClick={() => handleInitialSetup('songs')}>曲DBを参照</button>
          <button className="btn btn-secondary" onClick={() => handleInitialSetup('singers')}>歌手DBを参照</button>
        </div>
      </div>
    );
  }

  const processedData = processLinkedViewData(activeView, songs, singers, localSearch);

  return (
    <div className="linked-db-container" style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <header className="content-header" style={{ paddingBottom: '0' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', alignItems: 'center', paddingBottom: '20px' }}>
          <h2 className="content-title">リンクドDB</h2>
          <div className="flex-row">
            {activeView && (
              <div style={{ display: 'flex', alignItems: 'center', border: '1px solid var(--border-color)', borderRadius: '4px', padding: '4px 8px', backgroundColor: 'var(--bg-base)' }}>
                <SearchIcon size={14} color="var(--text-muted)" />
                <input 
                  type="text" 
                  placeholder="ビュー内検索..." 
                  value={localSearch}
                  onChange={(e) => setLocalSearch(e.target.value)}
                  style={{ border: 'none', outline: 'none', background: 'transparent', padding: '0 8px', color: 'var(--text-primary)', width: '150px' }}
                />
              </div>
            )}
            <button className={`btn btn-sm ${activeView?.wrapText ? 'btn-primary' : 'btn-secondary'}`} onClick={toggleWrap} title="折り返し表示">
              <AlignLeft size={16} />
            </button>
            <button className="btn btn-secondary btn-sm" onClick={() => setShowSettings(!showSettings)}>
              <Settings2 size={16} /> 表示設定
            </button>
          </div>
        </div>
        
        {/* Sortable Tabs */}
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEndTabs}>
          <div style={{ display: 'flex', gap: '10px', overflowX: 'auto', paddingBottom: '1px' }}>
            <SortableContext items={views.map(v => v.id)} strategy={horizontalListSortingStrategy}>
              {views.map(view => (
                <SortableItem key={view.id} id={view.id}>
                  <div 
                    style={{
                      padding: '8px 16px',
                      backgroundColor: activeViewId === view.id ? 'var(--bg-surface-hover)' : 'transparent',
                      borderTop: `2px solid ${activeViewId === view.id ? 'var(--primary-color)' : 'transparent'}`,
                      borderRight: '1px solid var(--border-color)',
                      borderLeft: '1px solid var(--border-color)',
                      borderTopLeftRadius: '4px',
                      borderTopRightRadius: '4px',
                      cursor: 'grab',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px'
                    }}
                    onClick={() => setActiveViewId(view.id)}
                  >
                    <span onDoubleClick={(e) => { e.stopPropagation(); handleRenameView(view.id); }}>{view.name}</span>
                    {activeViewId === view.id && (
                      <div style={{ display: 'flex', gap: '4px', marginLeft: '8px' }}>
                        <Edit3 size={12} color="var(--text-muted)" style={{ cursor: 'pointer' }} onClick={(e) => { e.stopPropagation(); handleRenameView(view.id); }} />
                        <Copy size={12} color="var(--text-muted)" style={{ cursor: 'pointer' }} onClick={(e) => { e.stopPropagation(); handleAddView(); }} />
                        {views.length > 1 && (
                          <Trash2 size={12} color="var(--danger-color)" style={{ cursor: 'pointer' }} onClick={(e) => { e.stopPropagation(); handleDeleteView(view.id); }} />
                        )}
                      </div>
                    )}
                  </div>
                </SortableItem>
              ))}
            </SortableContext>
            <button className="btn btn-sm" style={{ alignSelf: 'center', marginLeft: '10px' }} onClick={handleAddView}>
              <Plus size={16} />
            </button>
          </div>
        </DndContext>
      </header>
      
      <div className="content-body" style={{ padding: '0', overflowX: 'auto', display: 'flex' }}>
        {showSettings && activeView && (
          <LinkedDBSettingsPanel
            activeView={activeView}
            onUpdateView={(updates) => updateView(activeView.id, updates)}
          />
        )}
        
        <div style={{ flexGrow: 1, overflowX: 'auto' }}>
          {activeView && (
            <DataTable 
              type={activeView.sourceDb} 
              data={processedData} 
              visibleColumns={activeView.columns.filter(c => c.visible).map(c => c.id)}
              wrapText={activeView.wrapText}
            />
          )}
        </div>
      </div>
    </div>
  );
};

export default LinkedDB;
