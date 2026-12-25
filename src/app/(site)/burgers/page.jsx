import Page from '@/components/layout/Page';
import LineupSlider from '@/components/burgers/LineupSlider';
import AllBurgers from '@/components/burgers/AllBurgers';
import Ticker from '@/components/ui/Ticker';
import Footer from '@/components/layout/Footer';
import { pageMeta } from '@/lib/site';

export const metadata = pageMeta({
  path: '/burgers',
  title: 'Burgers — BUNBITE Smash Burgers',
  description:
    'Meet the BUNBITE line-up in 3D: the Classic, Double Smash, Smoke & Fire and Garden Stack — specs, heat level and price for every burger.',
});

export default function BurgersPage() {
  return (
    <Page name="burgers">
      <LineupSlider />
      <AllBurgers />
      <Ticker />
      <Footer />
    </Page>
  );
}
