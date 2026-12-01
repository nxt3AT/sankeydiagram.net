import {Link} from '@tanstack/react-router';
import {ChevronDown} from 'lucide-react';
import {BuyMeACoffeeButton} from '@/components/BuyMeACoffeeButton';
import {ThemeToggle} from '@/components/ThemeToggle';
import {Button} from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {navMenus} from '@/content/pages';

export function NavigationBar() {
  return (
    <header className='bg-card relative z-20 flex h-12 shrink-0 items-center gap-1 border-b px-3 sm:px-4'>
      <Link
        to='/'
        className='focus-visible:ring-ring/50 mr-2 flex items-center gap-2 rounded-md outline-none focus-visible:ring-3'
        aria-label='SankeyDiagram.net'
      >
        <img className='size-7' src='/logo-small.png' alt='' width={28} height={28} />
        <span className='hidden text-[0.95rem] font-semibold tracking-tight sm:inline'>
          SankeyDiagram.net
        </span>
      </Link>
      <nav aria-label='Guides' className='flex'>
        {navMenus.map((menu) => (
          <DropdownMenu key={menu.path}>
            <DropdownMenuTrigger render={<Button variant='ghost' />}>
              {menu.label}
              <ChevronDown className='text-muted-foreground' />
            </DropdownMenuTrigger>
            <DropdownMenuContent className='w-auto min-w-64'>
              {menu.items.map((item) => (
                <DropdownMenuItem
                  key={item.path}
                  lang={item.lang}
                  render={<Link to='/$' params={{_splat: item.path.slice(1)}} />}
                >
                  {item.label}
                </DropdownMenuItem>
              ))}
              <DropdownMenuSeparator />
              <DropdownMenuItem render={<Link to='/$' params={{_splat: menu.path.slice(1)}} />}>
                All {menu.label} pages
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ))}
      </nav>
      <div className='ml-auto flex items-center gap-1'>
        <ThemeToggle />
        <BuyMeACoffeeButton />
      </div>
    </header>
  );
}
