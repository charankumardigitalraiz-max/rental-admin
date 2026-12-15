import JobPostingDetailsView from '@/components/admin/job-postings/JobPostingDetailsView';

export default async function JobPostingDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <JobPostingDetailsView id={id} />;
}
