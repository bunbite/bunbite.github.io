import Page from '@/components/layout/Page';
import MenuHero from '@/components/menu/MenuHero';
import BurgerRows from '@/components/menu/BurgerRows';
import Ticker from '@/components/ui/Ticker';
import KitchenPass from '@/components/menu/KitchenPass';
import FriesCounter from '@/components/menu/FriesCounter';
import DrinksCounter from '@/components/menu/DrinksCounter';
import SidesCounter from '@/components/menu/SidesCounter';
import MenuTeasers from '@/components/menu/MenuTeasers';
import Footer from '@/components/layout/Footer';
import { pageMeta } from '@/lib/site';

export const metadata = pageMeta({
  path: '/menu',
  title: 'Menu — BUNBITE Smash Burgers',
  description:
    'The BUNBITE menu: veg and non-veg burgers built layer by layer, hand-cut fries, cold drinks, onion rings, nuggets and more, combos and a kids’ box.',
});

export default function MenuPage() {
  return (
    <Page name="menu">
      <MenuHero />
      <BurgerRows />
      <Ticker />
      <KitchenPass />
      <FriesCounter />
      <DrinksCounter />
      <SidesCounter />
      {/* desserts, dips and every category that is added in the restaurant panel (engine/shop/shelf.js) */}
      <div data-shelf="rest" />
      <MenuTeasers />
      <Footer />
    </Page>
  );
}
