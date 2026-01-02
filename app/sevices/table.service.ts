import { Injectable } from '@angular/core';
import { ColDef, GridApi } from 'ag-grid-community';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

@Injectable({
  providedIn: 'root',
})
export class TableService {
  /* ---------- FILE PROCESSING ---------- */
  async readExcelFile(file: File): Promise<Record<string, any>[]> {
    try {
      const arrayBuffer = await file.arrayBuffer();
      const workbook = XLSX.read(arrayBuffer, { type: 'array' });

      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];

      return XLSX.utils.sheet_to_json<Record<string, any>>(worksheet, {
        defval: null, // 🔑 keep empty cells
        raw: false, // 🔑 normalize values
        blankrows: false, // 🔑 skip empty rows
      });
    } catch (error) {
      throw new Error(
        `Failed to read Excel file: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }

  /* ---------- ROW ACTIONS ---------- */
  addRowTop(rowData: any[], colDefs: ColDef[]): any[] {
    const newRow: any = {};
    colDefs.forEach((col) => {
      if (col.field) newRow[col.field] = '';
    });
    return [newRow, ...rowData];
  }
  addRowBottom(rowData: any[], colDefs: ColDef[]): any[] {
    const newRow: any = {};
    colDefs.forEach((col) => {
      if (col.field) newRow[col.field] = '';
    });
    return [...rowData, newRow];
  }

  removeSelectedRows(rowData: any[], gridApi: GridApi): any[] {
    const selected = gridApi.getSelectedRows();
    if (!selected.length) return rowData;

    // Create a Set of selected row objects for O(1) lookup
    const selectedSet = new Set(selected);

    // Filter out all selected rows
    return rowData.filter((row) => !selectedSet.has(row));
  }

  /* ---------- COLUMN ACTIONS ---------- */
  addColumn(
    columnName: string,
    rowData: any[],
    colDefs: ColDef[]
  ): { rowData: any[]; colDefs: ColDef[] } {
    if (!columnName) return { rowData, colDefs };

    const newCol: ColDef = {
      field: columnName,
      editable: true,
    };

    const updatedColDefs = [...colDefs, newCol];
    const updatedRowData = rowData.map((row) => ({
      ...row,
      [columnName]: '',
    }));

    return { rowData: updatedRowData, colDefs: updatedColDefs };
  }

  removeColumn(
    columnName: string,
    rowData: any[],
    colDefs: ColDef[]
  ): { rowData: any[]; colDefs: ColDef[] } {
    if (!columnName) return { rowData, colDefs };

    const updatedColDefs = colDefs.filter((col) => col.field !== columnName);
    const updatedRowData = rowData.map((row) => {
      const { [columnName]: _, ...rest } = row;
      return rest;
    });

    return { rowData: updatedRowData, colDefs: updatedColDefs };
  }

  /* ---------- EXPORT ---------- */
  exportCSV(gridApi: GridApi, fileName: string = 'edited-data.csv') {
    gridApi.exportDataAsCsv({ fileName });
  }

  exportExcel(gridApi: GridApi, fileName: string = 'edited-data.xlsx') {
    const data: any[] = [];
    gridApi.forEachNode((node) => {
      if (node.data) data.push(node.data);
    });

    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Sheet1');
    XLSX.writeFile(workbook, fileName);
  }

  exportPDF(gridApi: GridApi, colDefs: ColDef[], fileName: string = 'edited-data.pdf') {
    const doc = new jsPDF();

    const headers = colDefs.map((col) => col.field).filter(Boolean) as string[];

    const rows: any[] = [];
    gridApi.forEachNode((node) => {
      rows.push(headers.map((h) => node.data?.[h] ?? ''));
    });

    autoTable(doc, {
      head: [headers],
      body: rows,
    });

    doc.save(fileName);
  }

  /* ---------- GET ALL DATA ---------- */
  getAllData(gridApi: GridApi): any[] {
    const data: any[] = [];
    gridApi.forEachNode((node) => {
      if (node.data) data.push(node.data);
    });
    return data;
  }

  /* ---------- GENERATE COLUMNS FROM DATA ---------- */
  generateColumns(data: any[]): ColDef[] {
    if (!data || data.length === 0) return [];

    return Object.keys(data[0]).map((key) => ({
      field: key,
      editable: true,
    }));
  }
}
