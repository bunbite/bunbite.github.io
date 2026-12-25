import Page from '@/components/layout/Page';
import Counter from '@/components/home/Counter';
import Pager from '@/components/home/Pager';
import BuildDock from '@/components/home/BuildDock';
import CraftSection from '@/components/home/CraftSection';
import Ticker from '@/components/ui/Ticker';
import SauceSection from '@/components/home/SauceSection';
import SearSection from '@/components/home/SearSection';
import FreshSection from '@/components/home/FreshSection';
import StackSection from '@/components/home/StackSection';
import BiteSection from '@/components/home/BiteSection';
import Footer from '@/components/layout/Footer';
import { pageMeta } from '@/lib/site';

export const metadata = pageMeta({
  path: '/',
  title: 'BUNBITE — Smash Burgers Built in Layers',
  description:
    'BUNBITE builds every smash burger layer by layer: toasted brioche, house smoke sauce, dry-aged seared patty, aged cheddar and crisp produce. Order for pickup or delivery.',
});

/* what search engines may show about the restaurant */
const RESTAURANT = {
  '@context': 'https://schema.org',
  '@type': 'Restaurant',
  name: 'BUNBITE',
  servesCuisine: 'Burgers',
  priceRange: '$$',
  description:
    'Smash burgers built in layers: toasted brioche, smoke sauce, dry-aged seared beef, aged cheddar, fresh produce.',
  openingHours: 'Mo-Su 11:00-23:30',
  address: {
    '@type': 'PostalAddress',
    streetAddress: '26 Layer Lane',
    addressLocality: 'New York',
    addressRegion: 'NY',
    postalCode: '10018',
    addressCountry: 'US',
  },
};

export default function HomePage() {
  return (
    <Page name="home" id="top">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(RESTAURANT) }} />
      <Counter />
      <Pager />
      <BuildDock />
      <CraftSection />
      <Ticker />
      <SauceSection />
      <SearSection />
      <FreshSection />
      <StackSection />
      <BiteSection />
      <Ticker
        words={[
          'Smash. Sear. Stack.',
          'Come hungry',
          'Leave happy',
          'Smash. Sear. Stack.',
          'Open till 23:30',
          'Pickup or delivery',
        ]}
        tone="mustard"
      />
      <Footer />
    </Page>
  );
}
