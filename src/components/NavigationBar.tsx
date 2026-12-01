import {useState} from 'react';
import {Link} from '@tanstack/react-router';
import {ChevronDown, Menu} from 'lucide-react';
import {BuyMeACoffeeButton} from '@/components/BuyMeACoffeeButton';
import {ThemeToggle} from '@/components/ThemeToggle';
import {Button, buttonVariants} from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {navMenus} from '@/content/pages';
import type {NavMenu} from '@/content/pages';
import {AUTHOR, CONTACT_EMAIL, REPOSITORY_URL} from '@/lib/site';

const aboutLinks = [
  {label: 'GitHub', href: REPOSITORY_URL},
  {label: 'Changelog', href: `${REPOSITORY_URL}/releases`},
  {label: `@${AUTHOR.name}`, href: AUTHOR.url},
  {label: 'Email', href: `mailto:${CONTACT_EMAIL}`},
];

const sectionLink = (path: string) => <Link to='/$' params={{_splat: path.slice(1)}} />;

function AboutLink({label, href}: (typeof aboutLinks)[number]) {
  const external = href.startsWith('http');
  return (
    <DropdownMenuItem
      render={<a href={href} {...(external && {target: '_blank', rel: 'noreferrer'})} />}
    >
      {label}
    </DropdownMenuItem>
  );
}

function SectionItems({menu}: {menu: NavMenu}) {
  return (
    <>
      {menu.items.map((item) => (
        <DropdownMenuItem key={item.path} lang={item.lang} render={sectionLink(item.path)}>
          {item.label}
        </DropdownMenuItem>
      ))}
      <DropdownMenuSeparator />
      <DropdownMenuItem render={sectionLink(menu.path)}>Show all</DropdownMenuItem>
    </>
  );
}

/**
 * The trigger is a link to the section index and the menu opens on hover or with ArrowDown. A tap
 * only navigates, the index lists every page.
 */
function SectionMenu({menu}: {menu: NavMenu}) {
  const [open, setOpen] = useState(false);
  return (
    <DropdownMenu
      open={open}
      // A press follows the link; opening the menu as well would leave it open on the next page.
      onOpenChange={(next, {reason}) => setOpen(next && reason !== 'trigger-press')}
    >
      <DropdownMenuTrigger
        openOnHover
        nativeButton={false}
        render={
          <Link
            to='/$'
            params={{_splat: menu.path.slice(1)}}
            className={buttonVariants({variant: 'ghost'})}
          />
        }
      >
        {menu.label}
        <ChevronDown className='text-muted-foreground' />
      </DropdownMenuTrigger>
      <DropdownMenuContent className='w-auto min-w-64'>
        <SectionItems menu={menu} />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function AboutMenu() {
  const [open, setOpen] = useState(false);
  return (
    <DropdownMenu
      open={open}
      // A press only ever opens: the menu is usually open from the hover already, and closing it then looks broken.
      onOpenChange={(next, {reason}) => setOpen(next || reason === 'trigger-press')}
    >
      <DropdownMenuTrigger openOnHover render={<Button variant='ghost' />}>
        About
        <ChevronDown className='text-muted-foreground' />
      </DropdownMenuTrigger>
      <DropdownMenuContent className='w-auto min-w-48'>
        {aboutLinks.map((link) => (
          <AboutLink key={link.href} {...link} />
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** All destinations in one menu, for widths where the three menus do not fit next to the logo. */
function CollapsedMenu() {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button variant='ghost' size='icon' aria-label='Menu' className='sm:hidden' />}
      >
        <Menu />
      </DropdownMenuTrigger>
      <DropdownMenuContent className='w-auto max-w-[calc(100vw-1.5rem)] min-w-56'>
        {navMenus.map((menu) => (
          <DropdownMenuGroup key={menu.path}>
            <DropdownMenuLabel>{menu.label}</DropdownMenuLabel>
            <SectionItems menu={menu} />
            <DropdownMenuSeparator />
          </DropdownMenuGroup>
        ))}
        <DropdownMenuGroup>
          <DropdownMenuLabel>About</DropdownMenuLabel>
          {aboutLinks.map((link) => (
            <AboutLink key={link.href} {...link} />
          ))}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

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
      <nav aria-label='Main' className='flex'>
        <CollapsedMenu />
        <div className='hidden sm:flex'>
          {navMenus.map((menu) => (
            <SectionMenu key={menu.path} menu={menu} />
          ))}
          <AboutMenu />
        </div>
      </nav>
      <div className='ml-auto flex items-center gap-1'>
        <ThemeToggle />
        <BuyMeACoffeeButton />
      </div>
    </header>
  );
}
