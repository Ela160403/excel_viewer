import { Component, input, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Analysiswidget } from './analysiswidget/analysiswidget';

interface Widget {
  id: number;
  type: 'continuous' | 'discrete';
  selectedColumn: string | null;
  selectedColumns: string[];
}

@Component({
  selector: 'app-summary-widget',
  standalone: true,
  imports: [CommonModule, Analysiswidget],
  templateUrl: './widgets.html',
  styleUrl: './widgets.css',
})
export class SummaryWidget {
  tableData = input<any[]>([]);
  
  isOpen = signal(false);
  droppedWidgets = signal<Widget[]>([]);
  draggedWidget = signal<{ type: 'analysis' } | null>(null);

  togglePanel(): void {
    this.isOpen.update(v => !v);
  }

  startDrag(): void {
    this.draggedWidget.set({ type: 'analysis' });
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    const widget = this.draggedWidget();
    if (widget) {
      const newWidget: Widget = {
        id: Date.now(),
        type: 'continuous',
        selectedColumn: null,
        selectedColumns: []
      };
      this.droppedWidgets.update(widgets => [...widgets, newWidget]);
      this.draggedWidget.set(null);
    }
  }

  onTypeToggled(widgetId: number): void {
    this.droppedWidgets.update(widgets =>
      widgets.map(w =>
        w.id === widgetId
          ? { ...w, type: w.type === 'continuous' ? 'discrete' : 'continuous', selectedColumn: null, selectedColumns: [] }
          : w
      )
    );
  }

  onColumnToggled(event: { widgetId: number; column: string }): void {
    this.droppedWidgets.update(widgets =>
      widgets.map(w => {
        if (w.id === event.widgetId) {
          const currentSelections = w.selectedColumns || [];
          const isSelected = currentSelections.includes(event.column);
          
          return {
            ...w,
            selectedColumns: isSelected
              ? currentSelections.filter(c => c !== event.column)
              : [...currentSelections, event.column]
          };
        }
        return w;
      })
    );
  }

  onColumnSelected(event: { widgetId: number; column: string }): void {
    this.droppedWidgets.update(widgets =>
      widgets.map(w => (w.id === event.widgetId ? { ...w, selectedColumn: event.column } : w))
    );
  }

  onWidgetRemoved(widgetId: number): void {
    this.droppedWidgets.update(widgets => widgets.filter(w => w.id !== widgetId));
  }

  getWidget(id: number): Widget | undefined {
    return this.droppedWidgets().find(w => w.id === id);
  }
}