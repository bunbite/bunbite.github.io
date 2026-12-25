import Page from '@/components/layout/Page';
import OrdersOverview from '@/components/orders/OrdersOverview';
import Ticker from '@/components/ui/Ticker';
import Footer from '@/components/layout/Footer';
import { pageMeta } from '@/lib/site';

export const metadata = pageMeta({
  path: '/orders',
  title: 'My orders — BUNBITE',
  description:
    'Your BUNBITE orders with live status: confirmed, preparing, out for delivery, delivered. Open any order to track it on the 3D map.',
});

export default function OrdersPage() {
  return (
    <Page name="orders">
      <OrdersOverview />
      <Ticker words={['Made to order', 'Live tracking', 'Hot to your door', 'Come hungry']} />
      <Footer />
    </Page>
  );
}
