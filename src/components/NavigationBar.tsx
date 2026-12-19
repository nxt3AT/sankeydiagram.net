import {useEffect, useRef, useState} from 'react';
import type {ReactElement, ReactNode, RefObject} from 'react';
import {Menu as MenuPrimitive} from '@base-ui/react/menu';
import {Link, useLocation} from '@tanstack/react-router';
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
import {FeedbackButton} from '@/components/FeedbackButton';
import {ThemeToggle} from '@/components/ThemeToggle';
import {Button, buttonVariants} from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuPortal,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type {DropdownMenuActions} from '@/components/ui/dropdown-menu';
import {formatDate, navMenus, resolvePage} from '@/content/pages';
import type {NavItem, NavMenu} from '@/content/pages';
import {AUTHOR, CONTACT_EMAIL, REPOSITORY_URL} from '@/lib/site';
import {cn} from '@/lib/utils';

const ANNOUNCEMENT_SLUG = 'blog/the-new-sankeydiagram-net';
const announcementDate = resolvePage(`/${ANNOUNCEMENT_SLUG}`)?.published;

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

/** The menus open as soon as the pointer rests on their trigger for this long (the default is 100). */
const HOVER_DELAY_MS = 30;

/** Roomier than the stock menu, and never wider than the viewport. */
const MENU_BOX = 'max-w-[calc(100vw-1.5rem)] p-1.5';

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
          <span className={cn('group-data-[status=active]/row:text-link!', note && 'font-medium')}>
            {label}
          </span>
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

function SectionRows({items, compact}: {items: NavItem[]; compact?: boolean}) {
  return items.map((item) => (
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
  ));
}

/**
 * The trigger is a link to the section index and the menu opens on hover or with ArrowDown. A tap
 * only navigates, the index lists every page.
 */
