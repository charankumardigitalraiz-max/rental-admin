import DriverDutyHistoryView from '@/components/admin/drivers/DriverDutyHistoryView';

export default async function DriverDutyHistoryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <DriverDutyHistoryView driverId={id} />;
}
