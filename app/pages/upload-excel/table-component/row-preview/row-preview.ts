import { Component, Output, EventEmitter, computed, input, output } from '@angular/core';

@Component({
  selector: 'app-row-preview',
  standalone: true,
  templateUrl: './row-preview.html',
  styleUrls: ['./row-preview.css'],
})
export class RowPreviewComponent {
  rowData = input.required<any>();   
  rowIndex = input<number>(0);      


  closed=output<void>();

  rowEntries = computed(() =>
    Object.entries(this.rowData()).map(([key, value]) => ({
      key,
      value,
    }))
  );
}
