import type {ReactNode} from 'react';
import {SiteFooter} from '@/components/SiteFooter';

export function ContentLayout({children}: {children: ReactNode}) {
  return (
    <>
      <main className='mx-auto w-full max-w-5xl flex-1 px-4 pt-8 pb-12 sm:pt-12 sm:pb-16'>
        {children}
      </main>
      <SiteFooter />
    </>
  );
}
