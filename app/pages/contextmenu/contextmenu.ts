// contextmenu.component.ts
import { Component, input, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';

export type ContextAction = 
  | 'addRowTop' 
  | 'addRowBottom' 
  | 'insertRow' 
  | 'deleteRow' 
  | 'addColumn' 
  | 'removeColumn' 
  | 'freezeColumn' 
  | 'unfreezeColumn'
  |  'maximizeRow';

@Component({
  selector: 'app-context-menu',
  standalone: true,
  imports: [CommonModule],
  templateUrl:'./contextmenu.html', 
  styleUrl:'./contextmenu.css',
})
export class ContextMenuComponent {
  x = input.required<number>();
  y = input.required<number>();
  action = output<ContextAction>();
  closed=output<void>();
selectedColumn = input<string | null>(null);
  showAddRowSubmenu = signal(false);
rowSelected = input<boolean>(false);

  emitAction(actionType: ContextAction): void {
    this.action.emit(actionType);
  }

  onKeyDown(event: KeyboardEvent) {
  switch (event.key) {
    case 'Escape':
      this.closeMenu();
      break;

    case 'Enter':
    case ' ':
      // Optional: trigger default action
      event.preventDefault();
      break;
  }
}
closeMenu() {
  this.closed.emit(); // or this.showMenu.set(false)
}


}