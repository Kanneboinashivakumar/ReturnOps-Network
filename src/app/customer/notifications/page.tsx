import { NotificationsView } from "@/components/views/notifications";

export default function Page(props: PageProps<"/customer/notifications">) {
  return <NotificationsView searchParams={props.searchParams} home="/customer" />;
}
