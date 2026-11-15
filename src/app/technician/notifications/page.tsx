import { NotificationsView } from "@/components/views/notifications";

export default function Page(props: PageProps<"/technician/notifications">) {
  return <NotificationsView searchParams={props.searchParams} home="/technician" />;
}
