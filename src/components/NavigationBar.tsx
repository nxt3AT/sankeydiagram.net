import {useState} from 'react';
import type {ReactElement, ReactNode} from 'react';
import {Link} from '@tanstack/react-router';
import {
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  CodeXml,
  History,
  Mail,
  Menu,
  UserRound,
} from 'lucide-react';
import type {LucideIcon} from 'lucide-react';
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
import {cn} from '@/lib/utils';

const aboutLinks = [
  {
    icon: CodeXml,
    label: 'GitHub',
    note: 'Source code and issue tracker',
    href: REPOSITORY_URL,
  },
  {
    icon: History,
    label: 'Changelog',
    note: 'What changed in each release',
    href: `${REPOSITORY_URL}/releases`,
  },
  {
    icon: UserRound,
    label: `@${AUTHOR.name}`,
    note: 'More by the developer of this tool',
    href: AUTHOR.url,
  },
  {icon: Mail, label: 'Email', note: CONTACT_EMAIL, href: `mailto:${CONTACT_EMAIL}`},
];

/** Roomier than the stock menu, and never wider than the viewport. */
const MENU_BOX = 'max-w-[calc(100vw-1.5rem)] p-1.5';

/** Always `en-US` and UTC: the same date for every visitor, whatever their locale or time zone. */
const formatDate = (isoDate: string) =>
  new Date(`${isoDate}T00:00:00Z`).toLocaleDateString('en-US', {
    dateStyle: 'medium',
    timeZone: 'UTC',
  });

const sectionLink = (path: string) => <Link to='/$' params={{_splat: path.slice(1)}} />;

interface MenuRowProps {
  render: ReactElement;
  label: string;
  /** The quieter second line saying what is behind the link. */
  note?: string;
  /** Sits beside the label: a date, or the mark of an external link. */
  aside?: ReactNode;
  icon?: LucideIcon;
  lang?: string;
}

/**
 * A menu entry of two lines: the label with an optional `aside`, and a quieter note below. The texts
 * keep their colours when the row is highlighted (`!`), the stock item would level them all.
 */
function MenuRow({render, label, note, aside, icon: Icon, lang}: MenuRowProps) {
  return (
    <DropdownMenuItem
      render={render}
      lang={lang}
      className='group/row cursor-pointer items-start gap-2.5 px-2.5 py-2'
    >
      {Icon && <Icon className='text-muted-foreground mt-0.5' />}
      <span className='grid min-w-0 flex-1 gap-0.5'>
        <span className='flex items-baseline justify-between gap-3'>
          {/* The router marks the link of the page one is on with `data-status`. */}
          <span className='group-data-[status=active]/row:text-link! font-medium'>{label}</span>
          {aside}
        </span>
        {note && <span className='text-muted-foreground! text-xs leading-snug'>{note}</span>}
      </span>
    </DropdownMenuItem>
  );
}

/** `compact` drops the second lines: the collapsed menu lists every destination at once. */
function AboutLinks({compact}: {compact?: boolean}) {
  return aboutLinks.map(({icon, label, note, href}) => {
    const external = href.startsWith('http');
    return (
      <MenuRow
        key={href}
        render={<a href={href} {...(external && {target: '_blank', rel: 'noreferrer'})} />}
        icon={icon}
        label={label}
        note={compact ? undefined : note}
        aside={
          external && (
            <>
              <ArrowUpRight className='text-muted-foreground size-3.5 self-center' />
              <span className='sr-only'>(opens in a new tab)</span>
            </>
          )
        }
      />
    );
  });
}

function SectionItems({menu, compact}: {menu: NavMenu; compact?: boolean}) {
  return (
    <>
      {menu.items.map((item) => (
        <MenuRow
          key={item.path}
          render={sectionLink(item.path)}
          lang={item.lang}
          label={item.label}
          note={compact ? undefined : item.summary}
          aside={
            item.published && (
              <time
                dateTime={item.published}
                className='text-muted-foreground! shrink-0 text-xs tabular-nums'
              >
                {formatDate(item.published)}
              </time>
            )
          }
        />
      ))}
      <DropdownMenuSeparator />
      <DropdownMenuItem
        render={sectionLink(menu.path)}
        className='text-muted-foreground cursor-pointer justify-between px-2.5 py-1.5'
      >
        Show all
        <ArrowRight />
      </DropdownMenuItem>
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
            // In the link colour while a page of the section is open.
            className={cn(buttonVariants({variant: 'ghost'}), 'data-[status=active]:text-link')}
          />
        }
      >
        {menu.label}
        <ChevronDown className='text-muted-foreground' />
      </DropdownMenuTrigger>
      <DropdownMenuContent className={cn('w-96', MENU_BOX)}>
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
      <DropdownMenuContent className={cn('w-72', MENU_BOX)}>
        <AboutLinks />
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
      <DropdownMenuContent className={cn('w-96', MENU_BOX)}>
        {navMenus.map((menu) => (
          <DropdownMenuGroup key={menu.path}>
            <DropdownMenuLabel className='px-2.5'>{menu.label}</DropdownMenuLabel>
            <SectionItems menu={menu} compact />
            <DropdownMenuSeparator />
          </DropdownMenuGroup>
        ))}
        <DropdownMenuGroup>
          <DropdownMenuLabel className='px-2.5'>About</DropdownMenuLabel>
          <AboutLinks compact />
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
