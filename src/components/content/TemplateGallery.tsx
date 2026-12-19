import {Link} from '@tanstack/react-router';
import {ArrowRight} from 'lucide-react';
import {StaticSankey} from '@/components/sankey/StaticSankey';
import {buttonVariants} from '@/components/ui/button';
import {templates} from '@/content/templates';
import {buildShareUrl} from '@/lib/sankey/share-link';

export function TemplateGallery() {
  return (
    <div className='breakout not-prose my-8 grid gap-6 md:grid-cols-2'>
      {templates.map(({title, imageName, description, input, settings, guide, _splat, hash}) => (
        <section
          key={title}
          className='bg-card flex min-w-0 flex-col overflow-hidden rounded-xl border shadow-sm'
        >
          <div className='border-b bg-white p-3'>
            <StaticSankey preview imageName={imageName} alt={title} />
          </div>
          <div className='flex flex-1 flex-col p-4 sm:p-5'>
            <h2 className='text-xl font-semibold tracking-tight'>{title}</h2>
            <p className='text-muted-foreground mt-1.5 mb-5 text-sm leading-relaxed'>
              {description}
            </p>
            <div className='mt-auto flex flex-wrap items-center gap-x-4 gap-y-3'>
              <a
                href={buildShareUrl(input, {separators: true, ...settings})}
                rel='nofollow'
                className={buttonVariants({size: 'lg'})}
              >
                Open in editor<span className='sr-only'> – {title}</span>
                <ArrowRight aria-hidden />
              </a>
              <Link
                to='/$'
                params={{_splat}}
                hash={hash}
                className='text-link text-sm font-medium underline-offset-4 hover:underline'
              >
                {guide}
              </Link>
            </div>
          </div>
        </section>
      ))}
    </div>
  );
}
