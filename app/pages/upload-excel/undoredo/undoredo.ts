import { Component } from '@angular/core';
import { UndoRedoService } from '../../../sevices/undo-redo.service';
@Component({
  selector: 'app-undo-redo',
  standalone: true,
  templateUrl:'./undoredo.html',
})
export class UndoRedoComponent {
  constructor(readonly undoRedo: UndoRedoService) {}

  undo() {
    this.undoRedo.undo();
  }

  redo() {
    this.undoRedo.redo();
  }
}
