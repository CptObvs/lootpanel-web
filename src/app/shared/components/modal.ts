import { afterNextRender, Directive, ElementRef, inject } from '@angular/core';

/** Opens a dialog as soon as it is rendered. Close it with close(), which returns the focus. */
@Directive({ selector: 'dialog[appModal]', host: { class: 'dialog' } })
export class Modal {
  constructor() {
    const dialog = inject<ElementRef<HTMLDialogElement>>(ElementRef).nativeElement;
    afterNextRender(() => dialog.showModal());
  }
}
