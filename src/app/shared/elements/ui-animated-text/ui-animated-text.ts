import { Component, Input, computed, signal, input } from '@angular/core';

@Component({
  selector: 'app-ui-animated-text',
  templateUrl: './ui-animated-text.html',
})
export class UiAnimatedText {
  @Input() set text(value: string) { this._text.set(value); }
  readonly duration = input(4.5);
  readonly letterDelay = input(0.2);

  private _text = signal('');

  readonly letters = computed(() =>
    this._text().split('').map((char, i) => ({
      char,
      animation: `letter-appear ${this.duration()}s ease-in-out infinite ${i * this.letterDelay()}s backwards`,
    }))
  );
}
