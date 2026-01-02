import { Injectable, inject } from '@angular/core';
import { GridApi, ColDef } from 'ag-grid-community';
import { TableService } from './table.service';
import { UndoRedoService } from './undo-redo.service';
import { ToastService } from '../pages/toast/toast.service';
export interface GridState {
  rowData: any[];
  colDefs: ColDef[];
}

export interface OperationResult {
  success: boolean;
  newState?: GridState;
  message?: string;
}


interface RowOperationParams {
  gridApi: GridApi;
  newData: any[];
  previousData: any[];
  searchText: string;
  successMessage: string;
  undoMessage: string;
  selectIndex?: number;
  toastType?: 'success' | 'info' | 'warning';
}

interface ColumnOperationParams {
  gridApi: GridApi;
  result: { colDefs: ColDef[]; rowData: any[] };
  previousColDefs: ColDef[];
  previousRowData: any[];
  searchText: string;
  message: string;
  toastType: 'success' | 'warning';
}

@Injectable({
  providedIn: 'root',
})
export class GridOperationsService {
  private readonly tableService = inject(TableService);
  private readonly undoRedoService = inject(UndoRedoService);
  private readonly toastService = inject(ToastService);

  /* ---------- ROW OPERATIONS ---------- */

  addRowTop(gridApi: GridApi, currentState: GridState, searchText: string): void {
    const { rowData, colDefs } = currentState;
    const previousData = [...rowData];
    const newData = this.tableService.addRowTop(rowData, colDefs);

    this.executeRowOperation({
      gridApi,
      newData,
      previousData,
      searchText,
      successMessage: 'Row added at top',
      undoMessage: 'Add row (top) undone',
    });
  }

  addRowBottom(gridApi: GridApi, currentState: GridState, searchText: string): void {
    const { rowData, colDefs } = currentState;
    const previousData = [...rowData];
    const newData = this.tableService.addRowBottom(rowData, colDefs);

    this.executeRowOperation({
      gridApi,
      newData,
      previousData,
      searchText,
      successMessage: 'Row added at bottom',
      undoMessage: 'Add row (bottom) undone',
    });
  }

  insertRowBelowSelected(
    gridApi: GridApi,
    currentState: GridState,
    searchText: string
  ): OperationResult {
    const selectedNodes = gridApi.getSelectedNodes();

    if (selectedNodes.length === 0) {
      this.toastService.show('Please select a row to insert below', 'error', 3000);
      return { success: false };
    }

    const { rowData, colDefs } = currentState;
    const insertIndex = selectedNodes[0].rowIndex! + 1;
    const previousData = [...rowData];
    const newRow = this.createEmptyRow(colDefs);
    const newData = [...rowData];

    newData.splice(insertIndex, 0, newRow);

    this.executeRowOperation({
      gridApi,
      newData,
      previousData,
      searchText,
      successMessage: 'Row added below',
      undoMessage: 'Insert row undone',
      selectIndex: insertIndex,
    });

    return { success: true };
  }

  removeSelectedRows(
    gridApi: GridApi,
    currentState: GridState,
    searchText: string
  ): OperationResult {
    const selectedNodes = gridApi.getSelectedNodes();

    if (selectedNodes.length === 0) {
      this.toastService.show('Please select at least one row to delete', 'warning');
      return { success: false };
    }

    const { rowData, colDefs } = currentState;
    const previousData = [...rowData];
    const newData = this.tableService.removeSelectedRows(rowData, gridApi);
    console.log(colDefs);
    this.executeRowOperation({
      gridApi,
      newData,
      previousData,
      searchText,
      successMessage: 'Row deleted',
      undoMessage: 'Delete row undone',
      toastType: 'warning',
    });

    return { success: true };
  }

  /* ---------- COLUMN OPERATIONS ---------- */

  addColumn(
    gridApi: GridApi,
    columnName: string,
    currentState: GridState,
    searchText: string
  ): OperationResult {
    const { rowData, colDefs } = currentState;
    const previousColDefs = [...colDefs];
    const previousRowData = [...rowData];
    const result = this.tableService.addColumn(columnName, rowData, colDefs);

    this.executeColumnOperation({
      gridApi,
      result,
      previousColDefs,
      previousRowData,
      searchText,
      message: 'Column added',
      toastType: 'success',
    });

    return { success: true, newState: result };
  }

  removeColumn(
    gridApi: GridApi,
    colId: string,
    currentState: GridState,
    searchText: string
  ): OperationResult {
    const { rowData, colDefs } = currentState;

    // Find column by colId (which is the same as field in most cases)
    const columnToRemove = colDefs.find((col) => col.field === colId);

    if (!columnToRemove) {
      this.toastService.show(`Column "${colId}" does not exist.`, 'error', 4000);
      return { success: false };
    }

    // Validate not removing last column
    if (colDefs.length <= 1) {
      this.toastService.show(
        'Cannot remove the only remaining column. Add another column first.',
        'warning',
        4000
      );
      return { success: false };
    }

    // Check if column is empty
    if (this.isColumnEmpty(colId, rowData)) {
      this.toastService.show(`Removing empty column "${colId}"`, 'info', 3000);
    }

    const previousColDefs = [...colDefs];
    const previousRowData = [...rowData];
    const result = this.tableService.removeColumn(colId, rowData, colDefs);

    this.executeColumnOperation({
      gridApi,
      result,
      previousColDefs,
      previousRowData,
      searchText,
      message: `Column "${colId}" removed successfully`,
      toastType: 'warning',
    });

    return { success: true, newState: result };
  }
  /* ---------- COLUMN FREEZE/UNFREEZE ---------- */

