import Page from '@/components/layout/Page';
import TrackingStage from '@/components/track/TrackingStage';
import Ticker from '@/components/ui/Ticker';
import Footer from '@/components/layout/Footer';
import { pageMeta } from '@/lib/site';

export const metadata = pageMeta({
  path: '/track',
  title: 'Track your order — BUNBITE',
  description:
    'Follow your BUNBITE order live on a 3D map: from the kitchen on Layer Lane to your door, with ETA and status.',
});

export default function TrackPage() {
  return (
    <Page name="track" solidNav>
      <TrackingStage />
      <Ticker
        words={['Hot to your door', 'Sealed at the pass', 'Smash. Sear. Stack.', 'Live tracking', 'Come hungry']}
      />
      <Footer />
    </Page>
  );
}
