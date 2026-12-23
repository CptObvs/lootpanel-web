import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { InstanceList } from '../instance-list';
import { SavedValue } from './saved-value';

@Component({
  imports: [SavedValue],
  template: `
    <input type="checkbox" [savedValue]="isOn()" />
    <select [savedValue]="hours()">
      @for (option of [6, 12]; track option) {
        <option [value]="option">{{ option }}</option>
      }
    </select>
  `,
})
class Form {
  readonly isOn = signal(true);
  readonly hours = signal(12);
}

describe('SavedValue', () => {
  it('shows the saved value again when saving fails', async () => {
    const failures = signal(0);
    TestBed.configureTestingModule({
      providers: [{ provide: InstanceList, useValue: { failures } }],
    });
    const fixture = TestBed.createComponent(Form);
    await fixture.whenStable();
    const box: HTMLInputElement = fixture.nativeElement.querySelector('input');
    const select: HTMLSelectElement = fixture.nativeElement.querySelector('select');
    expect([box.checked, select.value]).toEqual([true, '12']);

    box.checked = false;
    select.value = '6';
    failures.set(1);
    await fixture.whenStable();
    expect([box.checked, select.value]).toEqual([true, '12']);

    fixture.componentInstance.hours.set(6);
    await fixture.whenStable();
    expect(select.value).toBe('6');
  });
});
