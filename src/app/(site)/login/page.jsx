import Page from '@/components/layout/Page';
import LoginSection from '@/components/login/LoginSection';
import Ticker from '@/components/ui/Ticker';
import Footer from '@/components/layout/Footer';
import { pageMeta } from '@/lib/site';

export const metadata = pageMeta({
  path: '/login',
  title: 'Log in — BUNBITE',
  description: 'Log in to BUNBITE to track orders, reorder favourites and use your game rewards.',
});

export default function LoginPage() {
  return (
    <Page name="login">
      <LoginSection />
      <Ticker words={['Saved favourites', 'Live order tracking', 'Game rewards', 'Come hungry']} />
      <Footer />
    </Page>
  );
}
