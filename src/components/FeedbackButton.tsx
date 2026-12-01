import {MessageSquare} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {CONTACT_EMAIL, FEEDBACK_WIDGET_ID} from '@/lib/site';

/**
 * The SDK and the form (an iframe from tinydialog.com) are only loaded by the first click, so no
 * page contacts another domain on its own. The privacy policy says so, and lists what the form
 * collects: it has to change with the widget's settings in the tinyDialog dashboard (screenshots are off).
 */
async function openFeedback() {
  try {
    const {showWidget} = await import('@tinydialog/sdk-js');
    showWidget(FEEDBACK_WIDGET_ID);
  } catch {
    // The chunk is gone after a deploy, or the network is: mail still works.
    window.location.href = `mailto:${CONTACT_EMAIL}`;
  }
}

export function FeedbackButton() {
  return (
    <Button variant='ghost' aria-label='Feedback' onClick={() => void openFeedback()}>
      <MessageSquare />
      <span className='hidden md:inline'>Feedback</span>
    </Button>
  );
}
