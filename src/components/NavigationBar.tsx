import {Link} from '@tanstack/react-router';
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from '@/components/ui/navigation-menu.tsx';
import {Separator} from '@/components/ui/separator';
import {BuyMeACoffeeButton} from '@/components/BuyMeACoffeeButton.tsx';
import {navMenus} from '@/content/pages';
import {CONTACT_EMAIL, REPOSITORY_URL} from '@/lib/site';

export function NavigationBar() {
  return (
    <nav className='relative flex min-w-full flex-row items-center gap-2 bg-background px-4 py-2 drop-shadow sm:gap-5 sm:px-6'>
      <Link to='/' className='flex flex-row items-center gap-1' aria-label='SankeyDiagram.net'>
        <img className='aspect-square h-7' src='/logo.png' alt='' width={28} height={28} />
        <span className='hidden font-semibold sm:inline'>SankeyDiagram.net</span>
      </Link>
      <NavigationMenu>
        <NavigationMenuList>
          <NavigationMenuItem>
            <NavigationMenuTrigger>About</NavigationMenuTrigger>
            <NavigationMenuContent className={'[&_a]:px-4'}>
              <NavigationMenuLink render={<a href={REPOSITORY_URL} target='_blank' />}>
                GitHub
              </NavigationMenuLink>
              <NavigationMenuLink
                render={<a href={`${REPOSITORY_URL}/releases`} target='_blank' />}
              >
                Changelog
              </NavigationMenuLink>
              <NavigationMenuLink
                render={<a href='https://jonasdoesthings.com/' target='_blank' />}
              >
                @JonasDoesThings
              </NavigationMenuLink>
              <Separator />
              <NavigationMenuLink render={<a href={`mailto:${CONTACT_EMAIL}`} />}>
                E-Mail
              </NavigationMenuLink>
            </NavigationMenuContent>
          </NavigationMenuItem>
          {navMenus.map((menu) => (
            <NavigationMenuItem key={menu.path}>
              <NavigationMenuTrigger>{menu.label}</NavigationMenuTrigger>
              <NavigationMenuContent className='[&_a]:px-4'>
                {menu.items.map((item) => (
                  <NavigationMenuLink
                    key={item.path}
                    lang={item.lang}
                    render={<Link to='/$' params={{_splat: item.path.slice(1)}} />}
                  >
                    {item.label}
                  </NavigationMenuLink>
                ))}
              </NavigationMenuContent>
            </NavigationMenuItem>
          ))}
        </NavigationMenuList>
      </NavigationMenu>
      <BuyMeACoffeeButton className='ml-auto' />
    </nav>
  );
}
