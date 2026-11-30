import {buttonVariants} from '@/components/ui/button';
import {DONATION_URL} from '@/lib/site';
import {cn} from '@/lib/utils.ts';

export function BuyMeACoffeeButton({className}: {className?: string}) {
  return (
    <a
      className={cn(
        buttonVariants({variant: 'default'}),
        'font-bold bg-[#F1337F] hover:bg-[#F1337F]! hover:brightness-125 duration-300',
        className,
      )}
      href={DONATION_URL}
      aria-label='Buy Me A Coffee'
      target={'_blank'}
    >
      <span className='sm:mr-2'>🍵</span>
      <span className='hidden sm:inline'>Buy Me A Coffee</span>
    </a>
  );
}