  freezeColumn(gridApi: GridApi, colId: string | null): OperationResult {
    if (!colId) {
      this.toastService.show('No column selected', 'warning');
      return { success: false };
    }

    //geting the entire state which is rows and columns
    const currentState = gridApi.getColumnState();

    const column = currentState.find((c) => c.colId === colId);
  
    console.log(colId);
    
    if (!column) {
      this.toastService.show('Column not found', 'error');
      return { success: false };
    }

    if (column.pinned === 'left') {
      this.toastService.show('Column already frozen', 'info');
      return { success: false };
    }

    // Capture the specific column's previous pinned state
    const previousPinned = column.pinned;

    this.undoRedoService.execute({
      redo: () => {
        gridApi.applyColumnState({
          state: [{ colId, pinned: 'left' }],
          applyOrder: true,
        });
        this.toastService.show('Column frozen', 'success');
      },
      undo: () => {
        gridApi.applyColumnState({
          state: [{ colId, pinned: previousPinned }],
          applyOrder: true,
        });
        this.toastService.show('Freeze undone', 'info');
      },
    });

    return { success: true };
  }

  unfreezeColumn(gridApi: GridApi, colId: string | null): OperationResult {
    if (!colId) {
      this.toastService.show('No column selected', 'warning');
      return { success: false };
    }

    const currentState = gridApi.getColumnState();
    const column = currentState.find((c) => c.colId === colId);

    if (!column) {
      this.toastService.show('Column not found', 'error');
      return { success: false };
    }

    if (!column.pinned) {
      this.toastService.show('Column is not frozen', 'info');
      return { success: false };
    }

    // Capture the specific column's previous pinned state
    const previousPinned = column.pinned;

    this.undoRedoService.execute({
      redo: () => {
        gridApi.applyColumnState({
          state: [{ colId, pinned: null }],
          applyOrder: true,
        });
        this.toastService.show('Column unfrozen', 'success');
      },
      undo: () => {
        gridApi.applyColumnState({
          state: [{ colId, pinned: previousPinned }],
          applyOrder: true,
        });
        this.toastService.show('Unfreeze undone', 'info');
      },
    });

    return { success: true };
  }

  /* ---------- CELL EDIT HANDLER ---------- */

  handleCellEdit(event: any, gridApi: GridApi, onUpdate: () => void): void {
    const { data, colDef, oldValue, newValue } = event;

    if (oldValue === newValue) return;

    const field = colDef.field;
    this.undoRedoService.execute({
      redo: () => {
        data[field] = newValue;
        gridApi.applyTransaction({ update: [data] });
        onUpdate();
      },
      undo: () => {
        data[field] = oldValue;
        gridApi.applyTransaction({ update: [data] });
        onUpdate();
      },
    });
  }

  /* ---------- PRIVATE HELPER METHODS ---------- */

  private executeRowOperation(params: RowOperationParams): void {
    const {
      gridApi,
      newData,
      previousData,
      searchText,
      successMessage,
      undoMessage,
      selectIndex,
      toastType = 'success',
    } = params;

    this.undoRedoService.execute({
      redo: () => {
        gridApi.setGridOption('rowData', newData);
        this.reapplySearch(gridApi, searchText);

        if (selectIndex !== undefined) {
          setTimeout(() => {
            gridApi.getDisplayedRowAtIndex(selectIndex)?.setSelected(true);
          });
        }

        this.toastService.show(successMessage, toastType);
      },
      undo: () => {
        gridApi.setGridOption('rowData', previousData);
        this.reapplySearch(gridApi, searchText);
        this.toastService.show(undoMessage, 'info');
      },
    });
  }

  private executeColumnOperation(params: ColumnOperationParams): void {
    const { gridApi, result, previousColDefs, previousRowData, searchText, message, toastType } =
      params;

    this.undoRedoService.execute({
      redo: () => {
        // Update column definitions first
        gridApi.setGridOption('columnDefs', result.colDefs);
        // Then update row data
        gridApi.setGridOption('rowData', result.rowData);
        // Force refresh
        gridApi.refreshCells({ force: true });
        this.reapplySearch(gridApi, searchText);
        setTimeout(() => gridApi.sizeColumnsToFit(), 100);
        this.toastService.show(message, toastType);
      },
      undo: () => {
        gridApi.setGridOption('columnDefs', previousColDefs);
        gridApi.setGridOption('rowData', previousRowData);
        gridApi.refreshCells({ force: true });
        this.reapplySearch(gridApi, searchText);
        setTimeout(() => gridApi.sizeColumnsToFit(), 100);
        this.toastService.show('Column operation undone', 'info');
      },
    });
  }

  private createEmptyRow(colDefs: ColDef[]): any {
    const newRow: any = {};
    colDefs.forEach((col) => {
      if (col.field) {
        newRow[col.field] = '';
      }
    });
    return newRow;
  }

  private isColumnEmpty(columnName: string, rowData: any[]): boolean {
    if (!rowData.length) return true;

    return rowData.every(
      (row) =>
        row[columnName] === undefined ||
        row[columnName] === null ||
        row[columnName] === '' ||
        (typeof row[columnName] === 'string' && row[columnName].trim() === '')
    );
  }

  private reapplySearch(gridApi: GridApi, searchText: string): void {
    if (searchText) {
      setTimeout(() => {
        gridApi.setGridOption('quickFilterText', searchText);
      }, 100);
    }
  }
}
