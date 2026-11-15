import { NotificationsView } from "@/components/views/notifications";

export default function Page(props: PageProps<"/admin/notifications">) {
  return <NotificationsView searchParams={props.searchParams} home="/admin" />;
}
