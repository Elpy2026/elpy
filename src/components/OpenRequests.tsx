import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { CATEGORIES } from '../constants/categories'

type Row = { city: string; category: string; request_date: string; reward: number | string }
const normalize = (s: string) => s.trim().replace(/\s+/g,' ').toLocaleLowerCase('it')
const storageKey = 'elpyo:public-city'
function savedCity() {
  try { return localStorage.getItem(storageKey) || '' } catch { return '' }
}

export default function OpenRequests() {
  const panel = useRef<HTMLDialogElement>(null)
  const [city,setCity] = useState(savedCity)
  const [rows,setRows] = useState<Row[]>([])
  const [status,setStatus] = useState('idle')
  const [visit,setVisit] = useState(0)

  useEffect(() => {
    if (!visit) return
    const controller = new AbortController()
    async function refresh() {
      setStatus('loading')
      const today = new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Rome'}).format(new Date())
      const result: Row[] = []
      for (let start=0; ; start+=500) {
        const { data,error } = await supabase.from('requests')
          .select('category,city,request_date,reward')
          .eq('status','aperta').gte('request_date',today)
          .order('request_date').order('id').range(start,start+499)
          .abortSignal(controller.signal)
        if (controller.signal.aborted) return
        if (error || !data) throw Error()
        result.push(...data.filter(row => typeof row.city === 'string' && row.city.trim()))
        if (data.length < 500) break
      }
      setRows(result)
      setStatus('ready')
    }
    void refresh().catch(() => { if (!controller.signal.aborted) setStatus('error') })
    return () => controller.abort()
  },[visit])

  const selected = normalize(city)
  const place = (/^a/i.test(selected) ? ' ad ' : ' a ') + city.trim()
  const visible = rows.filter(row => !selected || normalize(row.city) === selected)
  const cities = Array.from(new Map(rows.map(row => [normalize(row.city),row.city.trim()])).values()).sort()
  return <div style={{marginBlock:12}}>
    <button type="button" style={{
        display:'block', boxSizing:'border-box', maxWidth:'100%', minHeight:44,
        padding:'10px 18px', borderRadius:22, border:'1px solid #e8c657',
        background:'#ffeb99', color:'#193443', cursor:'pointer',
        fontFamily:'inherit', fontWeight:700, fontSize:15, lineHeight:1.4,
        whiteSpace:'normal', overflowWrap:'anywhere', textAlign:'center',
        boxShadow:'0 2px 4px rgba(90,65,0,.10)'
      }}
      onClick={() => {setStatus('loading');setVisit(1);panel.current?.showModal()}}>
      Vedi le richieste aperte{selected ? place : ' nella tua città'} →
    </button>
    <dialog ref={panel} aria-labelledby="open-title" onClose={() => setVisit(0)}
      style={{margin:'auto',width:'min(92vw,540px)',maxHeight:'85dvh',overflowY:'auto',padding:24,border:0,borderRadius:22,background:'white',color:'#173645',textAlign:'left',boxShadow:'0 18px 80px #1235'}}>
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:12}}>
        <h2 id="open-title" style={{fontSize:23,margin:0}}>Richieste aperte</h2>
        <button type="button" className="btn btn--secondary" onClick={()=>panel.current?.close()}>Chiudi</button>
      </div>
      <label style={{display:'block',marginBlock:16}}>Città
        <input type="search" list="active-cities" placeholder="Tutte le città" value={city} maxLength={70}
          style={{display:'block',width:'100%',padding:12,border:'1px solid #8da7ae',borderRadius:10,fontSize:16,color:'#173645',background:'white'}}
          onChange={event => {
            const value=event.target.value
            setCity(value)
            try { localStorage.setItem(storageKey,value) } catch { /* private browsing */ }
          }}/>
      </label>
      <datalist id="active-cities">{cities.map(name=><option key={name} value={name}/>)}</datalist>
      <div role="status">{status==='loading' ? 'Cerco le richieste…' : status==='error' ?
        <>Caricamento non riuscito. <button type="button" onClick={()=>setVisit(v=>v+1)}>Riprova</button></> :
        status==='ready' && (visible.length ? 'Richieste trovate: '+visible.length : 'Nessuna richiesta aperta'+(selected?place:'')+' al momento.')}</div>
      {status==='ready' && visible.map((row,i)=><article key={i} style={{paddingBlock:14,borderTop:'1px solid #deeaec'}}>
        <strong>{CATEGORIES.find(c=>c===row.category) || 'Aiuto quotidiano'}</strong>
        <div>{row.city} · {new Date(row.request_date+'T12:00:00').toLocaleDateString('it-IT',{day:'numeric',month:'long'})}
          {Number(row.reward)>0 && ' · '+Number(row.reward).toLocaleString('it-IT',{style:'currency',currency:'EUR'})}</div>
      </article>)}
      <Link className="btn btn--primary" style={{marginTop:16}} to={visible.length && status==='ready'?'/offro-aiuto':'/cerco-aiuto'}>
        {visible.length && status==='ready'?'Offri aiuto':'Chiedi aiuto'} ↗
      </Link>
    </dialog>
  </div>
}
