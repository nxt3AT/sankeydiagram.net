import {useState} from 'react';
import {Loader2, MessageSquare} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {CONTACT_EMAIL, FEEDBACK_WIDGET_ID} from '@/lib/site';

const WIDGET_VISIBLE = 'data-tinydialog-widget-visible';

async function waitForWidget(widget: HTMLElement) {
  if (widget.getAttribute(WIDGET_VISIBLE) === 'true') return;

  // showWidget returns immediately. The SDK sets this attribute when it reveals the iframe.
  await new Promise<void>((resolve) => {
    const observer = new MutationObserver(() => {
      if (widget.getAttribute(WIDGET_VISIBLE) === 'true') finish();
    });
    // Let the button recover if the SDK's opening attempt is interrupted.
    const timeout = window.setTimeout(finish, 30_000);

    function finish() {
      observer.disconnect();
      window.clearTimeout(timeout);
      resolve();
    }

    observer.observe(widget, {attributeFilter: [WIDGET_VISIBLE]});
  });
}

/**
 * The SDK and the form (an iframe from tinydialog.com) are only loaded by the first click, so no
 * page contacts another domain on its own. The privacy policy says so, and lists what the form
 * collects: it has to change with the widget's settings in the tinyDialog dashboard (screenshots are off).
 */
export function FeedbackButton() {
  const [opening, setOpening] = useState(false);

  async function openFeedback() {
    setOpening(true);
    try {
      const {loadSurvey, showWidget} = await import('@tinydialog/sdk-js');
      const widget = loadSurvey(FEEDBACK_WIDGET_ID);
      if (!widget) throw new Error('Could not load the feedback widget');
      showWidget(FEEDBACK_WIDGET_ID);
      await waitForWidget(widget);
    } catch {
      // The chunk is gone after a deploy, or the network is: mail still works.
      window.location.href = `mailto:${CONTACT_EMAIL}`;
    } finally {
      setOpening(false);
    }
  }

  return (
    <Button
      variant='ghost'
      aria-label='Feedback'
      aria-busy={opening || undefined}
      disabled={opening}
      focusableWhenDisabled
      onClick={openFeedback}
    >
      {opening ? <Loader2 className='motion-safe:animate-spin' /> : <MessageSquare />}
      <span className='hidden md:inline'>Feedback</span>
    </Button>
  );
}
