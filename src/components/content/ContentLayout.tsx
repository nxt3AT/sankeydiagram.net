import type {ReactNode} from 'react';
import {SiteFooter} from '@/components/SiteFooter';

export function ContentLayout({children}: {children: ReactNode}) {
  return (
    <>
      <main className='mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:py-12'>{children}</main>
      <SiteFooter />
    </>
  );
}
