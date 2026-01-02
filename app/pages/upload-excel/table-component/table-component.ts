// table-component.ts (Ultra-Compact Version - ~280 lines)
import {
  Component,
  effect,
  input,
  output,
  ViewChild,
  inject,
  HostListener,
  signal,
} from '@angular/core';
import { AgGridAngular } from 'ag-grid-angular';
import { ColDef, GridOptions, GridApi, GridReadyEvent, themeQuartz } from 'ag-grid-community';
import { TableService } from '../../../sevices/table.service';
import { Search } from '../search/search';
import { Popup } from '../popup/popup';
import { UndoRedoComponent } from '../undoredo/undoredo';
import { ToastComponent } from '../../toast/toast';
import { ContextMenuComponent, ContextAction } from '../../contextmenu/contextmenu';
import { ToastService } from '../../toast/toast.service';
import { RowPreviewComponent } from './row-preview/row-preview';
import { GridOperationsService,OperationResult } from '../../../sevices/GridOperationsService .service';
import { SummaryWidget } from '../../widgets/widgets';



@Component({
  selector: 'app-table-component',
  standalone: true,
  imports: [
    AgGridAngular,
    Search,
    Popup,
    UndoRedoComponent,
    ToastComponent,
    ContextMenuComponent,
    RowPreviewComponent,
    SummaryWidget,
  ],
  templateUrl: './table-component.html',
  styleUrls: ['./table-component.css'],
})
export class TableComponent {
  
  //1
  constructor() {
    effect(() => this.initializeTableData(this.tableData()));
  }
  
  private initializeTableData(data: any[]): void {
    if (!data || data.length === 0) {
      this.rowData = [];
      this.colDefs = [];
      return;
    }
    this.colDefs = this.tableService.generateColumns(data);
    this.rowData = [...data];
    if (this.gridApi) this.updateGrid();
  }
  
  //making the grid to be controlled
  onGridReady(event: GridReadyEvent): void {
    this.gridApi = event.api;
    this.initializeGrid();
  }
  //initalizing the grid
  private initializeGrid(): void {
    if (this.rowData.length > 0) this.updateGrid();
    this.applySearchIfExists();
    this.scheduleColumnSizeFit(300);
  }
  //rednering the grid
  private updateGrid(): void {
    this.gridApi.setGridOption('rowData', this.rowData);
    this.gridApi.setGridOption('columnDefs', this.colDefs);
    this.applySearchIfExists();
    this.scheduleColumnSizeFit(200);
  }
  //user search
  onSearch(value: string): void {
    this.searchText = value;
    if (!this.gridApi) return;
    this.gridApi.setGridOption('quickFilterText', value);
    setTimeout(() => this.gridApi.redrawRows(), 100);
  }

  @ViewChild(AgGridAngular) agGrid!: AgGridAngular;
  private readonly tableService = inject(TableService);
  private readonly gridOpsService = inject(GridOperationsService);
  private readonly toastService = inject(ToastService);
  
  tableData = input<any[]>([]);
  updatedData = output<any[]>();
  
  rowData: any[] = [];
  colDefs: ColDef[] = [];
  gridApi!: GridApi;
  searchText = '';
  showPopup = signal(false);
  popupConfig = {
    title: '',
    label: '',
    placeholder: '',
    submitText: 'Submit',
    action: '' as 'addColumn' | '',
  };
  
  selectedColumnId: string | null = null;
  showContextMenu = signal(false);
  menuX = 0;
  menuY = 0;
  showRowPreview = signal(false);
  selectedRowData = signal<Record<string, unknown> | null>(null);

  private readonly contextActionHandlers = new Map<ContextAction, () => void>([
    ['addRowTop', () => this.addRowTop()],
    ['addRowBottom', () => this.addRowBottom()],
    ['insertRow', () => this.insertRow()],
    ['deleteRow', () => this.removeSelectedRow()],
    ['addColumn', () => this.addColumn()],
    ['removeColumn', () => this.handleRemoveColumn()],
    ['freezeColumn', () => this.handleFreezeColumn()],
    ['unfreezeColumn', () => this.handleUnfreezeColumn()],
    ['maximizeRow', () => this.handleMaximizeRow()],
    
  ]);

