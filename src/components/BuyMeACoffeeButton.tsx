import {Coffee} from 'lucide-react';
import {buttonVariants} from '@/components/ui/button';
import {DONATION_URL} from '@/lib/site';
import {cn} from '@/lib/utils';

export function BuyMeACoffeeButton({className}: {className?: string}) {
  return (
    <a
      className={cn(buttonVariants({variant: 'outline'}), 'group/coffee', className)}
      href={DONATION_URL}
      aria-label='Buy me a coffee'
      target='_blank'
      rel='noreferrer'
    >
      <Coffee className='text-[#F1337F]' />
      <span className='hidden md:inline'>Buy me a coffee</span>
    </a>
  );
}
