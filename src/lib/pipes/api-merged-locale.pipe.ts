import { Pipe, PipeTransform } from '@angular/core';
 // import { LOCALE_SPLIT_CHAR } from '../../core/model/http-response.model';

@Pipe({
  name: 'apiMergedLocale',
})
export class ApiMergedLocalePipe implements PipeTransform {
  transform(value: any, ...args: any[]): any {
    const LOCALE_SPLIT_CHAR = '█';
    // Implement your custom pipe logic here
    // The 'value' parameter represents the input value to be transformed
    // The 'args' parameter can be used to pass any additional arguments to the pipe
    // Return the transformed value
    return value
      ?.split(' ')
      .map((el: string) => el?.split(LOCALE_SPLIT_CHAR).shift())
      .join(' ');
  }
}
