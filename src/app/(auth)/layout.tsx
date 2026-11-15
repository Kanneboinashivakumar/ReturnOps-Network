// Auth pages render their own AuthShell (title differs per page).
export default function AuthLayout({ children }: LayoutProps<"/">) {
  return children;
}
