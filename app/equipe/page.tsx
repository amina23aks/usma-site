import Image from 'next/image';
import SquadShowcase from '@/components/squad-showcase';
export const metadata={title:'Équipe première · USM Alger'};
export default function SquadPage({searchParams}:{searchParams:Promise<{poste?:string;page?:string}>}) {return <main id="main" className="squad-page"><section className="squad-campaign has-real-photo"><Image src="/images/editorial/archive-2026.webp" alt="" fill preload sizes="100vw"/><div className="wrap squad-campaign-copy"><p className="eyebrow">Le collectif rouge & noir</p><h1>L’équipe<br/>première.</h1></div><span className="campaign-label">USM Alger · 16 mai 2026</span></section><section className="wrap section"><SquadShowcase searchParams={searchParams}/></section></main>;}
