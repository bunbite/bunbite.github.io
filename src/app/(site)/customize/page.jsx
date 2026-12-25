import Page from '@/components/layout/Page';
import Builder from '@/components/customize/Builder';
import InsideYourBurger from '@/components/customize/InsideYourBurger';
import Ticker from '@/components/ui/Ticker';
import Footer from '@/components/layout/Footer';
import { pageMeta } from '@/lib/site';

export const metadata = pageMeta({
  path: '/customize',
  title: 'Build Your Own Burger in 3D | BUNBITE',
  description:
    'Build your own BUNBITE burger in 3D: four buns, ten veggies, five sauces, veg and non-veg proteins. Watch every layer stack up, then order it hot.',
});

export default function CustomizePage() {
  return (
    <Page name="customize">
      <Builder />
      <InsideYourBurger />
      <Ticker />
      <Footer />
    </Page>
  );
}
