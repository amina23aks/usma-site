import { socialLinks } from "@/lib/club-content";
function Icon({ name }: {
    name: string;
}) {
    if (name === "ig")
        return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".7" fill="currentColor"/></svg>;
    if (name === "fb")
        return <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M14 21v-8h3l.5-4H14V7.3c0-1.1.4-1.8 1.9-1.8H18V2.2a24 24 0 0 0-3-.2c-3 0-5 1.8-5 5.2V9H7v4h3v8z"/></svg>;
    if (name === "yt")
        return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><rect x="2.5" y="5" width="19" height="14" rx="4"/><path d="m10 9 5 3-5 3z" fill="currentColor" stroke="none"/></svg>;
    return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m4 3 16 18h-4L1 3h4zm16 0L4 21"/></svg>;
}
export default function SocialLinks() {
    return <div className="social-links">{socialLinks.map(item => <a href={item.url} target="_blank" rel="noreferrer" aria-label={`USM Alger sur ${item.name}`} key={item.name}><Icon name={item.icon}/><span>{item.name}</span></a>)}</div>;
}
