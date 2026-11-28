import Link from "next/link";
import PartnerStrip from "@/components/partner-strip";
import { PageHeading } from "@/components/editorial";
export const metadata = { title: "Partenaires · USM Alger" };
export default function PartnersPage() {
    return <main id="main" className="wrap page-content"><PageHeading title="Une ambition partagée." description="Celles et ceux qui accompagnent les couleurs, sur le terrain et au-delà."/><PartnerStrip detailed/><section className="partner-statement"><span aria-hidden="true">1937</span><div><p className="eyebrow red">Construire ensemble</p><h2>Le club rassemble.<br />L’avenir se partage.</h2><p>Les marques présentées correspondent aux partenariats documentés. La liste finale et les chartes graphiques seront confirmées avec le club.</p><Link className="button outline" href="/contact">Parlons du projet ↗</Link></div></section></main>;
}
