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

export function NavigationBar() {
  return (
    <nav className='flex flex-row gap-5 bg-background min-w-full px-6 relative py-2 drop-shadow'>
      <Link to='/' className='flex flex-row items-center gap-1'>
        <img className='aspect-square h-7' src='/logo192.png' alt='SankeyDiagram.net Logo' />
        <h1 className='font-semibold'>SankeyDiagram.net</h1>
      </Link>
      <NavigationMenu>
        <NavigationMenuList>
          <NavigationMenuItem>
            <NavigationMenuTrigger>About</NavigationMenuTrigger>
            <NavigationMenuContent className={'[&_a]:px-4'}>
              <NavigationMenuLink
                render={
                  <a href={'https://github.com/nxt3AT/sankeydiagram.net'} target={'_blank'} />
                }
              >
                GitHub
              </NavigationMenuLink>
              <NavigationMenuLink
                render={
                  <a
                    href={'https://github.com/nxt3AT/sankeydiagram.net/releases'}
                    target={'_blank'}
                  />
                }
              >
                Changelog
              </NavigationMenuLink>
              <NavigationMenuLink
                render={<a href={'https://jonasdoesthings.com/'} target={'_blank'} />}
              >
                @JonasDoesThings
              </NavigationMenuLink>
              <Separator />
              <NavigationMenuLink render={<a href={'mailto:jonas@jonasdoesthings.com'} />}>
                E-Mail
              </NavigationMenuLink>
            </NavigationMenuContent>
          </NavigationMenuItem>
          <NavigationMenuItem>
            <NavigationMenuTrigger>How To</NavigationMenuTrigger>
            <NavigationMenuContent>TODO</NavigationMenuContent>
          </NavigationMenuItem>
        </NavigationMenuList>
      </NavigationMenu>
      <BuyMeACoffeeButton className={'ml-auto'} />
    </nav>
  );
}
