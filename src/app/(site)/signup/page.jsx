import Page from '@/components/layout/Page';
import SignupSection from '@/components/signup/SignupSection';
import Ticker from '@/components/ui/Ticker';
import Footer from '@/components/layout/Footer';
import { pageMeta } from '@/lib/site';

export const metadata = pageMeta({
  path: '/signup',
  title: 'Sign up — BUNBITE',
  description: 'Create a BUNBITE account: save favourites, track every order and keep your discount codes.',
});

export default function SignupPage() {
  return (
    <Page name="signup">
      <SignupSection />
      <Ticker words={['Saved favourites', 'Live order tracking', 'Game rewards', 'Come hungry']} />
      <Footer />
    </Page>
  );
}
