import Page from '@/components/layout/Page';
import GameStage from '@/components/play/GameStage';
import HowItWorks from '@/components/play/HowItWorks';
import Ticker from '@/components/ui/Ticker';
import Footer from '@/components/layout/Footer';
import { pageMeta } from '@/lib/site';

export const metadata = pageMeta({
  path: '/play',
  title: 'Play & Save — BUNBITE',
  description: 'Catch the falling BUNBITE coins in 30 seconds and win up to 20% off your next order.',
});

export default function PlayPage() {
  return (
    <Page name="play">
      <GameStage />
      <HowItWorks />
      <Ticker
        words={['Catch the coins', 'Dodge the burnt ones', 'Up to 20% off', 'Play again anytime', 'Come hungry']}
        tone="mustard"
      />
      <Footer />
    </Page>
  );
}