  private readonly popupActionHandlers = new Map<string, (value: string) => OperationResult>([
    [
      'addColumn',
      (v) =>
        this.gridOpsService.addColumn(this.gridApi, v, this.getCurrentState(), this.searchText),
    ],
  ]);

  private readonly exportHandlers = new Map<'csv' | 'excel' | 'pdf', () => void>([
    ['csv', () => this.tableService.exportCSV(this.agGrid.api)],
    ['excel', () => this.tableService.exportExcel(this.agGrid.api)],
    ['pdf', () => this.tableService.exportPDF(this.agGrid.api, this.colDefs)],
  ]);

  myTheme = themeQuartz.withParams({
    backgroundColor: 'rgba(255, 255, 255, 1)',
    foregroundColor: 'rgba(0, 0, 0, 1)',
    headerTextColor: 'rgba(255, 255, 255, 1)',
    headerBackgroundColor: 'rgba(232, 113, 109, 1)',
    oddRowBackgroundColor: 'rgba(0, 0, 0, 0.03)',
    headerColumnResizeHandleColor: 'rgba(255, 255, 255, 1)',
  });

//   Row height → vertical size of a row
// Column width → horizontal size of a column

  gridOptions: GridOptions = {
    theme: this.myTheme,
    pagination: true,
 headerHeight: 100, rowHeight: 80,
    paginationPageSize: 20,
    paginationPageSizeSelector: [10, 20, 50, 100],
    localeText: { pageSizeSelectorLabel: 'Row Size' },
    rowSelection: { mode: 'multiRow' },
    onCellValueChanged: (event) => this.handleCellEdit(event),
    onGridReady: (event) => this.onGridReady(event),

    //This is used later for:
    // Freeze column
    // Maximize row
    // Remove column
    onCellContextMenu: (event) => {
      this.selectedColumnId = event.column?.getColId() ?? null;
      this.selectedRowData.set(event.data ?? null);
    },
    icons: { filter: '<i class="bi bi-funnel-fill"></i>' },
    defaultColDef: {
      flex: 1,
      minWidth: 200,
      filter: true,
      
       headerClass: 'center-header', 
      sortable: true,
      resizable: true,
      filterParams: { suppressAndOrCondition: true },
       cellStyle: {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',  
  borderRight: '2px solid #999',
  borderLeft: '1px solid #dde2eb',
},
    },
  };




  addRowTop(): void {
    this.executeRowOperation(() =>
      this.gridOpsService.addRowTop(this.gridApi, this.getCurrentState(), this.searchText)
    );
  }

  addRowBottom(): void {
    this.executeRowOperation(() =>
      this.gridOpsService.addRowBottom(this.gridApi, this.getCurrentState(), this.searchText)
    );
  }
  
  insertRow(): void {
    this.executeRowOperation(() =>
      this.gridOpsService.insertRowBelowSelected(
        this.gridApi,
        this.getCurrentState(),
        this.searchText
      )
    );
  }

  removeSelectedRow(): void {
    this.executeRowOperation(() =>
      this.gridOpsService.removeSelectedRows(this.gridApi, this.getCurrentState(), this.searchText)
    );
  }

  addColumn(): void {
    if (!this.gridApi) return;
    this.showColumnPopup(
      'Add New Column',
      'Column Name:',
      'Enter column name',
      'Add Column',
      'addColumn'
    );
  }

  onPopupSubmit(value: string): void {
    if (!value.trim() || !this.gridApi) {
      this.resetPopup();
      return;
    }
    const result = this.handlePopupAction(value);
    if (result?.newState) {
      this.colDefs = result.newState.colDefs;
      this.rowData = result.newState.rowData;
    }
    this.updateRowDataFromGrid();
    this.resetPopup();
  }

  onPopupClose(): void {
    this.resetPopup();
  }

