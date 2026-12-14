import React from 'react';
import type { ViewSetting } from '../types';
import { GripVertical } from 'lucide-react';
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import type { DragEndEvent } from '@dnd-kit/core';
import { arrayMove, SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { SortableItem } from './SortableItem';
import FilterSortBuilder from './FilterSortBuilder';

interface LinkedDBSettingsPanelProps {
  activeView: ViewSetting;
  onUpdateView: (updates: Partial<ViewSetting>) => void;
}

const LinkedDBSettingsPanel: React.FC<LinkedDBSettingsPanelProps> = ({ activeView, onUpdateView }) => {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleDragEndColumns = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      const oldIndex = activeView.columns.findIndex((c) => c.id === active.id);
      const newIndex = activeView.columns.findIndex((c) => c.id === over.id);
      const newCols = arrayMove(activeView.columns, oldIndex, newIndex);
      onUpdateView({ columns: newCols.map((c, i) => ({ ...c, order: i })) });
    }
  };

  return (
    <div style={{ width: '250px', backgroundColor: 'var(--bg-surface)', borderRight: '1px solid var(--border-color)', padding: '20px', flexShrink: 0, overflowY: 'auto' }}>
      <h4 style={{ marginBottom: '15px' }}>表示カラム設定 (ドラッグで並び替え)</h4>
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEndColumns}>
        <SortableContext items={activeView.columns.map(c => c.id)} strategy={verticalListSortingStrategy}>
          <div style={{ fontSize: '13px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {activeView.columns.map(col => (
              <SortableItem key={col.id} id={col.id} style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'grab', padding: '4px', backgroundColor: 'var(--bg-base)', borderRadius: '4px', border: '1px solid var(--border-color)' }}>
                <GripVertical size={14} color="var(--text-muted)" />
                <input 
                  type="checkbox" 
                  checked={col.visible}
                  onChange={(e) => {
                    const newCols = activeView.columns.map(c => c.id === col.id ? { ...c, visible: e.target.checked } : c);
                    onUpdateView({ columns: newCols });
                  }}
                />
                <span style={{ flexGrow: 1 }}>{col.id}</span>
              </SortableItem>
            ))}
          </div>
        </SortableContext>
      </DndContext>
      <FilterSortBuilder view={activeView} onUpdate={onUpdateView} />
    </div>
  );
};

export default LinkedDBSettingsPanel;
