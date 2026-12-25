import Page from '@/components/layout/Page';
import ContactMap from '@/components/contact/ContactMap';
import Ticker from '@/components/ui/Ticker';
import ContactForm from '@/components/contact/ContactForm';
import Footer from '@/components/layout/Footer';
import { pageMeta } from '@/lib/site';

export const metadata = pageMeta({
  path: '/contact',
  title: 'Contact — BUNBITE Smash Burgers',
  description:
    'Find BUNBITE on Layer Lane, New York — explore the 3D map, see opening hours, call or send us a message.',
});

export default function ContactPage() {
  return (
    <Page name="contact">
      <ContactMap />
      <Ticker words={['26 Layer Lane', 'New York', 'Open from 11:00', 'Pickup or delivery', 'Come hungry']} />
      <ContactForm />
      <Footer />
    </Page>
  );
}