  @HostListener('contextmenu', ['$event'])
  openContextMenu(event: MouseEvent): void {
    event.preventDefault();
    const menuWidth = 250,
      menuHeight = 400;
    const viewportWidth = window.innerWidth,
      viewportHeight = window.innerHeight;
    this.menuX = Math.min(Math.max(event.clientX, 10), viewportWidth - menuWidth - 10);
    this.menuY = Math.min(Math.max(event.clientY, 10), viewportHeight - menuHeight - 10);
    this.showContextMenu.set(true);
  }

  @HostListener('document:click')
  closeMenu(): void {
    this.showContextMenu.set(false);
    this.selectedColumnId = null;
  }

  onContextAction(action: ContextAction): void {
    if (!this.gridApi) {
      this.toastService.show('Grid not ready', 'error');
      return;
    }
    this.contextActionHandlers.get(action)?.();
    this.showContextMenu.set(false);
  }

  export(type: 'csv' | 'excel' | 'pdf'): void {
    if (!this.agGrid?.api) return;
    this.exportHandlers.get(type)?.();
  }

  getVisibleRowCount(): number {
    return this.gridApi?.getDisplayedRowCount() ?? 0;
  }

  getTotalRowCount(): number {
    return this.gridApi?.getRenderedNodes().length ?? 0;
  }

  private executeRowOperation(operation: () => void): void {
    if (!this.gridApi) return;
    operation();
    this.updateRowDataFromGrid();
  }

  private handleRemoveColumn(): void {
    if (!this.validateColumnSelection('remove')) return;
    const result = this.gridOpsService.removeColumn(
      this.gridApi,
      this.selectedColumnId!,
      this.getCurrentState(),
      this.searchText
    );
    this.updateStateFromResult(result);
  }

  private handleFreezeColumn(): void {
    if (!this.validateColumnSelection('freeze')) return;
    this.gridOpsService.freezeColumn(this.gridApi, this.selectedColumnId);
  }

  private handleUnfreezeColumn(): void {
    if (!this.validateColumnSelection('unfreeze')) return;
    this.gridOpsService.unfreezeColumn(this.gridApi, this.selectedColumnId);
  }

  private handleMaximizeRow(): void {
    if (!this.selectedRowData()) {
      this.toastService.show('No row selected', 'warning');
      return;
    }
    this.showRowPreview.set(true);
  }

  private validateColumnSelection(action: string): boolean {
    if (this.selectedColumnId) return true;
    this.toastService.show(`Please right-click on a column to ${action}`, 'warning');
    return false;
  }

  private updateStateFromResult(result: OperationResult): void {
    if (result.success && result.newState) {
      this.colDefs = result.newState.colDefs;
      this.rowData = result.newState.rowData;
    }
    this.updateRowDataFromGrid();
  }

  private handleCellEdit(event: any): void {
    this.gridOpsService.handleCellEdit(event, this.gridApi, () => this.emitChanges());
  }


//checkign search exists 
  private applySearchIfExists(): void {
    if (this.searchText) {
      setTimeout(() => this.gridApi.setGridOption('quickFilterText', this.searchText), 100);
    }
  }

  private getCurrentState() {
    return { rowData: this.rowData, colDefs: this.colDefs };
  }

  //data sync
  private updateRowDataFromGrid(): void {
    const allRows: any[] = [];
    this.gridApi.forEachNode((node) => {
      if (node.data) allRows.push(node.data);
    });
    this.rowData = allRows;
    this.emitChanges();
  }

  private handlePopupAction(value: string): OperationResult | null {
    const handler = this.popupActionHandlers.get(this.popupConfig.action);
    return handler ? handler(value) : null;
  }

  private showColumnPopup(
    title: string,
    label: string,
    placeholder: string,
    submitText: string,
    action: typeof this.popupConfig.action
  ): void {
    this.popupConfig = { title, label, placeholder, submitText, action };
    this.showPopup.set(true);
  }

  private emitChanges(): void {
    if (!this.agGrid?.api) return;
    this.updatedData.emit(this.tableService.getAllData(this.agGrid.api));
  }

  private resetPopup(): void {
    this.showPopup.set(false);
    this.popupConfig.action = '';
  }

  private scheduleColumnSizeFit(delay: number): void {
    setTimeout(() => this.gridApi.sizeColumnsToFit(), delay);
  }

  

}