function SectionMenu({menu}: {menu: NavMenu}) {
  const actions = useRef<DropdownMenuActions>(null);
  return (
    <DropdownMenu
      actionsRef={actions}
      // A press follows the link, so it must not toggle the menu; the click closes it instead.
      // Cancelling is the menu's own way to refuse: forcing `open` breaks its hover handling.
      onOpenChange={(_open, details) => {
        if (details.reason === 'trigger-press') details.cancel();
      }}
    >
      <DropdownMenuTrigger
        openOnHover
        delay={HOVER_DELAY_MS}
        nativeButton={false}
        render={
          <Link
            to='/$'
            params={{_splat: menu.path.slice(1)}}
            // In the link colour while a page of the section is open.
            className={cn(buttonVariants({variant: 'ghost'}), 'data-[status=active]:text-link')}
            onClick={() => actions.current?.close()}
          />
        }
      >
        {menu.label}
        <ChevronDown className='text-muted-foreground' />
      </DropdownMenuTrigger>
      <DropdownMenuContent className={cn('w-96', MENU_BOX)}>
        <SectionRows items={menu.items} />
        <DropdownMenuSeparator />
        <DropdownMenuItem
          render={sectionLink(menu.path)}
          className='text-muted-foreground cursor-pointer justify-between px-2.5 py-1.5'
        >
          Show all
          <ArrowRight />
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function AboutMenu() {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger openOnHover delay={HOVER_DELAY_MS} render={<Button variant='ghost' />}>
        About
        <ChevronDown className='text-muted-foreground' />
      </DropdownMenuTrigger>
      <DropdownMenuContent className={cn('w-72', MENU_BOX)}>
        <AboutLinks />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** How many pages of a section the collapsed menu lists before "Show more". */
const COLLAPSED_ROWS = 3;

/**
 * A section of the collapsed menu: a heading row that leads to its index, its first pages and the
 * rest behind "Show more". It renders only while the menu is open, so every opening starts
 * collapsed, unless the page one is on would be hidden.
 */
function CollapsedSection({menu}: {menu: NavMenu}) {
  const pathname = useLocation({select: (location) => location.pathname});
  const more = menu.items.slice(COLLAPSED_ROWS);
  const [expanded, setExpanded] = useState(() => more.some((item) => item.path === pathname));
  return (
    <DropdownMenuGroup aria-label={menu.label}>
      <DropdownMenuItem
        render={sectionLink(menu.path)}
        className='cursor-pointer justify-between px-2.5 py-2 font-semibold'
      >
        {menu.label}
        <span className='text-muted-foreground! flex items-center gap-1 text-xs font-normal'>
          Show all
          <ArrowRight className='size-3.5' />
        </span>
      </DropdownMenuItem>
      <div className='ml-2.5 border-l pl-1'>
        <SectionRows items={expanded ? menu.items : menu.items.slice(0, COLLAPSED_ROWS)} compact />
        {more.length > 0 && (
          <DropdownMenuItem
            closeOnClick={false}
            aria-expanded={expanded}
            onClick={() => setExpanded(!expanded)}
            className='text-muted-foreground cursor-pointer gap-1 px-2.5 py-2 text-xs'
          >
            {expanded ? 'Show less' : 'Show more'}
            <ChevronDown
              className={cn('size-3.5 transition-transform', expanded && 'rotate-180')}
            />
          </DropdownMenuItem>
        )}
      </div>
      <DropdownMenuSeparator />
    </DropdownMenuGroup>
  );
}

/** All destinations in one menu filling the viewport below the header. */
function CollapsedMenu({anchor}: {anchor: RefObject<HTMLElement | null>}) {
  const actions = useRef<DropdownMenuActions>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const button = trigger.current;
    if (!button) return;

    // Close the menu when the desktop breakpoint hides its trigger.
    const observer = new ResizeObserver(() => {
      if (button.offsetWidth === 0) actions.current?.close();
    });
    observer.observe(button);
    return () => observer.disconnect();
  }, []);

  return (
    <DropdownMenu actionsRef={actions}>
      <DropdownMenuTrigger
        ref={trigger}
        render={<Button variant='ghost' size='icon' aria-label='Menu' className='sm:hidden' />}
      >
        <Menu />
      </DropdownMenuTrigger>
      <DropdownMenuPortal>
        <MenuPrimitive.Positioner
          anchor={anchor}
          positionMethod='fixed'
          side='bottom'
          align='start'
          collisionPadding={0}
          collisionAvoidance={{side: 'none', align: 'none'}}
          className='z-50 sm:hidden'
        >
          <MenuPrimitive.Popup className='bg-popover text-popover-foreground h-(--available-height) w-(--anchor-width) overflow-x-hidden overflow-y-auto overscroll-contain p-1.5 outline-none'>
            {navMenus.map((menu) => (
              <CollapsedSection key={menu.path} menu={menu} />
            ))}
            <DropdownMenuGroup>
              <DropdownMenuLabel className='text-foreground px-2.5 py-2 text-sm font-semibold'>
                About
              </DropdownMenuLabel>
              <AboutLinks compact />
            </DropdownMenuGroup>
          </MenuPrimitive.Popup>
        </MenuPrimitive.Positioner>
      </DropdownMenuPortal>
    </DropdownMenu>
  );
}

export function NavigationBar() {
  const header = useRef<HTMLElement>(null);
  return (
    // `EditorLayout` subtracts the height from `sm` up (3.5rem) from the viewport.
    <header
      ref={header}
      className='bg-card relative z-20 flex h-12 shrink-0 items-center gap-1 border-b px-3 sm:h-14 sm:px-4'
    >
      <Link
        to='/'
        className='focus-visible:ring-ring/50 mr-2 flex items-center gap-2 rounded-md outline-none focus-visible:ring-3'
        aria-label='SankeyDiagram.net'
      >
        <img className='size-7' src='/logo-small.png' alt='' width={28} height={28} />
        <span className='hidden text-[0.95rem] font-semibold tracking-tight lg:inline'>
          SankeyDiagram.net
        </span>
      </Link>
      <nav aria-label='Main' className='flex'>
        <CollapsedMenu anchor={header} />
        <Link
          to='/$'
          params={{_splat: 'templates'}}
          className={cn(buttonVariants({variant: 'ghost'}), 'data-[status=active]:text-link')}
        >
          Templates
        </Link>
        <div className='hidden sm:flex'>
          {navMenus.map((menu) => (
            <SectionMenu key={menu.path} menu={menu} />
          ))}
          <AboutMenu />
        </div>
        {/* Leave room for the menus when the announcement expands to the left. */}
        <div className='absolute top-1/2 left-[max(50%,46rem)] hidden w-36 -translate-1/2 justify-end xl:flex'>
          <Link
            to='/$'
            params={{_splat: ANNOUNCEMENT_SLUG}}
            aria-labelledby='v2-announcement-title'
            aria-describedby={announcementDate ? 'v2-announcement-date' : undefined}
            className={cn(
              buttonVariants({variant: 'link', size: 'sm'}),
              'group/announcement border-link/50 bg-link/5 text-foreground hover:border-link/70 hover:bg-link/10 w-max min-w-full rounded-full hover:no-underline',
            )}
          >
            <span className='flex items-center'>
              <span id='v2-announcement-title'>What's New in v2</span>
              {announcementDate && (
                <time
                  id='v2-announcement-date'
                  className='order-first flex max-w-0 justify-end overflow-hidden transition-[max-width] duration-200 group-hover/announcement:max-w-28 group-focus-visible/announcement:max-w-28 motion-reduce:transition-none'
                  dateTime={announcementDate}
                >
                  <span className='border-link/25 text-muted-foreground mr-2 shrink-0 border-r pr-2 text-xs tabular-nums'>
                    {formatDate(announcementDate)}
                  </span>
                </time>
              )}
            </span>
            <ArrowRight className='text-link' aria-hidden='true' />
          </Link>
        </div>
      </nav>
      <div className='ml-auto flex items-center gap-1'>
        <FeedbackButton />
        <ThemeToggle />
        <BuyMeACoffeeButton />
      </div>
    </header>
  );
}
