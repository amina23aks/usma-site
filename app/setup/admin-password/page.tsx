import { redirect } from "next/navigation";
export default function PreviousPasswordSetupPage() {
  redirect("/setup/auth");
}
