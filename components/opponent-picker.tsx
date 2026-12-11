"use client";
import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import type { OpponentOption, ClubListing } from "@/lib/clubs/types";
import { clubSearchKey, findClub, searchClubs } from "@/lib/clubs/catalogue";
import ClubCrest from "./club-crest";
async function fetchDirectory():Promise<ClubListing|undefined> {
  try { const response=await fetch("/api/admin/clubs",{cache:"no-store",credentials:"same-origin"}); if(response.ok) return await response.json(); }
  catch { /* Keep the bundled catalogue and manual input available. */ }
}
export default function OpponentPicker({ initial = "", disabled = false }: { initial?: string; disabled?: boolean }) {
  const known = findClub(initial), [value, setValue] = useState(known?.name ?? initial), [open, setOpen] = useState(false), [active, setActive] = useState(-1), [all, setAll] = useState(false);
  const [directory,setDirectory] = useState<OpponentOption[]>(searchClubs(''));
  const mounted=useRef(true),sequence=useRef(0);
  async function refreshDirectory(){const n=++sequence.current;const data=await fetchDirectory();if(data&&mounted.current&&n===sequence.current)setDirectory(data.clubs);}
  useEffect(()=>{mounted.current=true;const n=++sequence.current;void fetchDirectory().then(data=>{if(data&&mounted.current&&n===sequence.current)setDirectory(data.clubs);});return()=>{mounted.current=false;};},[]);
  function lookup(name:string){const key=clubSearchKey(name),builtIn=findClub(name);return directory.find(c=>clubSearchKey(c.name)===key)||directory.find(c=>clubSearchKey(c.code)===key||c.id===builtIn?.id);}
  const id = useId(), input = useRef<HTMLInputElement>(null), list = useRef<HTMLUListElement>(null);
  const key = clubSearchKey(all ? "" : value), matches = directory.filter(c=>!key||[c.name,c.code,...(findClub(c.name)?.aliases??[])].some(s=>clubSearchKey(s).includes(key))), selected = lookup(value);
  function choose(club: OpponentOption) { if (disabled) return; setValue(club.name); setOpen(false); setActive(-1); input.current?.focus(); }
  function step(delta: number) { if (!matches.length) return; const next = active < 0 ? delta > 0 ? 0 : matches.length - 1 : (active + delta + matches.length) % matches.length; setActive(next); list.current?.children[next]?.scrollIntoView({ block: "nearest" }); }
  return <div className="opponent-picker" onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget)) {setOpen(false);setActive(-1);}}}>
    <div className="opponent-picker-input">{selected && <span className="opponent-picker-selected"><ClubCrest key={selected.logo ?? selected.id} src={selected.logo} code={selected.code} /></span>}
      <input ref={input} id="match-opponent" name="opponent" role="combobox" aria-autocomplete="list" aria-expanded={open} aria-controls={id} aria-activedescendant={open && active >= 0 ? `${id}-${active}` : undefined} aria-describedby={`${id}-help`} value={value} maxLength={100} minLength={2} required autoComplete="off" placeholder="Rechercher un club… ex. MCA" onFocus={()=>{setOpen(true);setAll(false);void refreshDirectory();}} onChange={event=>{setValue(event.target.value);setAll(false);setOpen(true);setActive(-1);}} onKeyDown={event=>{
        if(event.key==='ArrowDown'||event.key==='ArrowUp'){event.preventDefault();if(!open){setOpen(true);setAll(true);setActive(event.key==='ArrowDown'?0:directory.length-1);}else step(event.key==='ArrowDown'?1:-1);}
        else if(event.key==='Enter'&&open&&active>=0&&matches[active]){event.preventDefault();choose(matches[active]);}
        else if(event.key==='Escape'&&open){event.preventDefault();setOpen(false);setActive(-1);}
        else if(event.key==='Tab')setOpen(false);
      }}/><button type="button" className="opponent-picker-toggle" aria-label="Afficher tous les clubs" aria-expanded={open} aria-controls={id} onMouseDown={e=>e.preventDefault()} onClick={()=>{input.current?.focus();setAll(true);setOpen(!open);setActive(-1);}}><svg viewBox="0 0 20 20" width="18" height="18" fill="none" aria-hidden="true"><path d="m5 8 5 5 5-5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg></button>
    </div>
    {open && !disabled && <ul ref={list} id={id} role="listbox" aria-label="Clubs adversaires" className="opponent-picker-list">{matches.map((club,index)=><li key={club.id} id={`${id}-${index}`} role="option" aria-selected={selected?.id===club.id} className={index===active?'is-active':''} onPointerDown={e=>e.preventDefault()} onClick={()=>choose(club)}><ClubCrest key={club.logo ?? club.id} src={club.logo} code={club.code} /><span><strong>{club.name}</strong><small>{club.code} · {club.division}</small></span>{selected?.id===club.id && <span aria-hidden="true">✓</span>}</li>)}{!matches.length && <li className="opponent-picker-empty" role="presentation">Aucun club trouvé. Vous pouvez conserver ce nom pour un autre adversaire.</li>}</ul>}
    <Link className="workspace-back opponent-add-link" href="/admin/adversaires" target="_blank" rel="noreferrer">Ajouter un club et son logo ↗</Link>
    <p id={`${id}-help`} className="small">Nom ou sigle : MCA, JSK… Catalogue intégré et clubs ajoutés. Un autre adversaire peut être saisi librement.</p>
  </div>;
}
