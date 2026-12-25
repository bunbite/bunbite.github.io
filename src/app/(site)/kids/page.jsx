import Page from '@/components/layout/Page';
import BiteyStage from '@/components/kids/BiteyStage';
import ToyCrew from '@/components/kids/ToyCrew';
import Ticker from '@/components/ui/Ticker';
import Footer from '@/components/layout/Footer';
import { pageMeta } from '@/lib/site';

export const metadata = pageMeta({
  path: '/kids',
  title: 'Kids — Meet Bitey, the BUNBITE kids’ box',
  description:
    'Bitey is the BUNBITE kids’ box: a little burger, small fries, a small drink and one of six original toys. Play with him live in 3D.',
});

export default function KidsPage() {
  return (
    <Page name="kids">
      <BiteyStage />
      <ToyCrew />
      <Ticker />
      <Footer />
    </Page>
  );
}
