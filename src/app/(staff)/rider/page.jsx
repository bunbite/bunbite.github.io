import StaffScreen from '@/components/staff/StaffScreen';

export const metadata = { title: 'Rider' };

/** Riders open their personal link from the panel: /rider#name.secret */
export default function RiderPage() {
  return <StaffScreen name="rider" />;
}
