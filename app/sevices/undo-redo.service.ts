import { Injectable } from '@angular/core';
@Injectable({ providedIn: 'root' })
export class UndoRedoService {
  readonly undoStack: any[] = [];
  private redoStack: any[] = [];

  execute(action: { undo: () => void; redo: () => void }) {
    action.redo();
    this.undoStack.push(action);
    this.redoStack = [];
  }

  undo() {
    const action = this.undoStack.pop();
    if (!action) return;
    action.undo();
    this.redoStack.push(action);
  }

  redo() {
    const action = this.redoStack.pop();
    if (!action) return;
    action.redo();
    this.undoStack.push(action);
  }
}
