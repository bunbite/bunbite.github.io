import Page from '@/components/layout/Page';
import TrayStage from '@/components/combos/TrayStage';
import PackagingFamily from '@/components/combos/PackagingFamily';
import Ticker from '@/components/ui/Ticker';
import Footer from '@/components/layout/Footer';
import { pageMeta } from '@/lib/site';

export const metadata = pageMeta({
  path: '/combos',
  title: 'Combos — BUNBITE Stack Trays',
  description:
    'BUNBITE Stack Trays: burger, fries, drink and a side packed in one matte box. Veg and non-veg meals, shown live in 3D.',
});

export default function CombosPage() {
  return (
    <Page name="combos">
      <TrayStage />
      <PackagingFamily />
      <Ticker />
      <Footer />
    </Page>
  );
}
