import { Component, input, output, computed } from '@angular/core';
import { CommonModule } from '@angular/common';

/* -----------------------------
   Interfaces for statistics
   ----------------------------- */

// Stats for a single numeric column
interface ColumnStats {
  mean: string; // Average value
  median: string; // Middle value
  mode: string; // Most frequent value
  count: number; // Number of valid numeric values
  countOfNull: number; // Missing / empty values
}

// Stats when multiple columns are combined
interface CombinedStats extends ColumnStats {
  min: string; // Smallest value across all columns
  max: string; // Largest value across all columns
}

@Component({
  selector: 'app-analysiswidget',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './analysiswidget.html',
  styleUrl: './analysiswidget.css',
})
export class Analysiswidget {
  /* -----------------------------
     INPUTS (Data from parent)
     ----------------------------- */

  // Unique id so parent knows which widget triggered events
  widgetId = input.required<number>();

  // Determines which UI to show: numeric or categorical
  widgetType = input.required<'continuous' | 'discrete'>();

  // For continuous analysis → multiple selected columns
  selectedColumns = input<string[]>([]);

  // For discrete analysis → single selected column
  selectedColumn = input<string | null>(null);

  // Entire table data coming from grid / excel
  tableData = input<any[]>([]);

  /* -----------------------------
     OUTPUTS (Events to parent)
     ----------------------------- */

  // User switches between continuous ↔ discrete
  typeToggled = output<number>();

  // User selects / unselects a column
  columnToggled = output<{ widgetId: number; column: string }>();

  // User selects a column in discrete dropdown
  columnSelected = output<{ widgetId: number; column: string }>();

  // User removes the widget
  removed = output<number>();

  /* -----------------------------
     COMPUTED: Extract column names
     ----------------------------- */

  // Automatically gets column names from first row
  columnNames = computed(() => {
    const data = this.tableData();
    if (!data || data.length === 0) return [];

    // Ignore internal "id" column
    return Object.keys(data[0]).filter((key) => key !== 'id');
  });

  /* -----------------------------
     UI helper methods
     ----------------------------- */

  // Check if a column is currently selected
  isColumnSelected(column: string): boolean {
    return this.selectedColumns().includes(column);
  }

  /* -----------------------------
     Detect if column is numeric
     ----------------------------- */

  // Uses first 10 rows only (performance-friendly)
  isColumnContinuous(columnName: string): boolean {
    const data = this.tableData();
    if (!data || data.length === 0) return false;

    const sampleSize = Math.min(10, data.length);
    let numericCount = 0;

    // Count how many values are valid numbers
    for (let i = 0; i < sampleSize; i++) {
      const value = data[i][columnName];

      if (value !== null && value !== undefined && value !== '') {
        const numValue = typeof value === 'number' ? value : Number.parseFloat(value);

        if (!Number.isNaN(numValue) && Number.isFinite(numValue)) {
          numericCount++;
        }
      }
    }

    // If 80% or more are numbers → treat as continuous
    return numericCount >= sampleSize * 0.8;
  }

  /* -----------------------------
     Calculate stats for ONE column
     ----------------------------- */

  calculateStats(columnName: string): ColumnStats | null {
    const data = this.tableData();
    if (!data || data.length === 0) return null;

    // Remove null / empty values
    const values = data
      .map((row) => row[columnName])
      .filter((v) => v !== null && v !== undefined && v !== '');

    if (values.length === 0) return null;

    // Convert values to numbers
    const numericValues = values
      .map((v) => (typeof v === 'number' ? v : Number.parseFloat(v)))
      .filter((v) => !Number.isNaN(v) && Number.isFinite(v));

    if (numericValues.length === 0) return null;

    // Sort for median calculation
    const sorted = [...numericValues].sort((a, b) => a - b);

    // Mean
    const sum = numericValues.reduce((acc, val) => acc + val, 0);
    const mean = sum / numericValues.length;

    // Median
    const median =
      sorted.length % 2 === 0
        ? (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2
        : sorted[Math.floor(sorted.length / 2)];

    // Mode (most frequent value)
    const frequency: Record<string, number> = {};
    numericValues.forEach((val) => {
      const key = val.toFixed(2);
      frequency[key] = (frequency[key] || 0) + 1;
    });

    const maxFreq = Math.max(...Object.values(frequency));
    const mode = Object.keys(frequency).find((key) => frequency[key] === maxFreq) || '0';

    // Count of missing values
    const countNull = data.length - values.length;

    return {
      mean: mean.toFixed(2),
      median: median.toFixed(2),
      mode,
      count: numericValues.length,
      countOfNull: countNull,
    };
  }

  /* -----------------------------
     Combined stats (multiple columns)
     ----------------------------- */

  calculateCombinedStats(columnNames: string[]): CombinedStats | null {
    const data = this.tableData();
    if (!data || data.length === 0 || columnNames.length === 0) return null;

    const allNumericValues: number[] = [];
    let totalNullCount = 0;

    // Collect numeric values from all columns
    columnNames.forEach((colName) => {
      const values = data
        .map((row) => row[colName])
        .filter((v) => v !== null && v !== undefined && v !== '');

      totalNullCount += data.length - values.length;

      const numericValues = values
        .map((v) => (typeof v === 'number' ? v : Number.parseFloat(v)))
        .filter((v) => !Number.isNaN(v) && Number.isFinite(v));

      allNumericValues.push(...numericValues);
    });

    if (allNumericValues.length === 0) return null;

    const sorted = [...allNumericValues].sort((a, b) => a - b);
    const sum = allNumericValues.reduce((acc, val) => acc + val, 0);

    const mean = sum / allNumericValues.length;
    const median =
      sorted.length % 2 === 0
        ? (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2
        : sorted[Math.floor(sorted.length / 2)];

    const frequency: Record<string, number> = {};
    allNumericValues.forEach((val) => {
      const key = val.toFixed(2);
      frequency[key] = (frequency[key] || 0) + 1;
    });

    const maxFreq = Math.max(...Object.values(frequency));
    const mode = Object.keys(frequency).find((key) => frequency[key] === maxFreq) || '0';

    return {
      mean: mean.toFixed(2),
      median: median.toFixed(2),
      mode,
      count: allNumericValues.length,
      countOfNull: totalNullCount,
      min: Math.min(...allNumericValues).toFixed(2),
      max: Math.max(...allNumericValues).toFixed(2),
    };
  }

  /* -----------------------------
     Discrete (categorical) logic
     ----------------------------- */

  // Count occurrences of each value
  getDiscreteValues(columnName: string): Record<string, number> {
    const data = this.tableData();
    if (!data || data.length === 0) return {};

    const counts: Record<string, number> = {};
    data.forEach((row) => {
      const val = row[columnName];
      if (val !== null && val !== undefined) {
        const key = String(val);
        counts[key] = (counts[key] || 0) + 1;
      }
    });

    return counts;
  }

  // Convert object to array for *ngFor
  getDiscreteEntries(columnName: string): [string, number][] {
    return Object.entries(this.getDiscreteValues(columnName));
  }

  /* -----------------------------
     Event emitters
     ----------------------------- */

  onToggleType(): void {
    this.typeToggled.emit(this.widgetId());
  }

  onToggleColumn(column: string): void {
    this.columnToggled.emit({ widgetId: this.widgetId(), column });
  }

  onSelectColumn(column: string): void {
    this.columnSelected.emit({ widgetId: this.widgetId(), column });
  }

  onRemove(): void {
    this.removed.emit(this.widgetId());
  }
}
