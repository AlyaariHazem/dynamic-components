import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { TranslateModule } from '@ngx-translate/core';
import { InputTextModule } from 'primeng/inputtext';
import { LocalizedInputsComponent } from './localized-inputs.component';

@NgModule({
  declarations: [LocalizedInputsComponent],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    InputTextModule,
    TranslateModule,
  ],
  exports: [LocalizedInputsComponent],
})
export class LocalizedInputsModule {}
