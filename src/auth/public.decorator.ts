import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';
// put @Public() on a method, never on a class
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
