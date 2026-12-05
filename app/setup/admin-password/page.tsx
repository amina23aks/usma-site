import AdminPasswordSetup from "@/components/admin-password-setup";
export const metadata = {
  title: "Préparer l’accès administrateur · USM Alger",
  robots: { index: false, follow: false },
};
export default function AdminPasswordSetupPage() {
  return (
    <main id="main" className="wrap page-content">
      <AdminPasswordSetup />
    </main>
  );
}
