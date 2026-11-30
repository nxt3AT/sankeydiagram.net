import {buttonVariants} from '@/components/ui/button';
import {cn} from '@/lib/utils.ts';

export function BuyMeACoffeeButton({className}: {className?: string}) {
  return (
    <a
      className={cn(
        buttonVariants({variant: 'default'}),
        'font-bold bg-[#F1337F] hover:bg-[#F1337F]! hover:brightness-125 duration-300',
        className,
      )}
      href={'https://buymeacoffee.com/jonasdoesthings'}
      target={'_blank'}
    >
      <span className='mr-2'>🍵</span>
      Buy Me A Coffee
    </a>
  );
}
